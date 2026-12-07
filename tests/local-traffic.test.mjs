import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTrafficGraph, createLocalTrafficState, createRegionalTrafficAssignments, advanceLocalTraffic, sampleLocalTraffic, sampleLocalTrafficPose, selectRoadsBySourceIds, shouldYieldAtJunction } from '../src/world/local-traffic.mjs';
import { createTrafficSignalPlan, shouldStopForTrafficSignal, trafficNodeKey, trafficSignalPhase } from '../src/world/intersection-controls.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';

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
  assert.ok(graph.segments.filter(segment => segment.roadId === 'bridge').every(segment => segment.bridge));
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

test('regional traffic starts on distinct, deterministic road spans at the requested density', () => {
  const segmentsByRegion = new Map(['downtown', 'neon-mile', 'port-azure'].map((regionId, regionIndex) => [regionId,
    Array.from({ length: 32 + regionIndex }, (_, index) => ({ id: `${regionId}-${index}`, length: 40 + index }))]));
  const first = createRegionalTrafficAssignments(segmentsByRegion, 27, 24);
  assert.deepEqual(first, createRegionalTrafficAssignments(segmentsByRegion, 27, 24));
  assert.equal(first.length, 81);
  assert.deepEqual(first.map(item => item.id), Array.from({ length: 81 }, (_, index) => index + 24));
  for (const [regionId, segments] of segmentsByRegion) {
    const assignments = first.filter(item => item.regionId === regionId);
    assert.equal(assignments.length, 27);
    assert.equal(new Set(assignments.map(item => item.segment.id)).size, 27,
      `${regionId} vehicles should begin on separate road spans`);
    assert.ok(assignments.every(item => item.fraction >= .14 && item.fraction <= .86));
  }
  assert.throws(() => createRegionalTrafficAssignments(new Map([['empty', []]]), 1), RangeError);
  assert.throws(() => createRegionalTrafficAssignments(new Map(), 0), TypeError);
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

test('urban major-road junctions receive signals while roundabouts, bridges and rural junctions stay uncontrolled', () => {
  const roads = [
    { id: 'downtown-east-west', from: 'downtown', roadClass: 'main-street', laneCount: 4, points: [[-40, 0], [40, 0]] },
    { id: 'downtown-north-south', from: 'downtown', roadClass: 'collector', laneCount: 2, points: [[0, -40], [0, 40]] },
    { id: 'downtown-roundabout', from: 'downtown', roadClass: 'boulevard', points: [[40, 40], [80, 40], [80, 80]] },
    { id: 'downtown-roundabout-link', from: 'downtown', roadClass: 'collector', points: [[40, 40], [40, 80]] },
    { id: 'downtown-overpass', from: 'downtown', roadClass: 'arterial', bridge: true, points: [[120, -40], [120, 40]] },
    { id: 'downtown-underpass', from: 'downtown', roadClass: 'collector', points: [[80, 0], [160, 0]] },
    { id: 'downtown-bridge-approach', from: 'downtown', roadClass: 'main-street', bridge: true, points: [[220, -40], [220, 0]] },
    { id: 'downtown-bridge-landing-east', from: 'downtown', roadClass: 'collector', points: [[220, 0], [260, 0]] },
    { id: 'downtown-bridge-landing-north', from: 'downtown', roadClass: 'collector', points: [[220, 0], [220, 40]] },
    { id: 'pinewood-road', from: 'pinewood', roadClass: 'boulevard', points: [[200, -40], [200, 40]] },
    { id: 'pinewood-crossing', from: 'pinewood', roadClass: 'street', points: [[160, 0], [240, 0]] },
  ];
  const plan = createTrafficSignalPlan(roads);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].key, trafficNodeKey({ x: 0, z: 0 }));
  assert.equal(plan[0].approaches.length, 4);
  assert.throws(() => createTrafficSignalPlan(null), TypeError);
});

test('signal planning resolves split route source IDs when segment IDs differ', () => {
  const roads = [
    { id: 'downtown-main-segment-1', sourceRoadId: 'downtown-main', from: 'downtown', roadClass: 'boulevard', points: [[-30, 0], [0, 0]] },
    { id: 'downtown-main-segment-2', sourceRoadId: 'downtown-main', from: 'downtown', roadClass: 'boulevard', points: [[0, 0], [30, 0]] },
    { id: 'downtown-cross', from: 'downtown', roadClass: 'street', points: [[0, -30], [0, 30]] },
  ];
  const plan = createTrafficSignalPlan(roads);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].key, '0,0');
  assert.deepEqual(plan[0].sourceRoadIds.sort(), ['downtown-cross', 'downtown-main']);
});

