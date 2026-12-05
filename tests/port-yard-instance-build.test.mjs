import assert from 'node:assert/strict';
import { buildPortYardInstanceStage } from '../src/world/port-yard-instance-build.mjs';

class FakeObject3D {
  constructor() {
    this.position = { set: (x, y, z) => { this.position.value = [x, y, z]; } };
    this.rotation = { set: (x, y, z) => { this.rotation.value = [x, y, z]; } };
    this.scale = { set: (x, y, z) => { this.scale.value = [x, y, z]; } };
  }

  updateMatrix() {
    this.matrix = {
      position: [...this.position.value],
      rotation: [...this.rotation.value],
      scale: [...this.scale.value],
    };
  }
}

class FakeColor {
  constructor(value) { this.value = value; this.multiplier = 1; }
  multiplyScalar(value) { this.multiplier *= value; return this; }
}

class FakeInstancedMesh {
  constructor(geometry, material, count) {
    this.geometry = geometry;
    this.material = material;
    this.count = count;
    this.matrices = [];
    this.colors = [];
    this.instanceMatrix = {};
    this.instanceColor = {};
  }
  setMatrixAt(index, matrix) { this.matrices[index] = structuredClone(matrix); }
  setColorAt(index, color) { this.colors[index] = { value: color.value, multiplier: color.multiplier }; }
  computeBoundingSphere() { this.boundsComputed = true; }
}

class FakeGroup {
  constructor() { this.children = []; this.userData = {}; }
  add(mesh) { this.children.push(mesh); }
}

const THREE = { Object3D: FakeObject3D, Color: FakeColor, InstancedMesh: FakeInstancedMesh };
const geometry = {
  stack1: { id: 'stack1' }, stack2: { id: 'stack2' }, crane: { id: 'crane' }, canopy: { id: 'canopy' }, tank: { id: 'tank' },
};
const materials = { container: { id: 'container' }, crane: { id: 'crane' }, canopy: { id: 'canopy' }, tank: { id: 'tank' } };
const baseOptions = {
  THREE,
  containerGeometries: new Map([[1, geometry.stack1], [2, geometry.stack2]]),
  materials,
  craneGeometry: geometry.crane,
  canopyGeometry: geometry.canopy,
  tankGeometry: geometry.tank,
  worldToLegacy: (x, z) => ({ x: x + 100, z: z + 200 }),
  terrainHeight: (x, z) => x * 0.1 + z * 0.01,
  sceneYaw: rotation => rotation + 0.25,
};
const record = (kind, x, overrides = {}) => ({
  kind,
  stackCount: 1,
  position: { x, z: x + 1 },
  rotation: x / 10,
  widthM: 2 + x,
  heightM: 3 + x,
  depthM: 4 + x,
  paintColor: `paint-${x}`,
  wear: 0.5,
  ...overrides,
});

{
  const staging = new FakeGroup();
  const details = [
    record('gantryCrane', 1),
    record('containerStack', 2, { stackCount: 2 }),
    record('containerStack', 3, { stackCount: 1 }),
    record('containerStack', 4, { stackCount: 2 }),
    record('loadingCanopy', 5),
    record('tankKind', 6),
  ];
  const iterator = buildPortYardInstanceStage({ ...baseOptions, details, staging });
  let result = iterator.next();
  while (!result.done) result = iterator.next();

  assert.deepEqual(result.value, { detailCount: 6, stackCount: 3, meshCount: 5 });
  assert.deepEqual(staging.userData.portYardMeshes, staging.children);
  assert.deepEqual(staging.children.map(mesh => [mesh.geometry, mesh.material]), [
    [geometry.stack2, materials.container],
    [geometry.stack1, materials.container],
    [geometry.crane, materials.crane],
    [geometry.canopy, materials.canopy],
    [geometry.tank, materials.tank],
  ]);
  assert.deepEqual(staging.children.map(mesh => mesh.count), [2, 1, 1, 1, 1]);
  assert.ok(staging.children.every(mesh => mesh.castShadow && mesh.receiveShadow && mesh.boundsComputed));

  const [stack2, stack1, crane, canopy, tank] = staging.children;
  assert.deepEqual(stack2.matrices.map(matrix => matrix.position), [[102, 14.73, 203], [104, 15.95, 205]]);
  assert.deepEqual(stack2.matrices[0].rotation, [0, 0.45, 0]);
  assert.deepEqual(stack2.matrices[0].scale, [4, 5, 6]);
  assert.deepEqual(stack2.colors, [
    { value: 'paint-2', multiplier: 0.91 },
    { value: 'paint-4', multiplier: 0.91 },
  ]);
  assert.deepEqual(stack1.colors, [{ value: 'paint-3', multiplier: 0.91 }]);
  assert.deepEqual(crane.matrices[0].position, [101, 14.120000000000001, 202]);
  assert.deepEqual(canopy.matrices[0].rotation, [0, 0.75, 0]);
  assert.equal(tank.matrices.length, 1);
  assert.equal(crane.colors.length, 0);
}

{
  const staging = new FakeGroup();
  const iterator = buildPortYardInstanceStage({ ...baseOptions, details: [], staging });
  assert.deepEqual(iterator.next(), { done: true, value: { detailCount: 0, stackCount: 0, meshCount: 0 } });
  assert.deepEqual(staging.children, []);
}

{
  const staging = new FakeGroup();
  const details = [record('containerStack', 1), record('gantryCrane', 2)];
  const iterator = buildPortYardInstanceStage({
    ...baseOptions,
    details,
    staging,
    groupingBatchSize: 1,
    instanceBatchSize: 1,
  });
  const phases = [];
  let result = iterator.next();
  while (!result.done) { phases.push(result.value.phase); result = iterator.next(); }
  assert.deepEqual(phases, ['grouping', 'grouping', 'instances', 'instances']);
  assert.equal(staging.children.length, 2);
}

console.log('port-yard staged instance builder tests passed');
