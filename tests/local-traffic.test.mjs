import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTrafficGraph, createLocalTrafficState, advanceLocalTraffic, sampleLocalTraffic, sampleLocalTrafficPose, selectRoadsBySourceIds, shouldYieldAtJunction } from '../src/world/local-traffic.mjs';

test('local traffic follows connected polyline segments without position jumps', () => {
  const graph = createLocalTrafficGraph([{ id: 'a', points: [[0, 0], [10, 0], [10, 10]] }]);
  const car = createLocalTrafficState(graph.segments[0], .8, 0);
  advanceLocalTraffic(car, 4);
  assert.deepEqual(sampleLocalTraffic(car), { x: 10, z: 2, dx: 0, dz: 1 });
  advanceLocalTraffic(car, 8);
  assert.deepEqual(sampleLocalTraffic(car), { x: 10, z: 10, dx: 0, dz: -1 });
});

test('lane position and heading remain continuous at a turn', () => {
  const graph = createLocalTrafficGraph([{ id: 'a', points: [[0, 0], [20, 0], [20, 20]] }]);
  const car = createLocalTrafficState(graph.segments[0], 0, 0);
  advanceLocalTraffic(car, 19.99);
  const before = sampleLocalTrafficPose(car);
  advanceLocalTraffic(car, .02);
  const after = sampleLocalTrafficPose(car);
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < .1);
  assert.ok(Math.hypot(after.dx - before.dx, after.dz - before.dz) < .01);
  advanceLocalTraffic(car, 7);
  const finished = sampleLocalTrafficPose(car);
  assert.ok(Math.abs(finished.dx) < 1e-8 && Math.abs(finished.dz - 1) < 1e-8);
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

test('same-grade crossings become four-way nodes without joining a bridge', () => {
  const graph = createLocalTrafficGraph([
    { id: 'east', points: [[-20, 0], [20, 0]] },
    { id: 'north', points: [[0, -20], [0, 20]] },
    { id: 'bridge', bridge: true, points: [[10, -20], [10, 20]] },
  ]);
  assert.equal(graph.nodes.get('0,0').edges.length, 4);
  assert.equal(graph.nodes.has('10,0'), false);
  const car = createLocalTrafficState(graph.segments.find(s => s.roadId === 'east'), 0, 0);
  advanceLocalTraffic(car, 20);
  assert.deepEqual([car.from.x, car.from.z], [0, 0]);
});

test('neighborhood traffic avoids segments outside its district', () => {
  const graph = createLocalTrafficGraph([
    { id: 'local-westbrook-test', points: [[-20, 0], [20, 0]] },
    { id: 'arterial', points: [[0, -20], [0, 20]] },
  ]);
  for (const segment of graph.segments) segment.inWestbrook = segment.roadId !== 'arterial';
  const car = createLocalTrafficState(graph.segments[0], 0, 0);
  car.localOnly = true;
  advanceLocalTraffic(car, 25);
  assert.equal(car.segment.roadId, 'local-westbrook-test');
  assert.equal(sampleLocalTraffic(car).x, 5);
});

test('traffic graph carries authored road class, lane count and speed limit', () => {
  const graph = createLocalTrafficGraph([{
    id: 'regional-highway', roadClass: 'highway', laneCount: 4, speedLimitKph: 100,
    points: [[0, 0], [100, 0]],
  }]);
  assert.equal(graph.segments[0].roadClass, 'highway');
  assert.equal(graph.segments[0].laneCount, 4);
  assert.equal(graph.segments[0].speedLimitKph, 100);
});

test('source-road selection preserves every split section under its original route ID', () => {
  const roads = [
    { id: 'ring-through-1', sourceRoadId: 'ring', points: [[0, 0], [10, 0]] },
    { id: 'ring-overpass', sourceRoadId: 'ring', bridge: true, points: [[10, 0], [20, 0]] },
    { id: 'ring-ramp', sourceRoadId: 'ring', points: [[20, 0], [30, 0]] },
    { id: 'unrelated', points: [[0, 20], [10, 20]] },
  ];
  const selected = selectRoadsBySourceIds(roads, ['ring']);
  assert.deepEqual(selected.map(road => road.id), ['ring-through-1', 'ring-overpass', 'ring-ramp']);
  const graph = createLocalTrafficGraph(selected);
  assert.ok(graph.segments.every(segment => segment.sourceRoadId === 'ring'));
  assert.throws(() => selectRoadsBySourceIds(roads, null), TypeError);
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
