import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceLocalTraffic,
  createLocalTrafficGraph,
  createLocalTrafficState,
} from '../src/world/local-traffic.mjs';
import {
  createRoundaboutYieldPlan,
  createRuralStopPlan,
  shouldYieldForRoundabout,
} from '../src/world/intersection-controls.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import {
  createSanAmaroRoundaboutMarkings,
  SAN_AMARO_ROUNDABOUT_CENTER,
  SAN_AMARO_ROUNDABOUT_GATES,
  SAN_AMARO_ROUNDABOUT_ID,
  SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS,
  SAN_AMARO_ROUNDABOUT_ISLAND_POINTS,
  SAN_AMARO_ISLAND_LANDSCAPING,
  createSanAmaroIslandLandscaping,
  SAN_AMARO_ROUNDABOUT_POINTS,
  SAN_AMARO_ROUNDABOUT_RADIUS,
  sanAmaroRoundaboutPoint,
} from '../src/world/san-amaro-roundabout.mjs';

const airfieldRoads = ROAD_EDGES.filter(road =>
  road.from === 'san-amaro-airfield' || road.to === 'san-amaro-airfield');
const graph = createLocalTrafficGraph(ROAD_EDGES);

test('San Amaro replaces the six-arm center knot with six spaced roundabout entries', () => {
  const roundabout = ROAD_EDGES.find(road => road.id === SAN_AMARO_ROUNDABOUT_ID);
  assert.ok(roundabout, 'the roundabout is part of the shared authored road graph');
  assert.deepEqual(roundabout.points, SAN_AMARO_ROUNDABOUT_POINTS);
  assert.deepEqual(roundabout.points[0], roundabout.points.at(-1));
  assert.equal(roundabout.roundaboutId, SAN_AMARO_ROUNDABOUT_ID);
  assert.equal(roundabout.roundaboutDirection, 1);
  assert.equal(SAN_AMARO_ROUNDABOUT_POINTS.length, 49);
  assert.equal(SAN_AMARO_ROUNDABOUT_ISLAND_POINTS.length, 48);
  for (const point of SAN_AMARO_ROUNDABOUT_ISLAND_POINTS) {
    assert.ok(Math.abs(Math.hypot(
      point[0] - SAN_AMARO_ROUNDABOUT_CENTER[0],
      point[1] - SAN_AMARO_ROUNDABOUT_CENTER[1],
    ) - SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS) < .001);
  }
  for (const point of SAN_AMARO_ROUNDABOUT_POINTS) {
    assert.ok(Math.abs(Math.hypot(
      point[0] - SAN_AMARO_ROUNDABOUT_CENTER[0],
      point[1] - SAN_AMARO_ROUNDABOUT_CENTER[1],
    ) - SAN_AMARO_ROUNDABOUT_RADIUS) < .001);
    assert.ok(SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS < SAN_AMARO_ROUNDABOUT_RADIUS - 8,
      'the center island remains separated from the inner lane edge');
  }
  assert.throws(() => sanAmaroRoundaboutPoint(-1), RangeError);
  assert.equal(graph.nodes.has('2400,-900'), false, 'the former six-arm center is no longer a junction');

  const expectedConnections = {
    airportLoop: 'local-san-amaro-airfield-airport-loop-connector',
    terminal: 'local-san-amaro-airfield-terminal-connector',
    palmHeights: 'airfield-palm-heights',
    pinewood: 'pinewood-airfield',
    westHangar: 'local-san-amaro-airfield-west-hangar-access',
    eastService: 'local-san-amaro-airfield-east-service-access',
  };
  for (const [name, point] of Object.entries(SAN_AMARO_ROUNDABOUT_GATES)) {
    const key = `${point[0]},${point[1]}`;
    const node = graph.nodes.get(key);
    assert.equal(node?.edges.length, 3, `${name} has two circulating edges and one approach`);
    assert.ok(node.edges.some(edge => edge.roundaboutId === SAN_AMARO_ROUNDABOUT_ID));
    assert.ok(node.edges.some(edge => edge.sourceRoadId === expectedConnections[name]),
      `${name} retains its existing regional or airport connection`);
  }

  const nearbyOversized = [...graph.nodes.values()].filter(node =>
    Math.hypot(node.x - SAN_AMARO_ROUNDABOUT_CENTER[0], node.z - SAN_AMARO_ROUNDABOUT_CENTER[1]) < 500
      && node.edges.length > 4);
  assert.deepEqual(nearbyOversized, [], 'no oversized same-grade junction remains around the airfield');
  for (const id of ['pinewood-airfield', 'airfield-palm-heights',
    'local-san-amaro-airfield-airport-access-loop', 'local-san-amaro-airfield-terminal-circulation']) {
    assert.ok(airfieldRoads.some(road => road.id === id), `${id} remains connected`);
  }
});

test('the audit reports pre-existing oversized junctions outside the San Amaro scope', () => {
  const oversized = [...graph.nodes.values()].filter(node => node.edges.length > 4)
    .map(node => ({
      key: `${node.x},${node.z}`,
      approaches: node.edges.length,
      roadIds: [...new Set(node.edges.map(edge => edge.sourceRoadId))],
    }));
  const outsideAirfield = oversized.filter(node => {
    const [x, z] = node.key.split(',').map(Number);
    return Math.hypot(x - SAN_AMARO_ROUNDABOUT_CENTER[0], z - SAN_AMARO_ROUNDABOUT_CENTER[1]) >= 500;
  });
  assert.equal(oversized.length, outsideAirfield.length,
    'San Amaro no longer contributes any five-plus approach node');
  console.info(`Existing >4-approach nodes outside San Amaro (${outsideAirfield.length}): ${outsideAirfield
    .map(node => `${node.key} [${node.approaches}: ${node.roadIds.join(', ')}]`).join('; ')}`);
});

