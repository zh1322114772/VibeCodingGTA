import assert from 'node:assert/strict';
import test from 'node:test';
import { REGIONS, ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { createLocalTrafficGraph, selectRoadsBySourceIds } from '../src/world/local-traffic.mjs';
import { HIGHWAY_INTERCHANGE_PLANS } from '../src/world/highway-interchanges.mjs';
import { planRegionalRoute } from '../src/world/routing.mjs';
import { bridgeDeckOffsetAtPoint } from '../src/world/road-surface.mjs';

function interchangeEdges(plan) {
  return ROAD_EDGES.filter(edge => edge.interchangeId === plan.id || edge.id === plan.crossingRoadId);
}

function sharedNodes(graph, roadA, roadB) {
  return [...graph.nodes.values()].filter(node =>
    node.edges.some(edge => edge.roadId === roadA) && node.edges.some(edge => edge.roadId === roadB));
}

function pointAlong(from, toward, distance) {
  const length = Math.hypot(toward[0] - from[0], toward[1] - from[1]);
  const t = Math.min(0.8, distance / length);
  return { x: from[0] + (toward[0] - from[0]) * t, z: from[1] + (toward[1] - from[1]) * t };
}

function maximumTerrainGrade(edge) {
  let maximum = 0;
  for (let index = 1; index < edge.points.length; index += 1) {
    const [ax, az] = edge.points[index - 1];
    const [bx, bz] = edge.points[index];
    const length = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(length / 5));
    for (let step = 1; step <= steps; step += 1) {
      const before = (step - 1) / steps, after = step / steps;
      const x0 = ax + (bx - ax) * before, z0 = az + (bz - az) * before;
      const x1 = ax + (bx - ax) * after, z1 = az + (bz - az) * after;
      const run = Math.hypot(x1 - x0, z1 - z0);
      const rise = Math.abs(worldElevation(x1, z1) - worldElevation(x0, z0));
      maximum = Math.max(maximum, rise / run);
    }
  }
  return maximum;
}

test('four authored interchanges preserve grade separation and have exactly two clean ramp joins', () => {
  assert.equal(HIGHWAY_INTERCHANGE_PLANS.length, 4);
  for (const plan of HIGHWAY_INTERCHANGE_PLANS) {
    const roads = interchangeEdges(plan);
    const overpass = roads.find(edge => edge.interchangeRole === 'overpass');
    const crossingRoad = roads.find(edge => edge.id === plan.crossingRoadId);
    const ramps = roads.filter(edge => edge.interchangeRole === 'access-ramp');

    assert.ok(overpass?.bridge, `${plan.id} has an elevated highway span`);
    assert.equal(ramps.length, 2, `${plan.id} has two access ramps`);
    assert.ok(Math.abs(bridgeDeckOffsetAtPoint(overpass, plan.point[0], plan.point[1]) - 4.2) < 1e-6,
      `${plan.id} deck clears its surface street by 4.2 m`);

    const graph = createLocalTrafficGraph(roads);
    assert.equal(sharedNodes(graph, overpass.id, crossingRoad.id).length, 0,
      `${plan.id} does not connect the crossing street through the elevated span`);
    for (const ramp of ramps) {
      assert.equal(sharedNodes(graph, overpass.id, ramp.id).length, 1,
        `${ramp.id} joins the elevated highway exactly once`);
      assert.equal(sharedNodes(graph, crossingRoad.id, ramp.id).length, 1,
        `${ramp.id} joins the surface street exactly once`);
    }
  }
});

test('Pinewood uses a slower rural airfield route and keeps the collector connected to forest roads', () => {
  const ruralRoute = ROAD_EDGES.find(edge => edge.id === 'pinewood-airfield');
  const collector = ROAD_EDGES.find(edge => edge.id === 'pinewood-east-collector');
  const forestRoad = ROAD_EDGES.find(edge => edge.id === 'local-pinewood-forest-road-south');
  assert.equal(ruralRoute?.roadClass, 'rural');
  assert.equal(ruralRoute?.speedLimitKph, 35);
  assert.equal(collector?.roadClass, 'collector');
  assert.ok(forestRoad, 'the collector begins on the existing Pinewood forest road');
  assert.deepEqual(collector.points[0], forestRoad.points[2]);
  assert.deepEqual(ruralRoute.points[0], [2000, -2800]);
  assert.deepEqual(ruralRoute.points.at(-1), [2400, -900]);
  const route = planRegionalRoute(
    { x: 2000, z: -2800 },
    { center: [2200, -1450], regionId: 'san-amaro-airfield' },
  );
  assert.ok(route && route.edgeIds.includes(collector.id),
    'the shared collector still carries traffic between Pinewood and the airfield district');
});

test('both ramp approaches at every interchange are routable and stay below an 8 percent terrain grade', () => {
  for (const plan of HIGHWAY_INTERCHANGE_PLANS) {
    const roads = interchangeEdges(plan);
    const overpass = roads.find(edge => edge.interchangeRole === 'overpass');
    const crossingRoad = roads.find(edge => edge.id === plan.crossingRoadId);
    const ramps = roads.filter(edge => edge.interchangeRole === 'access-ramp');

    for (const ramp of ramps) {
      const bridgeEnd = ramp.points[0];
      const isStart = Math.hypot(bridgeEnd[0] - overpass.points[0][0], bridgeEnd[1] - overpass.points[0][1]) < 1;
      const nextBridgePoint = isStart ? overpass.points[1] : overpass.points.at(-2);
      const origin = pointAlong(bridgeEnd, nextBridgePoint, 20);
      const destination = { center: ramp.points.at(-1), regionId: crossingRoad.to };
      const route = planRegionalRoute(origin, destination, roads, REGIONS);

      assert.ok(route, `${ramp.id} has a route from the overpass`);
      assert.ok(route.edgeIds.includes(overpass.id), `${ramp.id} route starts on its overpass`);
      assert.ok(route.edgeIds.includes(ramp.id), `${ramp.id} is used to reach the local street`);
      assert.ok(maximumTerrainGrade(ramp) < 0.08, `${ramp.id} stays below an 8 percent terrain grade`);
    }
  }
});

test('arterial traffic selection retains each split highway, overpass, and interchange ramp', () => {
  for (const plan of HIGHWAY_INTERCHANGE_PLANS) {
    const roads = selectRoadsBySourceIds(ROAD_EDGES, [plan.highwayId]);
    const ids = new Set(roads.map(edge => edge.id));
    const graph = createLocalTrafficGraph(roads);
    assert.ok(ids.has(`${plan.id}-overpass`), `${plan.id} overpass is in the traffic graph`);
    assert.ok(ids.has(`${plan.id}-west-ramp`), `${plan.id} west ramp is in the traffic graph`);
    assert.ok(ids.has(`${plan.id}-east-ramp`), `${plan.id} east ramp is in the traffic graph`);
    assert.ok(graph.segments.some(segment => segment.roadId === `${plan.id}-overpass`),
      `${plan.id} overpass produces traffic segments`);
    assert.ok(graph.segments.some(segment => segment.roadId === `${plan.id}-west-ramp`),
      `${plan.id} west ramp produces traffic segments`);
    assert.ok(graph.segments.some(segment => segment.roadId === `${plan.id}-east-ramp`),
      `${plan.id} east ramp produces traffic segments`);
  }
});
