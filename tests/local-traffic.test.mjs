import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTrafficGraph, createLocalTrafficState, createRegionalTrafficAssignments, advanceLocalTraffic, sampleLocalTraffic, sampleLocalTrafficPose, hasLocalTrafficLead, selectRoadsBySourceIds, shouldYieldAtJunction } from '../src/world/local-traffic.mjs';
import { createRoundaboutYieldPlan, createRuralStopPlan, createTrafficSignalPlan, shouldStopForTrafficSignal, trafficNodeKey, trafficSignalPhase } from '../src/world/intersection-controls.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { bridgeDeckOffsetAtStation } from '../src/world/road-surface.mjs';
import { DOWNTOWN_CIVIC_ROUNDABOUT_ID } from '../src/world/downtown-civic-plaza.mjs';

function exhaustiveTrafficSegments(roads) {
  const lines = [];
  for (const road of roads) for (let index = 1; index < road.points.length; index += 1) {
    const a = road.points[index - 1], b = road.points[index];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) lines.push({ road, a, b, cuts: [0, 1] });
  }
  for (let first = 0; first < lines.length; first += 1) for (let second = first + 1; second < lines.length; second += 1) {
    const a = lines[first], b = lines[second];
    if (a.road === b.road || Boolean(a.road.bridge) !== Boolean(b.road.bridge)) continue;
    const ax = a.b[0] - a.a[0], az = a.b[1] - a.a[1], bx = b.b[0] - b.a[0], bz = b.b[1] - b.a[1];
    const cross = ax * bz - az * bx;
    if (Math.abs(cross) < 1e-8) continue;
    const dx = b.a[0] - a.a[0], dz = b.a[1] - a.a[1];
    const t = (dx * bz - dz * bx) / cross, u = (dx * az - dz * ax) / cross;
    if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
      a.cuts.push(Math.max(0, Math.min(1, t)));
      b.cuts.push(Math.max(0, Math.min(1, u)));
    }
  }
  const round = value => Math.round(value * 1e6) / 1e6;
  return lines.flatMap(line => {
    const cuts = line.cuts.sort((a, b) => a - b).filter((cut, index, all) => !index || cut - all[index - 1] > 1e-8);
    const point = t => [round(line.a[0] + (line.b[0] - line.a[0]) * t), round(line.a[1] + (line.b[1] - line.a[1]) * t)];
    return cuts.slice(1).map((cut, index) => {
      const a = point(cuts[index]), b = point(cut);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) return null;
      return [line.road.id, line.road.sourceRoadId ?? line.road.id, ...a, ...b, Boolean(line.road.bridge)];
    }).filter(Boolean);
  });
}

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

test('same-lane traffic follows a stopped lead vehicle and releases when it moves clear', () => {
  const segment = { id: 'eastbound' };
  const follower = { route: { segment }, g: { position: { x: 0, z: 0 } } };
  const leader = { route: { segment }, g: { position: { x: 8, z: 0 } }, stopped: true };

  assert.equal(hasLocalTrafficLead(follower, [follower, leader], 1, 0), true,
    'the follower brakes while a stopped leader is inside the 9 m headway');
  leader.g.position.x = 9;
  assert.equal(hasLocalTrafficLead(follower, [follower, leader], 1, 0), false,
    'the follower releases once the leader clears the strict 9 m headway');
});

