import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { groupInstancesByChunk, spatialBinIndex, worldCellAddress } from '../src/world/spatial-instance-batches.mjs';

const options = {
  getPosition: entry => entry.position,
  chunkSize: 10,
  originX: -10,
  originZ: -20,
  columns: 2,
  rows: 3,
};

test('groups entries into stable-order chunk buckets without changing entry identity', () => {
  const entries = [
    { id: 'north-west', position: { x: -9, z: -19 } },
    { id: 'south-east', position: { x: 1, z: 1 } },
    { id: 'same-chunk-second', position: { x: -8, z: -18 } },
    { id: 'middle', position: [-1, -1] },
  ];

  const buckets = groupInstancesByChunk(entries, options);
  assert.deepEqual([...buckets.keys()], ['0:0', '1:2', '0:1']);
  assert.deepEqual(buckets.get('0:0'), [entries[0], entries[2]]);
  assert.deepEqual(buckets.get('1:2'), [entries[1]]);
  assert.deepEqual(buckets.get('0:1'), [entries[3]]);

  const grouped = [...buckets.values()].flat();
  assert.equal(grouped.length, entries.length);
  assert.equal(new Set(grouped).size, entries.length);
  assert.ok(entries.every(entry => grouped.includes(entry)));
});

test('assigns minimum, internal, and maximum boundaries consistently', () => {
  const entries = [
    { id: 'minimum', position: { x: -10, z: -20 } },
    { id: 'x-boundary', position: { x: 0, z: -15 } },
    { id: 'z-boundary', position: { x: -5, z: -10 } },
    { id: 'maximum', position: { x: 10, z: 10 } },
  ];
  const buckets = groupInstancesByChunk(entries, options);
  assert.deepEqual(buckets.get('0:0'), [entries[0]]);
  assert.deepEqual(buckets.get('1:0'), [entries[1]]);
  assert.deepEqual(buckets.get('0:1'), [entries[2]]);
  assert.deepEqual(buckets.get('1:2'), [entries[3]]);
});

test('returns no buckets for empty input', () => {
  assert.deepEqual([...groupInstancesByChunk([], options)], []);
});

test('preserves every out-of-envelope entry in the explicit outside bucket', () => {
  const entries = [
    { id: 'west', position: { x: -10.01, z: -10 } },
    { id: 'inside', position: { x: -10, z: -10 } },
    { id: 'north', position: { x: 0, z: -20.01 } },
    { id: 'east', position: { x: 10.01, z: 0 } },
    { id: 'south', position: { x: -5, z: 10.01 } },
  ];
  const buckets = groupInstancesByChunk(entries, options);
  assert.deepEqual(buckets.get('outside'), [entries[0], entries[2], entries[3], entries[4]]);
  assert.deepEqual(buckets.get('0:1'), [entries[1]]);
  const grouped = [...buckets.values()].flat();
  assert.equal(grouped.length, entries.length);
  assert.equal(new Set(grouped).size, entries.length);
});

test('separate cell batches expose independent Three.js frustum bounds', () => {
  const entries = [
    { id: 'visible', position: { x: 0, z: -5 } },
    { id: 'beyond-view', position: { x: 0, z: -18 } },
  ];
  const buckets = groupInstancesByChunk(entries, options);
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial();
  const meshes = new Map();

  for (const [key, bucket] of buckets) {
    const mesh = new THREE.InstancedMesh(geometry, material, bucket.length);
    const transform = new THREE.Object3D();
    for (let index = 0; index < bucket.length; index += 1) {
      const { x, z } = bucket[index].position;
      transform.position.set(x, 0, z);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    meshes.set(key, mesh);
  }

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 10);
  camera.lookAt(0, 0, -1);
  camera.updateMatrixWorld(true);
  const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(projection);
  const isVisible = mesh => frustum.intersectsSphere(mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld));

  assert.equal(meshes.size, 2);
  assert.equal(isVisible(meshes.get('1:1')), true);
  assert.equal(isVisible(meshes.get('1:0')), false);
  geometry.dispose();
  material.dispose();
});

test('rejects malformed options and positions', () => {
  assert.throws(() => groupInstancesByChunk(null, options), TypeError);
  assert.throws(() => groupInstancesByChunk([], null), TypeError);
  assert.throws(() => groupInstancesByChunk([], { ...options, getPosition: null }), TypeError);
  assert.throws(() => groupInstancesByChunk([], { ...options, chunkSize: 0 }), RangeError);
  assert.throws(() => groupInstancesByChunk([], { ...options, originX: Infinity }), RangeError);
  assert.throws(() => groupInstancesByChunk([], { ...options, columns: 1.5 }), RangeError);
  assert.throws(() => groupInstancesByChunk([], { ...options, rows: 0 }), RangeError);
  assert.throws(() => groupInstancesByChunk([{}], { ...options, getPosition: () => null }), TypeError);
  assert.throws(() => groupInstancesByChunk([{}], { ...options, getPosition: () => ({ x: NaN, z: 0 }) }), TypeError);
  assert.throws(() => groupInstancesByChunk([{}], { ...options, getPosition: () => [0, Infinity] }), TypeError);
});

test('maps dynamic positions to bounded bins and assigns the maximum edge to the last bin', () => {
  const config = { origin: -510, size: 102, count: 10 };
  assert.equal(spatialBinIndex(-510, config), 0);
  assert.equal(spatialBinIndex(-408, config), 1);
  assert.equal(spatialBinIndex(0, config), 5);
  assert.equal(spatialBinIndex(510, config), 9);
  assert.equal(spatialBinIndex(-510.01, config), -1);
  assert.equal(spatialBinIndex(510.01, config), -1);
  assert.throws(() => spatialBinIndex(NaN, config), TypeError);
  assert.throws(() => spatialBinIndex(0, { ...config, count: 1.5 }), RangeError);
});

test('subdivides each 250 m logical chunk into aligned 125 m world cells', () => {
  const chunking = { originX: -500, originZ: -500, chunkSize: 250, columns: 2, rows: 2, cellsPerChunk: 2 };
  assert.deepEqual(worldCellAddress(-500, -500, chunking), {
    column: 0, row: 0, cellColumn: 0, cellRow: 0, cellSize: 125, key: '0:0:0:0',
  });
  assert.deepEqual(worldCellAddress(-375, -375, chunking), {
    column: 0, row: 0, cellColumn: 1, cellRow: 1, cellSize: 125, key: '0:0:1:1',
  });
  assert.deepEqual(worldCellAddress(-250, -250, chunking), {
    column: 1, row: 1, cellColumn: 0, cellRow: 0, cellSize: 125, key: '1:1:0:0',
  });
  assert.deepEqual(worldCellAddress(0, 0, chunking), {
    column: 1, row: 1, cellColumn: 1, cellRow: 1, cellSize: 125, key: '1:1:1:1',
  });
  assert.equal(worldCellAddress(-500.01, -500, chunking), null);
  assert.throws(() => worldCellAddress(NaN, 0, chunking), TypeError);
  assert.throws(() => worldCellAddress(0, 0, { ...chunking, cellsPerChunk: 0 }), RangeError);
});
