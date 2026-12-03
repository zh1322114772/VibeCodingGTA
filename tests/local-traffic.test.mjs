import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTrafficGraph, createLocalTrafficState, advanceLocalTraffic, sampleLocalTraffic, shouldYieldAtJunction } from '../src/world/local-traffic.mjs';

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

test('one equal-distance approach yields until the winning car clears the junction', () => {
  const graph = createLocalTrafficGraph([
    { id: 'a', points: [[-30, 0], [0, 0]] },
    { id: 'b', points: [[0, -30], [0, 0]] },
    { id: 'c', points: [[0, 0], [30, 0]] },
  ]);
  const first = createLocalTrafficState(graph.segments[0], .6, 0);
  const second = createLocalTrafficState(graph.segments[1], .6, 1);
  assert.equal(shouldYieldAtJunction(first, [first, second]), false);
  assert.equal(shouldYieldAtJunction(second, [first, second]), true);
  advanceLocalTraffic(first, 15);
  assert.equal(shouldYieldAtJunction(second, [first, second]), true);
  advanceLocalTraffic(first, 10);
  assert.equal(shouldYieldAtJunction(second, [first, second]), false);
});
