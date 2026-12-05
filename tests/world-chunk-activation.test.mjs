import test from 'node:test';
import assert from 'node:assert/strict';
import { planWorldChunkActivation } from '../src/world/world-chunk-activation.mjs';

test('activates chunks whose AABB touches the active circle in nearest-first order', () => {
  const plan = planWorldChunkActivation({
    centerColumn: 2, centerRow: 2, gridColumns: 5, gridRows: 5,
    chunkSize: 250, activeRadius: 250, retentionRadius: 250,
  });
  assert.deepEqual(plan.activateKeys, ['2:2', '2:1', '1:2', '3:2', '2:3', '1:1', '3:1', '1:3', '3:3']);
});

test('keeps loaded chunks in the larger retention radius and unloads those outside it', () => {
  const plan = planWorldChunkActivation({
    centerColumn: 2, centerRow: 2, gridColumns: 5, gridRows: 5,
    chunkSize: 250, activeRadius: 0, retentionRadius: 250,
    loadedKeys: ['2:2', '1:2', '0:0', '1:2'],
  });
  assert.deepEqual(plan.activateKeys, []);
  assert.deepEqual(plan.retainKeys, ['2:2', '2:1', '1:2', '3:2', '2:3', '1:1', '3:1', '1:3', '3:3']);
  assert.deepEqual(plan.unloadKeys, ['0:0']);
});

test('clips candidate chunks at grid edges', () => {
  const plan = planWorldChunkActivation({
    centerColumn: 0, centerRow: 0, gridColumns: 2, gridRows: 2,
    chunkSize: 250, activeRadius: 1000, retentionRadius: 1000,
  });
  assert.deepEqual(plan.activateKeys, ['0:0', '1:0', '0:1', '1:1']);
});

test('prioritizes nearby camera-forward chunks without omitting the rest of the active ring', () => {
  const plan = planWorldChunkActivation({
    centerColumn: 2, centerRow: 2, gridColumns: 7, gridRows: 7,
    chunkSize: 250, activeRadius: 500, retentionRadius: 500,
    viewDirection: { x: 1, z: 0 }, viewPriorityDistance: 500,
    viewHalfAngleRadians: Math.PI / 4,
  });
  assert.deepEqual(plan.activateKeys.slice(0, 2), ['2:2', '3:2'], 'center and first forward chunk retain nearest-first order');
  assert.ok(plan.activateKeys.indexOf('4:2') < plan.activateKeys.indexOf('1:2'), 'visible forward coverage is queued before an equally near behind-the-player chunk');
  const unprioritized = planWorldChunkActivation({
    centerColumn: 2, centerRow: 2, gridColumns: 7, gridRows: 7,
    chunkSize: 250, activeRadius: 500, retentionRadius: 500,
  });
  assert.equal(plan.activateKeys.length, unprioritized.activateKeys.length, 'view priority changes order only, not active chunk coverage');
  assert.deepEqual(new Set(plan.activateKeys), new Set(unprioritized.activateKeys));
});

test('rejects malformed camera-forward priority settings', () => {
  const input = { centerColumn: 1, centerRow: 1, gridColumns: 3, gridRows: 3, activeRadius: 0 };
  assert.throws(() => planWorldChunkActivation({ ...input, viewDirection: { x: NaN, z: 1 }, viewPriorityDistance: 250 }), TypeError);
  assert.throws(() => planWorldChunkActivation({ ...input, viewDirection: { x: 0, z: 0 }, viewPriorityDistance: 250 }), RangeError);
  assert.throws(() => planWorldChunkActivation({ ...input, viewPriorityDistance: -1 }), RangeError);
});

test('does not duplicate activation or unload keys', () => {
  const plan = planWorldChunkActivation({
    centerColumn: 0, centerRow: 0, gridColumns: 2, gridRows: 2,
    chunkSize: 250, activeRadius: 0, retentionRadius: 0,
    loadedKeys: ['8:8', '8:8'],
  });
  assert.deepEqual(plan.activateKeys, ['0:0']);
  assert.deepEqual(plan.unloadKeys, ['8:8']);
});
