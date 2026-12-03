import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTrafficGraph, createLocalTrafficState, advanceLocalTraffic, sampleLocalTraffic } from '../src/world/local-traffic.mjs';

test('local traffic follows connected polyline segments without position jumps', () => {
  const graph = createLocalTrafficGraph([{ id: 'a', points: [[0, 0], [10, 0], [10, 10]] }]);
  const car = createLocalTrafficState(graph.segments[0], .8, 0);
  advanceLocalTraffic(car, 4);
  assert.deepEqual(sampleLocalTraffic(car), { x: 10, z: 2, dx: 0, dz: 1 });
  advanceLocalTraffic(car, 8);
  assert.deepEqual(sampleLocalTraffic(car), { x: 10, z: 10, dx: 0, dz: -1 });
});

test('shared road coordinates connect and separate roads stay separate', () => {
  const graph = createLocalTrafficGraph([
    { id: 'a', points: [[0, 0], [10, 0]] },
    { id: 'b', points: [[10, 0], [10, 10]] },
    { id: 'c', points: [[30, 0], [40, 0]] },
  ]);
  assert.equal(graph.nodes.get('10,0').edges.length, 2);
  const car = createLocalTrafficState(graph.segments[0], 0, 0);
  advanceLocalTraffic(car, 15);
  assert.equal(car.segment.roadId, 'b');
  assert.equal(sampleLocalTraffic(car).z, 5);
});
