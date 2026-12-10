import assert from 'node:assert/strict';
import { buildRegionalRoadMeshStage, hasRegionalRoadMeshStageData, isRegionalRoadTileBuildCurrent } from '../src/world/regional-road-mesh-stage.mjs';

class FakeBufferAttribute {
  constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; }
}

class FakeBufferGeometry {
  constructor() { this.attributes = {}; }
  setAttribute(name, attribute) { this.attributes[name] = attribute; }
  setIndex(attribute) { this.index = attribute; }
  computeVertexNormals() { this.normalsComputed = true; }
}

class FakeMesh {
  constructor(geometry, material) { this.geometry = geometry; this.material = material; }
}

class FakeGroup {
  constructor() { this.children = []; this.userData = {}; }
  add(mesh) { this.children.push(mesh); }
}

const THREE = { BufferAttribute: FakeBufferAttribute, BufferGeometry: FakeBufferGeometry, Mesh: FakeMesh };
const materials = Object.fromEntries(['road', 'sidewalk', 'westbrookWalk', 'marking', 'yellowMarking', 'island'].map(kind => [kind, { kind }]));
const batches = {
  roadPositions: [1, 2, 3, 4, 5, 6, 7, 8, 9], roadIndices: [2, 0, 1],
  sidewalkPositions: [-2, 1, 4, 0, 2, 8, 2, 3, 12], sidewalkIndices: [1, 2, 0],
  westbrookWalkPositions: [8, 0, -4, 12, 0, -2, 16, 0, 0], westbrookWalkIndices: [0, 1, 2],
  markingPositions: [3, 4, 5, 6, 7, 8, 9, 10, 11], markingIndices: [2, 1, 0],
  yellowMarkingPositions: [11, 12, 13, 14, 15, 16, 17, 18, 19], yellowMarkingIndices: [0, 2, 1],
  islandPositions: [20, 0, 20, 22, 0, 20, 20, 0, 22], islandIndices: [0, 1, 2],
};

assert.equal(hasRegionalRoadMeshStageData(null), false);
assert.equal(hasRegionalRoadMeshStageData({ roadPositions: [0, 0, 0], roadIndices: [0] }), true,
  'road-only content must retain a chunk even when terrain clipping leaves no triangles');
assert.equal(hasRegionalRoadMeshStageData({ roadPositions: [0, 0, 0], roadIndices: [] }), false);
assert.equal(hasRegionalRoadMeshStageData({ yellowMarkingPositions: [0, 0, 0], yellowMarkingIndices: [0] }), true);

{
  const group = { userData: { roadTileBuildTarget: 'queued' } };
  const job = { chunkKey: '27:28', group };
  const pendingTerrainChunks = new Map([['27:28', group]]);
  assert.equal(isRegionalRoadTileBuildCurrent(job, { activeTerrainChunks: new Map(), pendingTerrainChunks }), true,
    'road tiles remain current while their terrain chunk is waiting to activate');
  assert.equal(isRegionalRoadTileBuildCurrent(job, { activeTerrainChunks: new Map(), pendingTerrainChunks: new Map() }), false);
  assert.equal(isRegionalRoadTileBuildCurrent(job, { activeTerrainChunks: new Map([['27:28', group]]), pendingTerrainChunks: new Map() }), true,
    'the active owner keeps the road stage current');
  group.userData.roadTileBuildTarget = null;
  assert.equal(isRegionalRoadTileBuildCurrent(job, { activeTerrainChunks: new Map(), pendingTerrainChunks }), false);
}

{
  const staging = new FakeGroup();
  const iterator = buildRegionalRoadMeshStage({
    staging, batches, THREE, materials, column: 7, row: 9, vertexBatchSize: 2, indexBatchSize: 1,
  });
  const phases = [];
  let result = iterator.next();
  assert.equal(staging.userData.roadTileGeometries.length, 1, 'geometry ownership is recorded before the first yield');
  assert.equal(staging.children.length, 0, 'unfinished mesh stays off the staging group');
  while (!result.done) { phases.push([result.value.phase, result.value.kind]); result = iterator.next(); }

  assert.deepEqual(result.value, { kindCount: 6, vertexCount: 18, indexCount: 18, geometryCount: 6 });
  assert.deepEqual(staging.children.map(mesh => mesh.name), [
    'regional-road-7:9', 'regional-sidewalk-7:9', 'regional-westbrookWalk-7:9',
    'regional-marking-7:9', 'regional-yellowMarking-7:9', 'regional-island-7:9',
  ]);
  assert.deepEqual(staging.children.map(mesh => mesh.material), [
    materials.road, materials.sidewalk, materials.westbrookWalk, materials.marking, materials.yellowMarking, materials.island,
  ]);
  assert.ok([...staging.children.slice(0, 3), staging.children[5]].every(mesh => mesh.geometry.normalsComputed));
  assert.ok(staging.children.slice(3, 5).every(mesh => !mesh.geometry.normalsComputed));
  assert.deepEqual(staging.children.map(mesh => mesh.receiveShadow), [true, true, true, false, false, true]);
  assert.deepEqual(staging.children.slice(3, 5).map(mesh => mesh.renderOrder), [3, 3]);

  const [road, sidewalk, walk, marking, yellow, island] = staging.children;
  assert.ok(road.geometry.attributes.position.array instanceof Float32Array);
  assert.deepEqual([...road.geometry.attributes.position.array], batches.roadPositions);
  assert.deepEqual([...road.geometry.index.array], batches.roadIndices);
  assert.ok(road.geometry.index.array instanceof Uint16Array);
  assert.deepEqual([...road.geometry.attributes.uv.array], [.25, .75, 1, 1.5, 1.75, 2.25]);
  assert.deepEqual([...sidewalk.geometry.attributes.uv.array], [-1, 2, 0, 4, 1, 6]);
  assert.deepEqual([...walk.geometry.attributes.uv.array], [4, -2, 6, -1, 8, 0]);
  assert.equal(marking.geometry.attributes.uv, undefined);
  assert.equal(yellow.geometry.attributes.uv, undefined);
  assert.deepEqual([...island.geometry.attributes.uv.array], [10, 10, 11, 10, 10, 11]);

  assert.equal(phases.filter(([phase]) => phase === 'vertices').length, 12);
  assert.equal(phases.filter(([phase]) => phase === 'indices').length, 18);
  assert.deepEqual(phases.filter(([phase]) => phase === 'kind-complete').map(([, kind]) => kind), [
    'road', 'sidewalk', 'westbrookWalk', 'marking', 'yellowMarking', 'island',
  ]);
}

{
  const staging = new FakeGroup();
  const largePositions = new Float32Array(65536 * 3);
  const iterator = buildRegionalRoadMeshStage({
    staging,
    batches: { markingPositions: largePositions, markingIndices: [0, 65535] },
    THREE,
    materials,
    column: 0,
    row: 0,
    vertexBatchSize: 65536,
  });
  let result = iterator.next();
  while (!result.done) result = iterator.next();
  assert.ok(staging.children[0].geometry.index.array instanceof Uint32Array);
  assert.deepEqual([...staging.children[0].geometry.index.array], [0, 65535]);
}

{
  const staging = new FakeGroup();
  const iterator = buildRegionalRoadMeshStage({ staging, batches: {}, THREE, materials, column: 0, row: 0 });
  assert.deepEqual(iterator.next(), { done: true, value: { kindCount: 0, vertexCount: 0, indexCount: 0, geometryCount: 0 } });
  assert.deepEqual(staging.children, []);
}

console.log('regional road mesh stage tests passed');