test('signal phases coordinate opposing streets, add all-red clearance, and stop traffic before red lights', () => {
  const roads = [
    { id: 'main', from: 'neon-mile', roadClass: 'boulevard', laneCount: 4, points: [[-30, 0], [30, 0]] },
    { id: 'cross', from: 'neon-mile', roadClass: 'street', laneCount: 2, points: [[0, -30], [0, 30]] },
  ];
  const control = createTrafficSignalPlan(roads)[0];
  const graph = createLocalTrafficGraph(roads);
  const eastbound = createLocalTrafficState(graph.segments.find(segment => segment.roadId === 'main'), .8, 0);
  const northbound = createLocalTrafficState(graph.segments.find(segment => segment.roadId === 'cross' && segment.a.z < segment.b.z), .8, 1);
  eastbound.from = graph.nodes.get('-30,0');
  eastbound.to = graph.nodes.get('0,0');
  northbound.from = graph.nodes.get('0,-30');
  northbound.to = graph.nodes.get('0,0');
  northbound.distance = northbound.segment.length - 12;
  assert.equal(trafficSignalPhase(control, { x: 1, z: 0 }, 0), 'green');
  assert.equal(trafficSignalPhase(control, { x: 0, z: 1 }, 0), 'red');
  assert.equal(shouldStopForTrafficSignal(control, eastbound, 0), false);
  assert.equal(trafficSignalPhase(control, { x: 1, z: 0 }, 7), 'yellow');
  assert.equal(trafficSignalPhase(control, { x: 1, z: 0 }, 9), 'red');
  assert.equal(shouldStopForTrafficSignal(control, eastbound, 9), true);
  assert.equal(shouldStopForTrafficSignal(control, northbound, 0), true);
  assert.equal(trafficSignalPhase(control, { x: 0, z: 1 }, 10), 'green');
  assert.equal(shouldStopForTrafficSignal(control, northbound, 10), false);
});

test('skewed multi-arm junctions never release conflicting approaches together', () => {
  const arms = [0, 47, 133, 206, 286].map((degrees, index) => {
    const angle = degrees * Math.PI / 180;
    return {
      id: `range-arm-${index}`,
      from: 'northern-range',
      roadClass: index === 0 ? 'main-street' : 'local',
      points: [[Math.cos(angle) * 40, Math.sin(angle) * 40], [0, 0]],
    };
  });
  const control = createTrafficSignalPlan(arms)[0];
  assert.ok(control, 'a five-arm at-grade knot receives a safety controller outside the urban signal areas');
  assert.equal(control.approaches.length, 5);
  assert.ok(control.phaseCount >= 3, 'skewed arms use separate phases unless they directly oppose one another');

  for (let time = 0; time < control.phaseCount * 4; time += .25) {
    const green = control.approaches.filter(approach =>
      trafficSignalPhase(control, approach.outward, time) === 'green');
    for (let i = 0; i < green.length; i += 1) for (let j = i + 1; j < green.length; j += 1) {
      const dot = green[i].outward.x * green[j].outward.x + green[i].outward.z * green[j].outward.z;
      assert.ok(dot <= -Math.cos(15 * Math.PI / 180) || dot >= Math.cos(5 * Math.PI / 180),
        `green approaches must be opposing or the same physical arm, got dot ${dot.toFixed(3)} at ${time}s`);
    }
  }
});

