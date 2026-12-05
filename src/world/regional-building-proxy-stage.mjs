import { populateInstanceBatches } from './instanced-mesh-batches.mjs';

/** Build detached coarse or simplified regional building proxies incrementally. */
export function* buildRegionalBuildingProxyStage({
  staging,
  source,
  plans,
  THREE,
  geometryForPlan,
  materialForInstance,
  roofInstanceForParcel,
  roofGeometry,
  roofMaterial,
  facadeGeometry,
  facadeMaterial,
  facadeInstancesForParcel,
  lod,
  batchSize = 16,
}) {
  if (!staging || typeof staging.add !== 'function' || !staging.userData || typeof staging.userData !== 'object') {
    throw new TypeError('A staging group with userData is required');
  }
  if (!Array.isArray(source)) throw new TypeError('Building source must be an array');
  if (!Array.isArray(plans)) throw new TypeError('Building plans must be an array');
  if (!THREE || typeof THREE.InstancedMesh !== 'function' || typeof THREE.Object3D !== 'function'
    || typeof THREE.Color !== 'function') throw new TypeError('Three.js constructors are required');
  for (const [value, name] of [[geometryForPlan, 'geometryForPlan'], [materialForInstance, 'materialForInstance'], [roofInstanceForParcel, 'roofInstanceForParcel']]) {
    if (typeof value !== 'function') throw new TypeError(`${name} must be a function`);
  }
  if (facadeInstancesForParcel !== undefined && typeof facadeInstancesForParcel !== 'function') {
    throw new TypeError('facadeInstancesForParcel must be a function when supplied');
  }
  if (facadeInstancesForParcel && (!facadeGeometry || !facadeMaterial)) {
    throw new TypeError('Facade geometry and material are required when proxy facade instances are supplied');
  }
  if (!roofGeometry || !roofMaterial) throw new TypeError('Roof geometry and material are required');
  if (lod !== 'simplified' && lod !== 'coarse') throw new RangeError("lod must be 'simplified' or 'coarse'");
  if (!Number.isInteger(batchSize) || batchSize <= 0) throw new RangeError('Batch size must be a positive integer');

  const buildingTierChildren = staging.userData.buildingTierChildren ?? (staging.userData.buildingTierChildren = []);
  const regionalBuildingMeshes = staging.userData.regionalBuildingMeshes ?? (staging.userData.regionalBuildingMeshes = []);
  const regionalRoofMeshes = staging.userData.regionalRoofMeshes ?? (staging.userData.regionalRoofMeshes = []);
  const facadeDetailMeshes = staging.userData.facadeDetailMeshes ?? (staging.userData.facadeDetailMeshes = []);
  if (![buildingTierChildren, regionalBuildingMeshes, regionalRoofMeshes, facadeDetailMeshes].every(Array.isArray)) {
    throw new TypeError('Staging building ownership fields must be arrays');
  }
  const initialChildCount = buildingTierChildren.length;
  const initialBodyCount = regionalBuildingMeshes.length;
  const initialRoofCount = regionalRoofMeshes.length;
  const initialFacadeCount = facadeDetailMeshes.length;
  const sourceById = new Map();
  const facadeInstances = [];
  for (let index = 0; index < source.length; index++) {
    const parcel = source[index];
    if (!parcel || typeof parcel.id !== 'string' || sourceById.has(parcel.id)) {
      throw new TypeError(`Building source entry ${index} must have a unique string id`);
    }
    sourceById.set(parcel.id, parcel);
    if (facadeInstancesForParcel) {
      const details = facadeInstancesForParcel(parcel, index);
      if (!Array.isArray(details)) throw new TypeError(`facadeInstancesForParcel must return an array for source[${index}]`);
      for (const detail of details) {
        if (!detail || !Array.isArray(detail.position) || detail.position.length !== 3
            || !detail.position.every(Number.isFinite) || !Array.isArray(detail.scale) || detail.scale.length !== 3
            || !detail.scale.every(value => Number.isFinite(value) && value > 0) || !Number.isFinite(detail.yaw)) {
          throw new TypeError(`facadeInstancesForParcel returned an invalid transform for source[${index}]`);
        }
        facadeInstances.push(detail);
      }
    }
    if ((index + 1) % batchSize === 0) {
      yield { phase: 'source-index', completed: index + 1, total: source.length };
    }
  }
  if (source.length % batchSize !== 0 && source.length > 0) {
    yield { phase: 'source-index', completed: source.length, total: source.length };
  }

  const dummy = new THREE.Object3D();
  for (let planIndex = 0; planIndex < plans.length; planIndex++) {
    const plan = plans[planIndex];
    if (!plan || !Array.isArray(plan.instances)) throw new TypeError(`plans[${planIndex}].instances must be an array`);
    const geometry = geometryForPlan(plan);
    if (!geometry) throw new TypeError(`No geometry resolved for plans[${planIndex}]`);
    const byMaterial = new Map();
    for (let index = 0; index < plan.instances.length; index++) {
      const instance = plan.instances[index];
      const parcel = sourceById.get(instance?.id);
      if (!parcel) throw new TypeError(`No source parcel found for instance id ${instance?.id}`);
      const material = materialForInstance(instance, parcel, plan);
      if (!material) throw new TypeError(`No material resolved for instance id ${instance.id}`);
      const bucket = byMaterial.get(material) ?? [];
      bucket.push({ instance, parcel });
      byMaterial.set(material, bucket);
      if ((index + 1) % batchSize === 0) {
        yield { phase: 'grouping', planIndex, completed: index + 1, total: plan.instances.length };
      }
    }
    if (plan.instances.length % batchSize !== 0 && plan.instances.length > 0) {
      yield { phase: 'grouping', planIndex, completed: plan.instances.length, total: plan.instances.length };
    }

    for (const [material, entries] of byMaterial) {
      const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
      mesh.castShadow = false;
      mesh.receiveShadow = lod === 'simplified';
      staging.add(mesh);
      buildingTierChildren.push(mesh);
      regionalBuildingMeshes.push(mesh);
      yield* populateInstanceBatches(mesh, entries, ({ instance }, index) => {
        dummy.position.set(...instance.position);
        dummy.rotation.set(0, instance.yaw, 0);
        dummy.scale.set(...instance.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        mesh.setColorAt(index, new THREE.Color(instance.color));
      }, { batchSize });
      yield { phase: 'body-mesh', planIndex, count: entries.length };
    }
  }

  if (source.length > 0) {
    const roofs = new THREE.InstancedMesh(roofGeometry, roofMaterial, source.length);
    roofs.castShadow = false;
    roofs.receiveShadow = lod === 'simplified';
    staging.add(roofs);
    buildingTierChildren.push(roofs);
    regionalRoofMeshes.push(roofs);
    yield* populateInstanceBatches(roofs, source, (parcel, index) => {
      const instance = roofInstanceForParcel(parcel, index);
      if (!instance || !Array.isArray(instance.position) || instance.position.length !== 3
        || !Array.isArray(instance.scale) || instance.scale.length !== 3 || !Number.isFinite(instance.yaw)) {
        throw new TypeError(`roofInstanceForParcel returned an invalid transform for source[${index}]`);
      }
      dummy.position.set(...instance.position);
      dummy.rotation.set(0, instance.yaw, 0);
      dummy.scale.set(...instance.scale);
      dummy.updateMatrix();
      roofs.setMatrixAt(index, dummy.matrix);
      roofs.setColorAt(index, typeof instance.color === 'string' ? new THREE.Color(instance.color) : instance.color);
    }, { batchSize });
  }

  if (facadeInstances.length > 0) {
    const facades = new THREE.InstancedMesh(facadeGeometry, facadeMaterial, facadeInstances.length);
    facades.castShadow = false;
    facades.receiveShadow = false;
    staging.add(facades);
    buildingTierChildren.push(facades);
    facadeDetailMeshes.push(facades);
    yield* populateInstanceBatches(facades, facadeInstances, (instance, index) => {
      dummy.position.set(...instance.position);
      dummy.rotation.set(0, instance.yaw, 0);
      dummy.scale.set(...instance.scale);
      dummy.updateMatrix();
      facades.setMatrixAt(index, dummy.matrix);
      facades.setColorAt(index, new THREE.Color(instance.color ?? '#ffffff'));
    }, { batchSize });
  }

  return {
    childCount: buildingTierChildren.length - initialChildCount,
    bodyMeshCount: regionalBuildingMeshes.length - initialBodyCount,
    roofMeshCount: regionalRoofMeshes.length - initialRoofCount,
    facadeMeshCount: facadeDetailMeshes.length - initialFacadeCount,
    facadeInstanceCount: facadeInstances.length,
    parcelCount: source.length,
  };
}
