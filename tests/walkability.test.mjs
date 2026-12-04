import assert from 'node:assert/strict';
import test from 'node:test';
import { isWalkableWorldPoint } from '../src/world/walkability.mjs';
import { ROAD_EDGES, isWorldLand, isWorldRoad, legacyToWorld, worldToLegacy } from '../src/world/manifest.mjs';

const bayWaterPoint = (x, z) => x >= -660 && x <= 660 && z >= -985 && z <= -135;

test('legacy bay water stays blocked unless the shared road graph covers the point', () => {
  const legacy = { x: 0, z: -900 };
  const world = legacyToWorld(legacy.x, legacy.z);
  assert.equal(isWorldLand(world.x, world.z), false);
  assert.equal(isWorldRoad(world.x, world.z), false);
  assert.equal(isWalkableWorldPoint({
    ...legacy,
    worldX: world.x,
    worldZ: world.z,
    isWorldLand,
    isWorldRoad,
  }), false);
});

test('shared road centerlines crossing the legacy bay water mask stay traversable', () => {
  let sampledBayRoadPoints = 0;
  for (const edge of ROAD_EDGES) {
    for (let segmentIndex = 1; segmentIndex < edge.points.length; segmentIndex += 1) {
      const [ax, az] = edge.points[segmentIndex - 1];
      const [bx, bz] = edge.points[segmentIndex];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 12));
      for (let step = 0; step <= steps; step += 1) {
        const t = step / steps;
        const worldX = ax + (bx - ax) * t;
        const worldZ = az + (bz - az) * t;
        const local = worldToLegacy(worldX, worldZ);
        if (!bayWaterPoint(local.x, local.z) || !isWorldRoad(worldX, worldZ)) continue;
        sampledBayRoadPoints += 1;
        assert.equal(isWalkableWorldPoint({
          ...local,
          worldX,
          worldZ,
          isWorldLand,
          isWorldRoad,
        }), true, `${edge.id} at ${local.x.toFixed(1)}, ${local.z.toFixed(1)} must be passable`);
      }
    }
  }
  assert.ok(sampledBayRoadPoints > 100, `expected bay road samples; got ${sampledBayRoadPoints}`);
});

test('legacy land remains walkable even when the shared world sampler marks it water', () => {
  assert.equal(isWalkableWorldPoint({
    x: 0,
    z: -500,
    worldX: 1000,
    worldZ: 1800,
    legacyLand: true,
    isWorldLand: () => false,
    isWorldRoad: () => false,
  }), true);
});