test('each roundabout entry has rendered yield markings and an island plan', () => {
  const markings = createSanAmaroRoundaboutMarkings(ROAD_EDGES);
  assert.equal(markings.length, 6);
  for (const marking of markings) {
    assert.equal(marking.line.length, 2);
    assert.equal(marking.triangles.length, 3);
    for (const triangle of marking.triangles) {
      assert.equal(triangle.length, 3);
      assert.ok(Math.hypot(triangle[0][0] - marking.x, triangle[0][1] - marking.z)
        > Math.hypot(triangle[1][0] - marking.x, triangle[1][1] - marking.z),
      'yield triangles point toward the approaching driver');
    }
    const gate = Object.values(SAN_AMARO_ROUNDABOUT_GATES).find(point =>
      Math.hypot(point[0] - marking.x, point[1] - marking.z) < .001);
    assert.ok(gate, `${marking.roadId} marking is tied to a roundabout gate`);
  }
});

test('airport memorial and layered planting are deterministic and fit inside the collision island', () => {
  assert.deepEqual(SAN_AMARO_ISLAND_LANDSCAPING, createSanAmaroIslandLandscaping());
  assert.equal(SAN_AMARO_ISLAND_LANDSCAPING.filter(feature => feature.kind === 'memorial').length, 1);
  assert.equal(SAN_AMARO_ISLAND_LANDSCAPING.filter(feature => feature.kind === 'bed').length, 12);
  assert.equal(SAN_AMARO_ISLAND_LANDSCAPING.filter(feature => feature.kind === 'shrub').length, 24);
  assert.equal(SAN_AMARO_ISLAND_LANDSCAPING.filter(feature => feature.kind === 'flowers').length, 24);
  for (const feature of SAN_AMARO_ISLAND_LANDSCAPING) {
    assert.ok(Number.isFinite(feature.footprintRadius) && feature.footprintRadius > 0,
      `${feature.id} has an explicit conservative geometry bound`);
    assert.ok(Math.hypot(feature.x, feature.z) + feature.footprintRadius <= SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS,
      `${feature.id} stays fully inside the ${SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS} m collision island`);
    assert.ok(feature.height > 0, `${feature.id} has a positive authored height`);
  }
});

test('remaining airfield at-grade crossings receive stop control, while roundabout entries yield', () => {
  const regions = ['san-amaro-airfield', 'pinewood', 'palm-heights'];
  const roads = ROAD_EDGES.filter(road => regions.includes(road.from) || regions.includes(road.to));
  const { nodes } = createLocalTrafficGraph(roads);
  const stopControls = createRuralStopPlan(roads, { regionIds: regions });
  const stopKeys = new Set(stopControls.map(control => control.key));
  const roundaboutControls = createRoundaboutYieldPlan(roads);
  const roundaboutKeys = new Set(roundaboutControls.map(control => control.key));

  for (const node of nodes.values()) {
    if (Math.hypot(node.x - SAN_AMARO_ROUNDABOUT_CENTER[0], node.z - SAN_AMARO_ROUNDABOUT_CENTER[1]) >= 500
        || node.edges.length < 3) continue;
    const key = `${node.x},${node.z}`;
    if (node.edges.some(edge => edge.roundaboutId === SAN_AMARO_ROUNDABOUT_ID)) {
      assert.ok(roundaboutKeys.has(key), `${key} is a yield-controlled roundabout entry`);
    } else {
      assert.ok(stopKeys.has(key), `${key} receives rural stop control`);
    }
  }
  assert.equal(roundaboutKeys.size, 6);
});

test('traffic enters in the authored direction and yields to circulating vehicles', () => {
  const controls = createRoundaboutYieldPlan(ROAD_EDGES)
    .filter(item => item.roundaboutId === SAN_AMARO_ROUNDABOUT_ID);
  assert.equal(controls.length, 6);
  const control = controls.find(item => item.key === `${SAN_AMARO_ROUNDABOUT_GATES.pinewood[0]},${SAN_AMARO_ROUNDABOUT_GATES.pinewood[1]}`);
  assert.ok(control);
  assert.deepEqual(control.approachRoadIds, ['pinewood-airfield']);

  const approach = graph.segments.find(segment => segment.sourceRoadId === 'pinewood-airfield'
    && segment.b.x === control.x && segment.b.z === control.z);
  assert.ok(approach);
  const vehicle = createLocalTrafficState(approach, 1, 1);
  advanceLocalTraffic(vehicle, 0.01);
  assert.equal(vehicle.segment.roundaboutId, SAN_AMARO_ROUNDABOUT_ID);
  assert.equal(vehicle.from.x, control.x);
  assert.equal(vehicle.from.z, control.z);
  assert.ok(vehicle.segment.a === vehicle.from, 'the vehicle enters in the authored circulation direction');

  const incomingRing = graph.segments.find(segment => segment.roundaboutId === SAN_AMARO_ROUNDABOUT_ID
    && segment.b.x === control.x && segment.b.z === control.z);
  const circulating = createLocalTrafficState(incomingRing, .8, 2);
  const waiting = createLocalTrafficState(approach, .9, 1);
  assert.equal(shouldYieldForRoundabout(control, waiting, []), false,
    'an empty roundabout does not hold an approach indefinitely');
  assert.equal(shouldYieldForRoundabout(control, waiting, [circulating]), true,
    'an approach yields to a vehicle already approaching the same entry on the ring');
  circulating.distance = 1;
  assert.equal(shouldYieldForRoundabout(control, waiting, [circulating]), true,
    'an approach yields while a circulating vehicle clears the entry');
});