test('traffic headway ignores vehicles in adjacent or opposing lanes and on other segments', () => {
  const segment = { id: 'eastbound' };
  const follower = { route: { segment }, g: { position: { x: 0, z: 0 } } };
  const adjacentLane = { route: { segment }, g: { position: { x: 5, z: 3.2 } } };
  const opposingLane = { route: { segment }, g: { position: { x: 5, z: -3.2 } } };
  const otherSegment = { route: { segment: { id: 'cross-street' } }, g: { position: { x: 5, z: 0 } } };

  assert.equal(hasLocalTrafficLead(follower, [adjacentLane], 1, 0), false);
  assert.equal(hasLocalTrafficLead(follower, [opposingLane], 1, 0), false);
  assert.equal(hasLocalTrafficLead(follower, [otherSegment], 1, 0), false);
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

test('spatially indexed road crossings match the exhaustive graph including long lines and grid boundaries', () => {
  let seed = 0x52a9;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x1_0000_0000; };
  const roads = [
    { id: 'vertical-grid-edge', points: [[256, -600], [256, 600]] },
    { id: 'near-grid-edge', points: [[255.9995, -300], [256.0005, 300]] },
    { id: 'long-east-west', points: [[-12000, 880], [12000, 880]] },
    { id: 'long-north-south', points: [[740, -12000], [740, 12000]] },
    { id: 'separated-overpass', bridge: true, points: [[740, -12000], [740, 12000]] },
  ];
  for (let index = 0; index < 180; index += 1) {
    const x = Math.round((random() - .5) * 6000), z = Math.round((random() - .5) * 6000);
    roads.push({ id: `sample-${index}`, points: [[x, z], [x + Math.round((random() - .5) * 900), z + Math.round((random() - .5) * 900)]] });
  }

  const expected = exhaustiveTrafficSegments(roads);
  const actual = createLocalTrafficGraph(roads).segments.map(segment => [
    segment.roadId, segment.sourceRoadId, segment.a.x, segment.a.z, segment.b.x, segment.b.z, segment.bridge,
  ]);
  assert.deepEqual(actual, expected);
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

test('urban major-road junctions and level bridge landings receive signals while roundabouts and rural junctions stay uncontrolled', () => {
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
  assert.equal(plan.length, 2);
  const mainSignal = plan.find(control => control.key === trafficNodeKey({ x: 0, z: 0 }));
  const landingSignal = plan.find(control => control.key === trafficNodeKey({ x: 220, z: 0 }));
  assert.ok(mainSignal);
  assert.equal(mainSignal.approaches.length, 4);
  assert.ok(landingSignal, 'a bridge endpoint at terrain height may join a signalized urban junction');
  assert.equal(landingSignal.approaches.length, 5);
  assert.ok(!plan.some(control => control.key === trafficNodeKey({ x: 120, z: 0 })),
    'a bridge interior crossing remains disconnected and unsignalized');
  assert.throws(() => createTrafficSignalPlan(null), TypeError);
});

test('Neon Mile causeway landing is a connected four-approach signalized junction', () => {
  const { nodes, segments } = createLocalTrafficGraph(ROAD_EDGES);
  const landing = nodes.get('2900,2700');
  assert.ok(landing);
  assert.equal(landing.edges.length, 4, 'the causeway landing has no more than four at-grade approaches');
  const causeway = ROAD_EDGES.find(road => road.id === 'ocean-drive-starfish-causeway');
  const causewayLength = causeway.points.slice(1).reduce((sum, point, index) =>
    sum + Math.hypot(point[0] - causeway.points[index][0], point[1] - causeway.points[index][1]), 0);
  assert.deepEqual(causeway.points[0], [landing.x, landing.z]);
  assert.equal(bridgeDeckOffsetAtStation(0, causewayLength), 0,
    'the signalized causeway approach starts on the shared surface elevation');
  assert.deepEqual([...new Set(landing.edges.map(edge => edge.sourceRoadId))].sort(), [
    'local-neon-mile-oceanfront-avenue',
    'neon-mile-ocean-drive',
    'ocean-drive-port-coast-road',
    'ocean-drive-starfish-causeway',
  ].sort());

  const marinaJoin = nodes.get('2859.504373,2655.131195');
  assert.ok(marinaJoin, 'East Marina Drive retains a route connection to Oceanfront Avenue');
  assert.equal(marinaJoin.edges.length, 3);
  assert.ok(marinaJoin.edges.some(edge => edge.sourceRoadId === 'local-neon-mile-east-marina-drive'));
  assert.ok(marinaJoin.edges.some(edge => edge.sourceRoadId === 'local-neon-mile-oceanfront-avenue'));
  assert.ok(segments.some(edge => edge.sourceRoadId === 'local-neon-mile-east-marina-drive'),
    'the collector remains in the routable road graph');
  const pending = [nodes.get('2810,2170')], visited = new Set();
  while (pending.length) {
    const node = pending.shift();
    if (!node || visited.has(node)) continue;
    visited.add(node);
    for (const edge of node.edges) pending.push(edge.a === node ? edge.b : edge.a);
  }
  assert.ok(visited.has(landing), 'East Marina Drive remains routable to the Ocean Drive causeway hub');

  const urbanRegions = ['downtown', 'neon-mile', 'port-azure', 'westbrook'];
  const plan = createTrafficSignalPlan(ROAD_EDGES, { regionIds: urbanRegions });
  const signal = plan.find(control => control.key === trafficNodeKey(landing));
  assert.ok(signal, 'the zero-offset causeway landing receives an urban signal plan');
  assert.equal(signal.approaches.length, 4);
  assert.ok(signal.sourceRoadIds.includes('ocean-drive-starfish-causeway'));
  assert.ok(signal.sourceRoadIds.includes('local-neon-mile-oceanfront-avenue'));
  for (let time = 0; time < Math.max(20, signal.phaseCount * 4); time += .5) {
    const green = signal.approaches.filter(approach => trafficSignalPhase(signal, approach.outward, time) === 'green');
    for (let first = 0; first < green.length; first += 1) for (let second = first + 1; second < green.length; second += 1) {
      const dot = green[first].outward.x * green[second].outward.x
        + green[first].outward.z * green[second].outward.z;
      assert.ok(dot <= -Math.cos(15 * Math.PI / 180) || dot >= Math.cos(5 * Math.PI / 180),
        `the causeway signal releases no conflicting green approaches at ${time}s`);
    }
  }
});

test('Starfish Key causeway lands on the shore road away from the four-spoke hub', () => {
  const { nodes } = createLocalTrafficGraph(ROAD_EDGES);
  const causeway = ROAD_EDGES.find(road => road.id === 'ocean-drive-starfish-causeway');
  const shoreDrive = ROAD_EDGES.find(road => road.id === 'local-starfish-key-island-shore-drive');
  assert.ok(causeway && shoreDrive);
  const hub = nodes.get('4000,3800');
  assert.equal(hub?.edges.length, 4, 'the resort spokes no longer share a five-way node with the bridge');

  const [x, z] = causeway.points.at(-1);
  assert.deepEqual(causeway.points.at(-1), shoreDrive.points[31], 'the causeway joins the island shore drive beyond the channel');
  const landing = nodes.get(trafficNodeKey({ x, z }));
  assert.equal(landing?.edges.length, 3, 'the bridge joins the two-way shore loop as a T');
  const length = causeway.points.slice(1).reduce((sum, point, index) =>
    sum + Math.hypot(point[0] - causeway.points[index][0], point[1] - causeway.points[index][1]), 0);
  assert.equal(bridgeDeckOffsetAtStation(length, length), 0, 'the bridge lands at the shore-road surface');

  const stops = createRuralStopPlan(ROAD_EDGES, { regionIds: ['starfish-key'] });
  assert.ok(stops.some(control => control.key === trafficNodeKey(landing)),
    'the rural bridge landing receives a stop control');
});

test('Palm Heights driveway turnaround bulbs do not receive ordinary stop controls', () => {
  const turnarounds = ROAD_EDGES.filter(road => road.turnaround);
  assert.equal(turnarounds.length, 4);
  const controls = createRuralStopPlan(ROAD_EDGES, { regionIds: ['palm-heights'] });
  const controlKeys = new Set(controls.map(control => control.key));
  for (const road of turnarounds) {
    const [x, z] = road.points[0];
    assert.ok(!controlKeys.has(trafficNodeKey({ x, z })), `${road.id} is a driveway bulb, not an ordinary crossing`);
  }
});

test('the shared road graph has no ordinary at-grade junction above four approaches', () => {
  const { nodes } = createLocalTrafficGraph(ROAD_EDGES);
  const oversized = [...nodes.values()].filter(node => node.edges.length > 4)
    .map(node => `${node.x},${node.z} (${node.edges.length})`);
  assert.deepEqual(oversized, []);
});

test('Palm Heights keeps Vista Ridge connected through a cul-de-sac bulb and clears the arterial hub', () => {
  const vistaId = 'local-palm-heights-vista-ridge-drive';
  const bulbId = 'local-palm-heights-vista-ridge-turnaround';
  const vista = ROAD_EDGES.find(road => road.id === vistaId);
  const bulb = ROAD_EDGES.find(road => road.id === bulbId);
  assert.ok(vista && bulb);
  assert.deepEqual(vista.points[0], [1200, 40]);
  assert.deepEqual(vista.points.at(-1), [1360, -340]);
  assert.ok(!vista.points.some(([x, z]) => x === 1300 && z === 200),
    'Vista Ridge no longer passes through the arterial junction');
  assert.equal(bulb.points.length, 21);
  assert.deepEqual(bulb.points[0], bulb.points.at(-1));
  assert.deepEqual(bulb.points[10], [1200, 40], 'the turnaround circle includes the Vista Ridge endpoint');
  for (const [x, z] of bulb.points) {
    assert.ok(Math.abs(Math.hypot(x - 1215, z - 40) - 15) < 1e-6,
      'the turnaround is a compact circular bulb centered on its landscaped island');
  }

  const { nodes } = createLocalTrafficGraph(ROAD_EDGES);
  const hub = nodes.get('1300,200');
  assert.ok(hub);
  assert.equal(hub.edges.length, 4);
  assert.deepEqual([...new Set(hub.edges.map(edge => edge.roadClass))].sort(), ['arterial', 'local']);
  assert.equal(hub.edges.filter(edge => edge.roadClass === 'arterial').length, 2);
  assert.equal(hub.edges.filter(edge => edge.roadClass === 'local').length, 2);

  const turnaroundNode = nodes.get('1200,40');
  assert.equal(turnaroundNode?.edges.length, 3,
    'the Vista Ridge spur meets both directions of the turnaround loop at its endpoint');
  assert.equal(new Set(turnaroundNode.edges.map(edge => edge.sourceRoadId)).size, 2);
  const nearbyVistaJunctions = [...nodes.values()].filter(node =>
    Math.hypot(node.x - 1300, node.z - 200) < 500
      && node.edges.length > 2
      && node.edges.some(edge => edge.sourceRoadId === vistaId));
  assert.deepEqual(nearbyVistaJunctions.map(node => `${node.x},${node.z}`), ['1200,40'],
    'the rerouted spur adds no unintended at-grade crossing near the hub');

  const visited = new Set(), pending = [turnaroundNode];
  while (pending.length) {
    const node = pending.pop();
    if (!node || visited.has(node)) continue;
    visited.add(node);
    for (const edge of node.edges) pending.push(edge.a === node ? edge.b : edge.a);
  }
  assert.ok(visited.has(hub), 'the road graph remains connected from the turnaround to the arterial hub');
  const componentCount = [...nodes.values()].filter(node => !visited.has(node)).length === 0 ? 1 : 2;
  assert.equal(componentCount, 1, 'the Palm Heights reauthoring preserves the connected regional graph');

  const stopControl = createRuralStopPlan(ROAD_EDGES, { regionIds: ['palm-heights'] })
    .find(control => control.key === '1300,200');
  assert.ok(stopControl);
  assert.equal(stopControl.approaches.length, 2);
  assert.ok(stopControl.approaches.every(approach => approach.roadClass === 'local'),
    'minor local approaches retain their stop-control classification');
  const signal = createTrafficSignalPlan(ROAD_EDGES, { regionIds: ['palm-heights'] })
    .find(control => control.key === '1300,200');
  assert.ok(signal);
  assert.equal(signal.approaches.length, 4,
    'the four-arm arterial junction remains eligible for conflict-safe urban signal planning');
});

test('Palm Heights West Hillside knot uses grade-safe tangent bulbs and stays connected', () => {
  const specs = [
    ['local-palm-heights-ridge-access-west', 'local-palm-heights-ridge-access-west-turnaround',
      [596.2962962962964, -302.2222222222223], [571.7592592592592, -281.87499999999994], 'start'],
    ['local-palm-heights-north-hillside-drive', 'local-palm-heights-north-hillside-turnaround',
      [515.5102040816327, -560.5830903790087], [489.5918367346939, -565.539358600583], 'end'],
    ['local-palm-heights-west-hillside-loop', 'local-palm-heights-west-hillside-turnaround',
      [727.4052478134112, -317.2594752186589], [714.0233236151604, -302.74052478134104], 'end'],
  ];
  const graph = createLocalTrafficGraph(ROAD_EDGES);
  const hub = graph.nodes.get('650,-360');
  assert.ok(hub);
  assert.equal(hub.edges.length, 4);
  assert.deepEqual([...new Set(hub.edges.map(edge => edge.sourceRoadId))].sort(), [
    'local-palm-heights-vista-ridge-drive', 'local-palm-heights-west-canyon-crescent',
  ].sort());
  const stop = createRuralStopPlan(ROAD_EDGES, { regionIds: ['palm-heights'] })
    .find(control => control.key === '650,-360');
  assert.equal(stop?.approaches.length, 4);

  for (const [roadId, turnaroundId, endpoint, tangentToward, side] of specs) {
    const route = ROAD_EDGES.find(road => road.id === roadId);
    const turnaround = ROAD_EDGES.find(road => road.id === turnaroundId);
    assert.ok(route && turnaround);
    assert.deepEqual(side === 'start' ? route.points[0] : route.points.at(-1), endpoint);
    assert.equal(turnaround.points.length, 21);
    assert.deepEqual(turnaround.points[0], endpoint);
    assert.deepEqual(turnaround.points.at(-1), endpoint);
    const center = [
      turnaround.points.slice(0, -1).reduce((sum, point) => sum + point[0], 0) / 20,
      turnaround.points.slice(0, -1).reduce((sum, point) => sum + point[1], 0) / 20,
    ];
    for (const [x, z] of turnaround.points) {
      assert.ok(Math.abs(Math.hypot(x - center[0], z - center[1]) - 15) < 1e-6,
        `${turnaroundId} is a compact 15 m radius turnaround`);
    }
    const roadTangent = side === 'start'
      ? [tangentToward[0] - endpoint[0], tangentToward[1] - endpoint[1]]
      : [endpoint[0] - tangentToward[0], endpoint[1] - tangentToward[1]];
    const circleTangent = [turnaround.points[1][0] - endpoint[0], turnaround.points[1][1] - endpoint[1]];
    const tangentDot = roadTangent[0] * circleTangent[0] + roadTangent[1] * circleTangent[1];
    assert.ok(Math.abs(tangentDot) / (Math.hypot(...roadTangent) * Math.hypot(...circleTangent)) > .98,
      `${turnaroundId} meets its approach tangentially`);

    const nodeKey = `${Math.round(endpoint[0] * 1e6) / 1e6},${Math.round(endpoint[1] * 1e6) / 1e6}`;
    const node = graph.nodes.get(nodeKey);
    assert.equal(node?.edges.length, 3, `${turnaroundId} forms a three-edge bulb tie-in`);
    assert.ok(node.edges.some(edge => edge.sourceRoadId === roadId));
    assert.ok(node.edges.some(edge => edge.sourceRoadId === turnaroundId));
    const bulbJunctions = [...graph.nodes.values()].filter(candidate => candidate.edges.length > 2
      && candidate.edges.some(edge => edge.sourceRoadId === turnaroundId));
    assert.deepEqual(bulbJunctions.map(candidate => `${candidate.x},${candidate.z}`),
      [nodeKey], `${turnaroundId} creates no crossing away from its tie-in`);
  }

  const visited = new Set(), pending = [hub];
  while (pending.length) {
    const node = pending.pop();
    if (!node || visited.has(node)) continue;
    visited.add(node);
    for (const edge of node.edges) pending.push(edge.a === node ? edge.b : edge.a);
  }
  assert.equal(visited.size, graph.nodes.size, 'all authored roads remain in one connected component');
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

test('urban multi-arm junctions use conflict-safe signal phases while rural knots use stop control', () => {
  const arms = [0, 47, 133, 206, 286].map((degrees, index) => {
    const angle = degrees * Math.PI / 180;
    return {
      id: `range-arm-${index}`,
      from: 'northern-range',
      roadClass: index === 0 ? 'main-street' : 'local',
      points: [[Math.cos(angle) * 40, Math.sin(angle) * 40], [0, 0]],
    };
  });
  const urbanControl = createTrafficSignalPlan(arms.map(road => ({ ...road, from: 'neon-mile' })), {
    regionIds: ['neon-mile'],
  })[0];
  assert.ok(urbanControl, 'a five-arm at-grade urban knot receives a safety controller');
  assert.equal(urbanControl.approaches.length, 5);
  assert.ok(urbanControl.phaseCount >= 3, 'skewed arms use separate phases unless they directly oppose one another');

  for (let time = 0; time < urbanControl.phaseCount * 4; time += .25) {
    const green = urbanControl.approaches.filter(approach =>
      trafficSignalPhase(urbanControl, approach.outward, time) === 'green');
    for (let i = 0; i < green.length; i += 1) for (let j = i + 1; j < green.length; j += 1) {
      const dot = green[i].outward.x * green[j].outward.x + green[i].outward.z * green[j].outward.z;
      assert.ok(dot <= -Math.cos(15 * Math.PI / 180) || dot >= Math.cos(5 * Math.PI / 180),
        `green approaches must be opposing or the same physical arm, got dot ${dot.toFixed(3)} at ${time}s`);
    }
  }

  const ruralArms = arms.map(road => ({ ...road, roadClass: 'local' }));
  const ruralControl = createRuralStopPlan(ruralArms, { regionIds: ['northern-range'] })[0];
  assert.equal(createTrafficSignalPlan(ruralArms).length, 0, 'rural junctions do not receive city traffic signals');
  assert.ok(ruralControl, 'the rural five-arm knot remains controlled');
  assert.equal(ruralControl.approaches.length, 5, 'equal-priority rural approaches all receive stop control');
});

test('urban collector and neighborhood T junctions receive signals while rural T junctions stay uncontrolled', () => {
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
  assert.deepEqual(plan.map(control => control.key), ['0,0', '200,0']);
  assert.deepEqual(plan.map(control => control.approaches.length), [3, 3]);
  assert.ok(plan[1].approaches.every(approach => approach.roadClass === 'street'),
    'the busy urban neighborhood T receives a control even without an arterial approach');
});

test('signal warrants skip a private/local T while retaining multi-road safety controls', () => {
  const roads = [
    { id: 'arterial-west', sourceRoadId: 'arterial', from: 'downtown', roadClass: 'arterial', points: [[-40, 0], [0, 0]] },
    { id: 'arterial-east', sourceRoadId: 'arterial', from: 'downtown', roadClass: 'arterial', points: [[0, 0], [40, 0]] },
    { id: 'private-drive', from: 'downtown', roadClass: 'local', points: [[0, 0], [0, 28]] },
    { id: 'local-west', from: 'downtown', roadClass: 'local', points: [[60, 0], [100, 0]] },
    { id: 'local-east', from: 'downtown', roadClass: 'local', points: [[100, 0], [140, 0]] },
    { id: 'local-south', from: 'downtown', roadClass: 'local', points: [[100, 0], [100, 40]] },
    { id: 'local-north', from: 'downtown', roadClass: 'local', points: [[100, 0], [100, -40]] },
    { id: 'boulevard-west', from: 'downtown', roadClass: 'boulevard', points: [[160, 0], [200, 0]] },
    { id: 'boulevard-east', from: 'downtown', roadClass: 'boulevard', points: [[200, 0], [240, 0]] },
    { id: 'main-crossing', from: 'downtown', roadClass: 'main-street', points: [[200, -40], [200, 40]] },
  ];

  const plan = createTrafficSignalPlan(roads, { regionIds: ['downtown'] });
  assert.deepEqual(plan.map(control => control.key), ['100,0', '200,0'],
    'the private driveway is skipped, while four-way knots and two busy streets retain safety controls');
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

test('Downtown civic roundabout has controlled entries and one-way circulation', () => {
  const ring = ROAD_EDGES.find(road => road.id === DOWNTOWN_CIVIC_ROUNDABOUT_ID);
  assert.ok(ring);
  assert.equal(ring.roundaboutId, DOWNTOWN_CIVIC_ROUNDABOUT_ID);
  assert.equal(ring.roundaboutDirection, 1);

  const { nodes, segments } = createLocalTrafficGraph(ROAD_EDGES);
  const ringSegments = segments.filter(segment => segment.roundaboutId === DOWNTOWN_CIVIC_ROUNDABOUT_ID);
  const entryNodes = [...nodes.values()].filter(node => node.edges.some(edge =>
    edge.roundaboutId === DOWNTOWN_CIVIC_ROUNDABOUT_ID)
    && node.edges.some(edge => edge.roundaboutId !== DOWNTOWN_CIVIC_ROUNDABOUT_ID));
  const controls = createRoundaboutYieldPlan(ROAD_EDGES).filter(control =>
    entryNodes.some(node => trafficNodeKey(node) === control.key));
  assert.equal(controls.length, entryNodes.length, 'every approach into the ring receives a yield control');
  assert.ok(entryNodes.length > 0);

  for (const segment of ringSegments) {
    const route = createLocalTrafficState(segment, 0.999, 17);
    advanceLocalTraffic(route, segment.length * 0.002);
    assert.equal(route.from, segment.b, 'positive circulation proceeds from each segment start to its end');
    if (route.segment.roundaboutId === DOWNTOWN_CIVIC_ROUNDABOUT_ID) {
      assert.equal(route.segment.a, route.from,
        'traffic that stays on the ring follows its authored direction and never reverses');
    }
  }
  for (const node of entryNodes) for (const approach of node.edges.filter(edge =>
    edge.roundaboutId !== DOWNTOWN_CIVIC_ROUNDABOUT_ID && edge.b === node)) {
    const route = createLocalTrafficState(approach, 0.999, 23);
    advanceLocalTraffic(route, approach.length * 0.002);
    assert.equal(route.segment.roundaboutId, DOWNTOWN_CIVIC_ROUNDABOUT_ID,
      'approaches enter the roundabout instead of driving against its flow');
    assert.equal(route.segment.a, node);
  }
});

test('every non-bridge, non-roundabout five-plus approach urban node has a signal safety fallback', () => {
  const urbanRegions = ['downtown', 'neon-mile', 'port-azure', 'westbrook'];
  const urbanRoads = ROAD_EDGES.filter(road => urbanRegions.includes(road.from));
  const { nodes } = createLocalTrafficGraph(urbanRoads);
  const plan = createTrafficSignalPlan(urbanRoads, { regionIds: urbanRegions });
  const signals = new Set(plan.map(control => control.key));
  const uncontrolled = [...nodes.values()].filter(node => node.edges.length >= 5
    && !node.edges.some(edge => edge.bridge)
    && !node.edges.some(edge => edge.roadClass === 'ramp')
    && !node.edges.some(edge => (edge.sourceRoadId ?? '').toLowerCase().includes('roundabout'))
    && !signals.has(trafficNodeKey(node)));
  assert.deepEqual(uncontrolled, [], 'all oversized urban same-grade knots need a controlled fallback');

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
