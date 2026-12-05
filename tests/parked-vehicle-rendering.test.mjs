import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { VEHICLE_CLASSES, getVehicleClass } from '../src/gameplay/vehicle-classes.mjs';
import { getVehicleBodyStyle } from '../src/gameplay/vehicle-body-styles.mjs';
import { getVehicleMeshProfile } from '../src/gameplay/vehicle-mesh-profiles.mjs';
import {
  createParkedVehicleRenderPools,
  resetParkedVehicleRenderBounds,
  updateParkedVehicleRenderInstance,
} from '../src/gameplay/parked-vehicle-rendering.mjs';

function sitesFor(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `parked-${index}`,
    classId: VEHICLE_CLASSES[index % VEHICLE_CLASSES.length].id,
    x: index * 3,
    z: -index * 2,
    yaw: index * .13,
  }));
}

function createPools(sites) {
  return createParkedVehicleRenderPools(sites, {
    bodyMaterial: new THREE.MeshStandardMaterial({ color: '#ffffff' }),
    cabinMaterial: new THREE.MeshStandardMaterial({ color: '#ffffff' }),
  });
}

function geometrySignature(geometry) {
  return Array.from(geometry.attributes.position.array).map(value => value.toFixed(4)).join(',');
}

test('parked render pool count stays fixed as fleet size grows', () => {
  for (const count of [0, 150, 1000]) {
    const pools = createPools(sitesFor(count));
    assert.equal(pools.byClass.size, VEHICLE_CLASSES.length);
    assert.equal(pools.meshCount, VEHICLE_CLASSES.length * 2,
      'one body and one cabin pool per class bounds draw calls independently of site count');
    for (const pool of pools.byClass.values()) {
      assert.ok(pool.bodyMesh instanceof THREE.InstancedMesh);
      assert.ok(pool.cabinMesh instanceof THREE.InstancedMesh);
    }
  }
});

test('parked body and cabin pools use distinct authored profile geometry for every class', () => {
  const pools = createPools(sitesFor(VEHICLE_CLASSES.length));
  const bodyShapes = new Set(), cabinShapes = new Set();
  for (const vehicle of VEHICLE_CLASSES) {
    const pool = pools.byClass.get(vehicle.id);
    const profile = getVehicleMeshProfile(vehicle.id);
    const style = getVehicleBodyStyle(vehicle.id);
    assert.equal(pool.bodyMesh.geometry.type, 'ExtrudeGeometry');
    assert.equal(pool.cabinMesh.geometry.type, 'ExtrudeGeometry');
    assert.ok(pool.bodyMesh.geometry.attributes.position.count > profile.body.length * 4);
    assert.ok(pool.cabinMesh.geometry.attributes.position.count > profile.cabin.length * 4);
    bodyShapes.add(geometrySignature(pool.bodyMesh.geometry));
    cabinShapes.add(geometrySignature(pool.cabinMesh.geometry));
    assert.ok(pool.bodyMesh.geometry.boundingSphere.radius > style.body[0] / 2);
  }
  assert.equal(bodyShapes.size, VEHICLE_CLASSES.length);
  assert.equal(cabinShapes.size, VEHICLE_CLASSES.length);
});

test('parked instance transform preserves class scale, site yaw, and class paint', () => {
  const site = { id: 'parked-suv', classId: 'suv', x: 41.5, z: -28.25, yaw: Math.PI / 3 };
  const pools = createPools([site]);
  const pool = pools.byClass.get(site.classId);

  assert.equal(updateParkedVehicleRenderInstance(pool, site, 6.75), true);
  for (const mesh of [pool.bodyMesh, pool.cabinMesh]) {
    const matrix = new THREE.Matrix4().fromArray(mesh.instanceMatrix.array.slice(0, 16));
    const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
    matrix.decompose(position, rotation, scale);
    assert.deepEqual(position.toArray(), [site.x, 6.75, site.z]);
    assert.ok(Math.abs(rotation.angleTo(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, site.yaw, 0)))) < 1e-6);
    const vehicle = getVehicleClass(site.classId);
    assert.ok(scale.distanceTo(new THREE.Vector3(vehicle.widthScale, vehicle.heightScale, vehicle.lengthScale)) < 1e-6);
    const color = new THREE.Color().fromArray(mesh.instanceColor.array.slice(0, 3));
    const expectedColor = new THREE.Color(vehicle.paint);
    assert.ok(Math.hypot(color.r - expectedColor.r, color.g - expectedColor.g, color.b - expectedColor.b) < 1e-5);
  }

  updateParkedVehicleRenderInstance(pool, site, 0, false);
  const hidden = new THREE.Matrix4().fromArray(pool.bodyMesh.instanceMatrix.array.slice(0, 16));
  const position = new THREE.Vector3();
  hidden.decompose(position, new THREE.Quaternion(), new THREE.Vector3());
  assert.equal(position.y, -1000);
});

test('parked instance pools frustum-cull to visible instances and exclude hidden fleet slots', () => {
  const visibleSite = { id: 'visible-sedan', classId: 'sedan', x: 18, z: -24, yaw: .4 };
  const hiddenSite = { id: 'hidden-sedan', classId: 'sedan', x: 9000, z: 8000, yaw: -.8 };
  const pool = createPools([visibleSite, hiddenSite]).byClass.get('sedan');
  pool.visibleCount = 0;
  resetParkedVehicleRenderBounds(pool.bodyMesh);
  resetParkedVehicleRenderBounds(pool.cabinMesh);

  updateParkedVehicleRenderInstance(pool, visibleSite, 4.5, true);
  updateParkedVehicleRenderInstance(pool, hiddenSite, 0, false);

  assert.equal(pool.bodyMesh.frustumCulled, true);
  assert.equal(pool.cabinMesh.frustumCulled, true);
  assert.equal(pool.visibleCount, 1);
  assert.ok(pool.bodyMesh.boundingSphere.center.distanceTo(new THREE.Vector3(visibleSite.x, 4.5, visibleSite.z)) < 5);
  assert.ok(pool.bodyMesh.boundingSphere.radius < 10, 'the off-world hidden slot does not inflate culling bounds');

  resetParkedVehicleRenderBounds(pool.bodyMesh);
  assert.equal(pool.bodyMesh.boundingSphere.isEmpty(), true, 'empty pools are safely outside the camera frustum');
});
