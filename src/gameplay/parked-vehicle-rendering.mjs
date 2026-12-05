import * as THREE from 'three';
import { VEHICLE_CLASSES, getVehicleClass } from './vehicle-classes.mjs';
import { getVehicleBodyStyle } from './vehicle-body-styles.mjs';
import {
  getVehicleMeshProfile,
  VEHICLE_BODY_BEVEL_SIZE,
  VEHICLE_BODY_BEVEL_THICKNESS,
} from './vehicle-mesh-profiles.mjs';

function vehicleProfileGeometry(points, width) {
  const shape = new THREE.Shape();
  for (let index = 0; index < points.length; index++) {
    const [z, y] = points[index], x = -z;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width, bevelEnabled: true, bevelSegments: 3,
    steps: 1, bevelSize: VEHICLE_BODY_BEVEL_SIZE,
    bevelThickness: VEHICLE_BODY_BEVEL_THICKNESS, curveSegments: 4,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-width / 2, 0, 0);
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Build a fixed number of class-specific parked body/cabin instance pools.
 * Each pool uses the same authored profile outline and body/cabin width as the
 * moving vehicle mesh; instance transforms apply the class dimensions and
 * per-site world pose. Pool count depends only on the six vehicle classes.
 */
export function createParkedVehicleRenderPools(sites, { bodyMaterial, cabinMaterial } = {}) {
  if (!Array.isArray(sites)) throw new TypeError('Parked vehicle render pools need a site array');
  if (!bodyMaterial || !cabinMaterial) throw new TypeError('Parked vehicle render pools need body and cabin materials');

  const byClass = new Map();
  for (const vehicleClass of VEHICLE_CLASSES) {
    const classSites = sites.filter(site => site.classId === vehicleClass.id);
    const style = getVehicleBodyStyle(vehicleClass.id);
    const profile = getVehicleMeshProfile(vehicleClass.id);
    const capacity = Math.max(1, classSites.length);
    const bodyMesh = new THREE.InstancedMesh(
      vehicleProfileGeometry(profile.body, style.body[0]), bodyMaterial, capacity,
    );
    const cabinMesh = new THREE.InstancedMesh(
      vehicleProfileGeometry(profile.cabin, style.cabin[0]), cabinMaterial, capacity,
    );
    bodyMesh.count = classSites.length;
    cabinMesh.count = classSites.length;
    bodyMesh.name = `parked-${vehicleClass.id}-body`;
    cabinMesh.name = `parked-${vehicleClass.id}-cabin`;
    bodyMesh.castShadow = bodyMesh.receiveShadow = false;
    cabinMesh.castShadow = cabinMesh.receiveShadow = false;
    bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    cabinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    byClass.set(vehicleClass.id, {
      classId: vehicleClass.id,
      classSites,
      siteIndices: new Map(classSites.map((site, index) => [site.id, index])),
      bodyMesh,
      cabinMesh,
      dummy: new THREE.Object3D(),
      capacity,
      visibleCount: 0,
    });
  }
  return { byClass, meshCount: byClass.size * 2 };
}

/** Reset a dynamic instance pool's bounds before updating its visible members. */
export function resetParkedVehicleRenderBounds(mesh) {
  if (!mesh?.isInstancedMesh) throw new TypeError('Parked vehicle bounds need an InstancedMesh');
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  if (!mesh.boundingSphere) mesh.boundingSphere = new THREE.Sphere();
  mesh.boundingSphere.makeEmpty();
  mesh.frustumCulled = true;
  return mesh.boundingSphere;
}

/** Include one visible transformed instance in a dynamic pool's culling bounds. */
export function includeParkedVehicleRenderInstanceBounds(mesh, matrix) {
  if (!mesh?.isInstancedMesh || !matrix?.isMatrix4) {
    throw new TypeError('Parked vehicle bounds need an InstancedMesh and Matrix4');
  }
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  if (!mesh.boundingSphere) mesh.boundingSphere = new THREE.Sphere().makeEmpty();
  const instanceSphere = mesh.geometry.boundingSphere.clone().applyMatrix4(matrix);
  if (mesh.boundingSphere.isEmpty()) mesh.boundingSphere.copy(instanceSphere);
  else mesh.boundingSphere.union(instanceSphere);
  mesh.frustumCulled = true;
  return mesh.boundingSphere;
}

/** Update one preallocated parked instance, hiding it below the world if inactive. */
export function updateParkedVehicleRenderInstance(pool, site, groundY, visible = true) {
  if (!pool || !site || !Number.isFinite(groundY)) {
    throw new TypeError('Parked vehicle render updates need a pool, site, and finite ground height');
  }
  const index = pool.siteIndices.get(site.id);
  if (index === undefined) return false;

  const profile = getVehicleClass(pool.classId);
  const dummy = pool.dummy;
  dummy.position.set(site.x, visible ? groundY : -1000, site.z);
  dummy.rotation.set(0, site.yaw, 0);
  dummy.scale.set(profile.widthScale, profile.heightScale, profile.lengthScale);
  dummy.updateMatrix();
  pool.bodyMesh.setMatrixAt(index, dummy.matrix);
  pool.cabinMesh.setMatrixAt(index, dummy.matrix);
  if (visible) {
    pool.visibleCount = (pool.visibleCount || 0) + 1;
    includeParkedVehicleRenderInstanceBounds(pool.bodyMesh, dummy.matrix);
    includeParkedVehicleRenderInstanceBounds(pool.cabinMesh, dummy.matrix);
    const color = new THREE.Color(profile.paint);
    pool.bodyMesh.setColorAt(index, color);
    pool.cabinMesh.setColorAt(index, color);
  }
  pool.bodyMesh.instanceMatrix.needsUpdate = true;
  pool.cabinMesh.instanceMatrix.needsUpdate = true;
  if (pool.bodyMesh.instanceColor) pool.bodyMesh.instanceColor.needsUpdate = true;
  if (pool.cabinMesh.instanceColor) pool.cabinMesh.instanceColor.needsUpdate = true;
  return true;
}