test('urban three-arm collector junctions receive signals without signaling rural or local T junctions', () => {
  const roads = [
    { id: 'urban-collector-east', from: 'downtown', roadClass: 'collector', points: [[-30, 0], [0, 0]] },
    { id: 'urban-collector-west', from: 'downtown', roadClass: 'collector', points: [[0, 0], [30, 0]] },
    { id: 'urban-collector-south', from: 'downtown', roadClass: 'collector', points: [[0, 0], [0, 30]] },
    { id: 'rural-collector-east', from: 'pinewood', roadClass: 'collector', points: [[70, 0], [100, 0]] },
    { id: 'rural-collector-west', from: 'pinewood', roadClass: 'collector', points: [[100, 0], [130, 0]] },
    { id: 'rural-collector-south', from: 'pinewood', roadClass: 'collector', points: [[100, 0], [100, 30]] },
    { id: 'urban-local-east', from: 'downtown', roadClass: 'street', points: [[170, 0], [200, 0]] },
    { id: 'urban-local-west', from: 'downtown', roadClass: 'street', points: [[200, 0], [230, 0]] },
    { id: 'urban-local-south', from: 'downtown', roadClass: 'street', points: [[200, 0], [200, 30]] },
  ];
  const plan = createTrafficSignalPlan(roads);
  assert.deepEqual(plan.map(control => control.key), ['0,0']);
  assert.equal(plan[0].approaches.length, 3);
});

test('the shared Neon Mile main-street junction receives a two-axis signal plan', () => {
  const urbanRoads = ROAD_EDGES.filter(road => ['downtown', 'neon-mile', 'port-azure'].includes(road.from));
  const plan = createTrafficSignalPlan(urbanRoads);
  const control = plan.find(item => item.key === trafficNodeKey({ x: 2000, z: 2000 }));
  assert.ok(control, 'the Downtown to Neon Mile junction should use the shared traffic control graph');
  assert.equal(control.approaches.length, 3);
  assert.deepEqual(control.approaches.map(approach => approach.axis).sort(), [0, 0, 1]);
  assert.ok(control.sourceRoadIds.includes('downtown-neon-mile'));
  assert.ok(control.sourceRoadIds.includes('local-neon-mile-arts-district-avenue'));
});

test('Downtown avoids five-way knots and signalizes four-approach junctions', () => {
  const roads = ROAD_EDGES.filter(road => road.from === 'downtown');
  const { nodes } = createLocalTrafficGraph(roads);
  const uncontrolledKnots = [...nodes.values()].filter(node => node.edges.length > 4);
  assert.deepEqual(uncontrolledKnots, [], 'Downtown streets should not form five-way or larger same-grade knots');

  const plan = createTrafficSignalPlan(roads, { regionIds: ['downtown'] });
  const mainT = plan.find(control => control.key === trafficNodeKey({ x: 1270, z: 850 }));
  const civicCrossing = plan.find(control => control.key === trafficNodeKey({ x: 950, z: 830 }));
  const museumCrossing = plan.find(control => control.key === trafficNodeKey({ x: 1320, z: 680 }));
  assert.ok(mainT, 'the boulevard and crescent junction should have an approach signal');
  assert.equal(mainT.approaches.length, 4, 'the former seven-approach knot should now be a signalized four-approach junction');
  assert.ok(civicCrossing, 'the four-approach civic junction should be signalized');
  assert.equal(civicCrossing.approaches.length, 4);
  assert.ok(museumCrossing, 'the all-collector four-approach museum junction should also be signalized');
  assert.equal(museumCrossing.approaches.length, 4);
});

test('every non-bridge, non-roundabout five-plus approach node has a signal safety fallback', () => {
  const { nodes } = createLocalTrafficGraph(ROAD_EDGES);
  const plan = createTrafficSignalPlan(ROAD_EDGES, {
    regionIds: ['downtown', 'neon-mile', 'port-azure', 'westbrook'],
  });
  const controls = new Set(plan.map(control => control.key));
  const uncontrolled = [...nodes.values()].filter(node => node.edges.length >= 5
    && !node.edges.some(edge => edge.bridge)
    && !node.edges.some(edge => (edge.sourceRoadId ?? '').toLowerCase().includes('roundabout'))
    && !controls.has(trafficNodeKey(node)));
  assert.deepEqual(uncontrolled, [], 'all oversized same-grade knots need a controlled fallback');

  for (const control of plan) for (let time = 0; time < Math.max(20, control.phaseCount * 4); time += .5) {
    const green = control.approaches.filter(approach =>
      trafficSignalPhase(control, approach.outward, time) === 'green');
    for (let i = 0; i < green.length; i += 1) for (let j = i + 1; j < green.length; j += 1) {
      const dot = green[i].outward.x * green[j].outward.x + green[i].outward.z * green[j].outward.z;
      assert.ok(dot <= -Math.cos(15 * Math.PI / 180) || dot >= Math.cos(5 * Math.PI / 180),
        `${control.key} releases conflicting approaches in the same phase at ${time}s`);
    }
  }
});
