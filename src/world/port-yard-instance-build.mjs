import { populateInstanceBatches } from './instanced-mesh-batches.mjs';

const DEFAULT_GROUPING_BATCH_SIZE = 32;

function requireFunction(value, name) {
  if (typeof value !== 'function') throw new TypeError(`${name} must be a function`);
}

/**
 * Stage the port-yard instanced meshes without attaching anything to the live
 * chunk. Records stay in source order within each bucket; containers are
 * emitted before fixtures, matching the original synchronous builder.
 *
 * The caller owns cancellation/disposal of the staging group and its meshes.
 */
export function* buildPortYardInstanceStage({
  details,
  staging,
  THREE,
  containerGeometries,
  materials,
  craneGeometry,
  canopyGeometry,
  tankGeometry,
  worldToLegacy,
  terrainHeight,
  sceneYaw,
  groupingBatchSize = DEFAULT_GROUPING_BATCH_SIZE,
  instanceBatchSize = 16,
}) {
  if (!Array.isArray(details)) throw new TypeError('Port-yard details must be an array');
  if (!staging || typeof staging.add !== 'function') throw new TypeError('A detached staging group is required');
  if (!THREE || typeof THREE.InstancedMesh !== 'function' || typeof THREE.Object3D !== 'function'
    || typeof THREE.Color !== 'function') throw new TypeError('Three.js constructors are required');
  if (!containerGeometries || typeof containerGeometries.get !== 'function') throw new TypeError('Container geometry lookup is required');
  if (!materials || !materials.container || !materials.crane || !materials.canopy || !materials.tank) {
    throw new TypeError('Port-yard materials are required');
  }
  requireFunction(worldToLegacy, 'worldToLegacy');
  requireFunction(terrainHeight, 'terrainHeight');
  requireFunction(sceneYaw, 'sceneYaw');
  if (!Number.isInteger(groupingBatchSize) || groupingBatchSize <= 0) throw new RangeError('Grouping batch size must be positive');
  if (!Number.isInteger(instanceBatchSize) || instanceBatchSize <= 0) throw new RangeError('Instance batch size must be positive');

  const ownedMeshes = staging.userData.portYardMeshes ?? (staging.userData.portYardMeshes = []);
  if (!Array.isArray(ownedMeshes)) throw new TypeError('Staging portYardMeshes must be an array');
  const initialMeshCount = ownedMeshes.length;
  const containers = new Map();
  const fixtures = new Map();
  let stackCount = 0;

  for (let index = 0; index < details.length; index++) {
    const item = details[index];
    const isContainer = item.kind === 'containerStack';
    if (isContainer) stackCount++;
    const target = isContainer ? containers : fixtures;
    const key = isContainer ? item.stackCount : item.kind;
    const bucket = target.get(key) ?? [];
    bucket.push(item);
    target.set(key, bucket);
    if ((index + 1) % groupingBatchSize === 0) {
      yield { phase: 'grouping', completed: index + 1, total: details.length };
    }
  }
  if (details.length % groupingBatchSize !== 0 && details.length > 0) {
    yield { phase: 'grouping', completed: details.length, total: details.length };
  }

  const dummy = new THREE.Object3D();
  const populate = function* (mesh, items, writeInstance) {
    yield* populateInstanceBatches(mesh, items, writeInstance, { batchSize: instanceBatchSize });
  };

  for (const [stack, items] of containers) {
    const mesh = new THREE.InstancedMesh(containerGeometries.get(stack), materials.container, items.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    staging.add(mesh);
    ownedMeshes.push(mesh);
    yield* populate(mesh, items, (item, index) => {
      const point = worldToLegacy(item.position.x, item.position.z);
      const ground = terrainHeight(point.x, point.z);
      dummy.position.set(point.x, ground + item.heightM / 2, point.z);
      dummy.rotation.set(0, sceneYaw(item.rotation), 0);
      dummy.scale.set(item.widthM, item.heightM, item.depthM);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(item.paintColor).multiplyScalar(1 - item.wear * 0.18));
    });
  }

  for (const [kind, items] of fixtures) {
    const geometry = kind === 'gantryCrane' ? craneGeometry : kind === 'loadingCanopy' ? canopyGeometry : tankGeometry;
    const material = kind === 'gantryCrane' ? materials.crane : kind === 'loadingCanopy' ? materials.canopy : materials.tank;
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    staging.add(mesh);
    ownedMeshes.push(mesh);
    yield* populate(mesh, items, (item, index) => {
      const point = worldToLegacy(item.position.x, item.position.z);
      const ground = terrainHeight(point.x, point.z);
      dummy.position.set(point.x, ground + item.heightM / 2, point.z);
      dummy.rotation.set(0, sceneYaw(item.rotation), 0);
      dummy.scale.set(item.widthM, item.heightM, item.depthM);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
  }

  return {
    detailCount: details.length,
    stackCount,
    meshCount: ownedMeshes.length - initialMeshCount,
  };
}
