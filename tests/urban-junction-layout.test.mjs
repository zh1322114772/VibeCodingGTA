import assert from 'node:assert/strict';
import test from 'node:test';
import { createTrafficSignalPlan } from '../src/world/intersection-controls.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';

const road = id => {
  const edge = ROAD_EDGES.find(candidate => candidate.id === id);
  assert.ok(edge, `${id} is in the shared road graph`);
  return edge;
};

function intersectionsBetween(first, second) {
  const intersections = [];
  for (let a = 1; a < first.points.length; a += 1) {
    const p = first.points[a - 1], q = first.points[a];
    const rx = q[0] - p[0], rz = q[1] - p[1];
    for (let b = 1; b < second.points.length; b += 1) {
      const r = second.points[b - 1], s = second.points[b];
      const sx = s[0] - r[0], sz = s[1] - r[1];
      const denominator = rx * sz - rz * sx;
      if (Math.abs(denominator) < 1e-9) continue;
      const qpx = r[0] - p[0], qpz = r[1] - p[1];
      const firstT = (qpx * sz - qpz * sx) / denominator;
      const secondT = (qpx * rz - qpz * rx) / denominator;
      if (firstT < -1e-8 || firstT > 1 + 1e-8 || secondT < -1e-8 || secondT > 1 + 1e-8) continue;
      const point = [p[0] + firstT * rx, p[1] + firstT * rz];
      if (!intersections.some(other => Math.hypot(other[0] - point[0], other[1] - point[1]) < 0.1)) {
        intersections.push(point);
      }
    }
  }
  return intersections;
}

test('Neon Mile connector roads meet the arterial at deliberate shared nodes', () => {
  const arterial = road('downtown-neon-mile');
  const studio = road('local-neon-mile-studio-row');
  const midtown = road('local-neon-mile-midtown-market-avenue');
  const westMarket = road('local-neon-mile-west-market-street');
  const esplanade = road('local-neon-mile-arts-market-esplanade');
  const theatre = road('local-neon-mile-theatre-boulevard');
  const artsLane = road('local-neon-mile-arts-market-lane');

  assert.deepEqual(intersectionsBetween(arterial, studio), [[1810, 1700]]);
  assert.deepEqual(intersectionsBetween(arterial, midtown), [[1660, 1540]]);
  assert.deepEqual(intersectionsBetween(midtown, studio), [[1810, 1880]]);
  assert.deepEqual(intersectionsBetween(arterial, westMarket), [[1660, 1540]]);
  assert.deepEqual(intersectionsBetween(arterial, esplanade), [[1915, 1866]]);
  assert.deepEqual(intersectionsBetween(studio, esplanade), [[1950, 1680]]);
  assert.deepEqual(intersectionsBetween(westMarket, artsLane), [[1685, 1700], [1710, 1855]]);
  assert.deepEqual(intersectionsBetween(esplanade, theatre), [[1870, 1890]]);

  const signal = createTrafficSignalPlan(ROAD_EDGES).find(node => Math.hypot(node.x - 1915, node.z - 1866) < 0.01);
  assert.ok(signal, 'the arterial/esplanade crossing receives a traffic signal');
  assert.deepEqual(new Set(signal.sourceRoadIds), new Set([arterial.id, esplanade.id]));
  assert.equal(signal.approaches.length, 4, 'the signal node remains within the four-approach limit');
  assert.ok(signal.phaseCount >= 2, 'conflicting approaches receive separate signal phases');
});
