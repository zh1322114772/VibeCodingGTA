import assert from 'node:assert/strict';
import test from 'node:test';
import { createCityAlert } from '../src/systems/city-alert.mjs';
import { createLocalTrafficGraph, createLocalTrafficState, advanceLocalTraffic } from '../src/world/local-traffic.mjs';

test('responders search the last sighting and release after safe time', () => {
  const alert = createCityAlert();
  const point = { x: 1, z: 2 };
  alert.tick(1, point);
  assert.equal(alert.level, 0);
  for (let i = 0; i < 7; i++) alert.report(point);
  assert.equal(alert.level, 5);
  assert.equal(alert.phase, 'investigate');
  alert.tick(1, point);
  assert.equal(alert.phase, 'pursuit');
  point.x = 99;
  alert.tick(14, null);
  assert.equal(alert.phase, 'search');
  assert.equal(alert.target.x, 1);
  alert.tick(1, point);
  alert.tick(15, null);
  assert.equal(alert.level, 4);
  alert.tick(60, null);
  assert.equal(alert.phase, 'clear');
  assert.equal(alert.target, null);
});

test('a responder chooses the legal branch toward the sighting', () => {
  const graph = createLocalTrafficGraph([
    { id: 'through', points: [[-40,0],[0,0],[40,0]] },
    { id: 'branch', points: [[0,0],[0,40]] },
  ]);
  const route = createLocalTrafficState(graph.segments[0], 1, 0);
  route.destination = { x: 0, z: 45 };
  advanceLocalTraffic(route, 1);
  assert.equal(route.segment.roadId, 'branch');
  assert.equal(route.distance, 1);
});
