import assert from 'node:assert/strict';
import test from 'node:test';
import { createCollisionBoundsIndex } from '../src/world/collision-bounds-index.mjs';
import { queryCollisionOverlayBounds } from '../src/world/collision-overlay-query.mjs';

test('collision overlay radius query includes a rotated blocker beyond the old fixed neighborhood', () => {
  const envelope = { minX: -512, maxX: 512, minZ: -512, maxZ: 512 };
  const index = createCollisionBoundsIndex(envelope, 64);
  const rotatedBlocker = {
    id: 'long-rotated-wall', x: 350, z: 0, width: 200, depth: 200, rotation: Math.PI / 4,
  };
  index.add(rotatedBlocker, { x: rotatedBlocker.x, z: rotatedBlocker.z });

  const center = { x: 100, z: 0 };
  assert.equal(index.queryCellNeighborhood(center, 1, []).includes(rotatedBlocker), false,
    'the prior 3×3-cell overlay query omits this touching rotated wall');

  const result = queryCollisionOverlayBounds(index, {
    worldX: center.x, worldZ: center.z, localX: center.x, localZ: center.z, radius: 128,
  });
  assert.ok(result.candidates.includes(rotatedBlocker), 'the radius-sized broadphase reaches the wall cell');
  assert.ok(result.bounds.includes(rotatedBlocker), 'the visible overlay includes the wall whose rotated footprint touches the radius');
});

test('collision overlay radius query excludes blockers outside its radius and rejects invalid input', () => {
  const index = createCollisionBoundsIndex({ minX: 0, maxX: 1024, minZ: 0, maxZ: 1024 }, 64);
  const distant = { id: 'distant', x: 800, z: 800, width: 4, depth: 4 };
  index.add(distant, { x: distant.x, z: distant.z });
  assert.deepEqual(queryCollisionOverlayBounds(index, {
    worldX: 100, worldZ: 100, localX: 100, localZ: 100, radius: 40,
  }).bounds, []);
  assert.throws(() => queryCollisionOverlayBounds(index, {
    worldX: 0, worldZ: 0, localX: 0, localZ: 0, radius: Number.NaN,
  }), RangeError);
});

test('collision overlay accepts the x/z world point returned by legacyToWorld', () => {
  const index = createCollisionBoundsIndex({ minX: -256, maxX: 256, minZ: -256, maxZ: 256 }, 64);
  const nearby = { id: 'nearby-wall', x: 28, z: -36, width: 8, depth: 5 };
  index.add(nearby, { x: nearby.x, z: nearby.z });

  const result = queryCollisionOverlayBounds(index, {
    x: 28, z: -36, localX: 28, localZ: -36, radius: 12,
  });
  assert.ok(result.candidates.includes(nearby));
  assert.ok(result.bounds.includes(nearby));
});
