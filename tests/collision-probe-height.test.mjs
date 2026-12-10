import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCollisionProbeActorY } from '../src/world/collision-probe-height.mjs';

test('uses bridge deck height for an off-car probe instead of terrain below the deck', () => {
  const calls = [];
  const y = resolveCollisionProbeActorY({
    x: 12,
    z: 28,
    carPosition: { x: 4, y: 9.5, z: 28 },
    carYaw: 0.75,
    bridgeEdgeId: 'bridge-east-deck',
    vehicleSurfaceHeightAt: (...args) => { calls.push(args); return 14; },
    terrainHeightAt: () => 0,
  });

  assert.equal(y, 14,
    'the actor is aligned to the elevated bridge deck, not a support below it');
  assert.deepEqual(calls, [[12, 28, 0.75, 'bridge-east-deck']]);
});

test('keeps the live car height when the probe matches its exact position', () => {
  let sampled = false;
  const y = resolveCollisionProbeActorY({
    x: 10,
    z: -7,
    carPosition: { x: 10, y: 12.25, z: -7 },
    vehicleSurfaceHeightAt: () => { sampled = true; return 0; },
    terrainHeightAt: () => 0,
  });

  assert.equal(y, 12.25);
  assert.equal(sampled, false, 'the live car keeps its runtime suspension height');
});

test('uses the terrain sampler on the ground when the vehicle sampler is absent', () => {
  const y = resolveCollisionProbeActorY({
    x: 30,
    z: 45,
    vehicleSurfaceHeightAt: null,
    terrainHeightAt: (x, z) => x + z / 10,
  });

  assert.equal(y, 34.5);
});

test('falls back to ground height when the vehicle sampler cannot resolve a surface', () => {
  const y = resolveCollisionProbeActorY({
    x: 3,
    z: 6,
    vehicleSurfaceHeightAt: () => Number.NaN,
    terrainHeightAt: () => 0.4,
  });

  assert.equal(y, 0.4);
});

test('rejects invalid coordinates and yaw', () => {
  assert.throws(() => resolveCollisionProbeActorY({ x: Number.NaN, z: 0, terrainHeightAt: () => 0 }),
    /finite x and z/);
  assert.throws(() => resolveCollisionProbeActorY({ x: 0, z: 0, carYaw: Infinity, terrainHeightAt: () => 0 }),
    /finite car yaw/);
});
