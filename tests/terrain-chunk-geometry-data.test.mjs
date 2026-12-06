import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildTerrainChunkGeometryData } from '../src/world/terrain-chunk-geometry-data.mjs';

const input = {
  positions: [0, 0, 0, 2, 0, 0, 0, 0, 2, 2, 1, 2],
  colors: Array(12).fill(.5),
  uvs: [0, 0, 1, 0, 0, 1, 1, 1],
  indices: [0, 1, 2, 1, 3, 2],
};
const generator = buildTerrainChunkGeometryData(input, {
  valuesPerBatch: 2,
  trianglesPerBatch: 1,
  verticesPerBatch: 2,
});
const phases = [];
let result;
do {
  result = generator.next();
  if (!result.done) phases.push(result.value.phase);
} while (!result.done);

const data = result.value;
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
geometry.computeVertexNormals();
assert.deepEqual(Array.from(data.normals), Array.from(geometry.attributes.normal.array),
  'batched normals match Three.js indexed face-normal accumulation exactly');
assert.ok(phases.includes('position-copy') && phases.includes('index-copy')
  && phases.includes('normal-accumulate') && phases.includes('normal-normalize'),
'GPU arrays and normals yield through bounded build phases');
assert.ok(data.positions instanceof Float32Array && data.colors instanceof Float32Array
  && data.uvs instanceof Float32Array && data.indices instanceof Uint16Array,
'terrain mesh data is ready for direct BufferAttribute ownership');

const invalid = buildTerrainChunkGeometryData({ ...input, indices: [0, 1, 8] }, { valuesPerBatch: 8 });
assert.throws(() => { while (!invalid.next().done) {} }, /missing vertex/,
  'invalid terrain triangles fail before geometry activation');
geometry.dispose();
console.log('terrain chunk geometry data tests passed');
