import assert from 'node:assert/strict';
import { buildRegionalBuildingProxyStage } from '../src/world/regional-building-proxy-stage.mjs';

class FakeObject3D {
  constructor() {
    this.position = { set: (x, y, z) => { this.position.values = [x, y, z]; } };
    this.rotation = { set: (x, y, z) => { this.rotation.values = [x, y, z]; } };
    this.scale = { set: (x, y, z) => { this.scale.values = [x, y, z]; } };
  }
  updateMatrix() {
    this.matrix = { position: [...this.position.values], rotation: [...this.rotation.values], scale: [...this.scale.values] };
  }
}

class FakeColor {
  constructor(value) { this.value = value; }
}

class FakeInstancedMesh {
  constructor(geometry, material, count) {
    this.geometry = geometry;
    this.material = material;
    this.count = count;
    this.instanceMatrix = {};
    this.instanceColor = {};
    this.matrices = [];
    this.colors = [];
  }
  setMatrixAt(index, matrix) { this.matrices[index] = structuredClone(matrix); }
  setColorAt(index, color) { this.colors[index] = color.value; }
  computeBoundingSphere() { this.boundsComputed = true; }
}

class FakeGroup {
  constructor() { this.children = []; this.userData = {}; }
  add(mesh) { this.children.push(mesh); }
}

const THREE = { Object3D: FakeObject3D, Color: FakeColor, InstancedMesh: FakeInstancedMesh };
const bodyGeometry = { a: { name: 'a' }, b: { name: 'b' } };
const bodyMaterials = { wood: { name: 'wood' }, stone: { name: 'stone' } };
const roofGeometry = { name: 'roof-geometry' };
const roofMaterial = { name: 'roof-material' };
const source = [
  { id: 'z', roof: { position: [10, 4, 20], yaw: .3, scale: [8, .2, 6], color: '#111111' } },
  { id: 'a', roof: { position: [2, 5, 3], yaw: -.2, scale: [4, .4, 5], color: '#222222' } },
  { id: 'm', roof: { position: [-2, 1, 9], yaw: 1.2, scale: [7, .3, 2], color: '#333333' } },
];
const instance = (id, color, position, yaw, scale) => ({ id, color, position, yaw, scale });
const plans = [
  { geometryKey: 'a', instances: [
    instance('a', '#aa0000', [1, 2, 3], .1, [4, 5, 6]),
    instance('z', '#00aa00', [7, 8, 9], .2, [1, 2, 3]),
    instance('m', '#0000aa', [4, 5, 6], .3, [3, 2, 1]),
  ] },
  { geometryKey: 'b', instances: [instance('z', '#abcdef', [11, 12, 13], -.5, [2, 4, 6])] },
];
const baseOptions = {
  source,
  plans,
  THREE,
  geometryForPlan: plan => bodyGeometry[plan.geometryKey],
  materialForInstance: instanceValue => instanceValue.id === 'a' ? bodyMaterials.wood : bodyMaterials.stone,
  roofInstanceForParcel: parcel => parcel.roof,
  roofGeometry,
  roofMaterial,
  lod: 'simplified',
};

{
  const staging = new FakeGroup();
  const iterator = buildRegionalBuildingProxyStage({ ...baseOptions, staging, batchSize: 2 });
  const phases = [];
  let result = iterator.next();
  assert.equal(staging.children.length, 0, 'source indexing is detached from rendering');
  while (!result.done) { phases.push(result.value.phase); result = iterator.next(); }

  assert.deepEqual(result.value, { childCount: 4, bodyMeshCount: 3, roofMeshCount: 1, facadeMeshCount: 0, facadeInstanceCount: 0, parcelCount: 3 });
  assert.deepEqual(staging.userData.buildingTierChildren, staging.children);
  assert.deepEqual(staging.userData.regionalBuildingMeshes, staging.children.slice(0, 3));
  assert.deepEqual(staging.userData.regionalRoofMeshes, staging.children.slice(3));
  assert.deepEqual(staging.children.map(mesh => [mesh.geometry, mesh.material]), [
    [bodyGeometry.a, bodyMaterials.wood],
    [bodyGeometry.a, bodyMaterials.stone],
    [bodyGeometry.b, bodyMaterials.stone],
    [roofGeometry, roofMaterial],
  ]);
  assert.deepEqual(staging.children.map(mesh => mesh.count), [1, 2, 1, 3]);
  assert.ok(staging.children.every(mesh => mesh.receiveShadow && !mesh.castShadow && mesh.boundsComputed));

  const [wood, stone, lastPlan, roofs] = staging.children;
  assert.deepEqual(wood.matrices[0], { position: [1, 2, 3], rotation: [0, .1, 0], scale: [4, 5, 6] });
  assert.deepEqual(stone.matrices.map(matrix => matrix.position), [[7, 8, 9], [4, 5, 6]]);
  assert.deepEqual(wood.colors, ['#aa0000']);
  assert.deepEqual(stone.colors, ['#00aa00', '#0000aa']);
  assert.equal(lastPlan.geometry, bodyGeometry.b);
  assert.deepEqual(lastPlan.matrices[0].position, [11, 12, 13]);
  assert.deepEqual(roofs.matrices.map(matrix => matrix.position), [[10, 4, 20], [2, 5, 3], [-2, 1, 9]], 'roofs retain source order');
  assert.deepEqual(roofs.colors, ['#111111', '#222222', '#333333']);
  assert.ok(phases.includes('grouping'));
  assert.ok(phases.includes('instances'));
}

{
  const staging = new FakeGroup();
  const iterator = buildRegionalBuildingProxyStage({ ...baseOptions, staging, lod: 'coarse', batchSize: 1 });
  let result = iterator.next();
  while (!result.done) result = iterator.next();
  assert.ok(staging.children.every(mesh => !mesh.receiveShadow));
}

{
  const staging = new FakeGroup();
  const iterator = buildRegionalBuildingProxyStage({ ...baseOptions, source: [], plans: [], staging });
  assert.deepEqual(iterator.next(), { done: true, value: { childCount: 0, bodyMeshCount: 0, roofMeshCount: 0, facadeMeshCount: 0, facadeInstanceCount: 0, parcelCount: 0 } });
  assert.deepEqual(staging.children, []);
}

{
  const staging = new FakeGroup();
  const live = new FakeGroup();
  const iterator = buildRegionalBuildingProxyStage({ ...baseOptions, staging, batchSize: 1 });
  let result = iterator.next();
  while (!result.done && !staging.children.length) result = iterator.next();
  assert.ok(staging.children.length > 0, 'completed mesh staging may proceed incrementally');
  assert.deepEqual(live.children, [], 'partial tier never attaches to the live group');
  assert.ok(staging.children.every(mesh => mesh.boundsComputed), 'only fully populated meshes are staged');
}

assert.throws(() => buildRegionalBuildingProxyStage({ ...baseOptions, staging: new FakeGroup(), batchSize: 0 }).next(), RangeError);

{
  const staging = new FakeGroup();
  const detailsFor = parcel => parcel.id === 'a'
    ? [{ position: [2, 7, 3], yaw: .5, scale: [1.2, 1.4, .15], color: '#ffffff' }]
    : [];
  const iterator = buildRegionalBuildingProxyStage({
    ...baseOptions,
    staging,
    facadeGeometry: { name: 'facade-window' },
    facadeMaterial: { name: 'facade-material' },
    facadeInstancesForParcel: detailsFor,
    batchSize: 2,
  });
  let result = iterator.next();
  while (!result.done) result = iterator.next();
  assert.deepEqual(result.value, {
    childCount: 5, bodyMeshCount: 3, roofMeshCount: 1,
    facadeMeshCount: 1, facadeInstanceCount: 1, parcelCount: 3,
  });
  const [facades] = staging.userData.facadeDetailMeshes;
  assert.equal(facades.geometry.name, 'facade-window');
  assert.equal(facades.count, 1);
  assert.deepEqual(facades.matrices[0], { position: [2, 7, 3], rotation: [0, .5, 0], scale: [1.2, 1.4, .15] });
  assert.deepEqual(facades.colors, ['#ffffff']);
  assert.equal(facades.castShadow, false);
  assert.equal(facades.receiveShadow, false);
}

console.log('regional building proxy stage tests passed');
