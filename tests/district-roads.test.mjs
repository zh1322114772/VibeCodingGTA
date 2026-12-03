import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_HUBS, BUILDING_PARCELS, generateBuildingParcels } from '../src/world/buildings.mjs';
import { DISTRICT_ROADS } from '../src/world/district-roads.mjs';
import { REGIONS, ROAD_EDGES, isWorldLand } from '../src/world/manifest.mjs';
import { planRegionalRoute } from '../src/world/routing.mjs';
import { roadLengthMeters } from '../src/world/roads.mjs';

function pointAlong(points, fraction) {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point[0] - points[i][0], point[1] - points[i][1]));
  const targetDistance = lengths.reduce((sum, length) => sum + length, 0) * fraction;
  let distance = 0;
  for (let i = 0; i < lengths.length; i += 1) {
    const length = lengths[i];
    if (distance + length >= targetDistance) {
      const t = (targetDistance - distance) / length;
      return [
        points[i][0] + (points[i + 1][0] - points[i][0]) * t,
        points[i][1] + (points[i + 1][1] - points[i][1]) * t,
      ];
    }
    distance += length;
  }
  return points.at(-1);
}

test('regional street plans replace generated square grids and stay on land', () => {
  assert.equal(DISTRICT_ROADS.length, ROAD_EDGES.filter(edge => edge.id.startsWith('local-') && !edge.id.startsWith('local-westbrook-')).length);
  assert.ok(DISTRICT_ROADS.length >= 90);
  assert.ok(!ROAD_EDGES.some(edge => /local-(palm-heights|golden-valley|redstone|san-amaro-airfield|starfish-key)-[en]-/.test(edge.id)));
  assert.ok(roadLengthMeters(ROAD_EDGES) >= 180_000);

  for (const edge of DISTRICT_ROADS) {
    assert.ok(edge.points.length >= 2, `${edge.id} needs a centerline`);
    for (const [x, z] of edge.points) assert.ok(isWorldLand(x, z), `${edge.id} leaves land at ${x}, ${z}`);
  }
});

test('pedestrian sidewalks are authored only on the urban district streets that need them', () => {
  const sidewalkRegions = new Set(['palm-heights', 'redstone', 'starfish-key', 'west-cape']);
  for (const edge of DISTRICT_ROADS) {
    assert.equal(Boolean(edge.sidewalk), sidewalkRegions.has(edge.from), `${edge.id} sidewalk style should match its district`);
  }
  for (const region of sidewalkRegions) {
    assert.ok(DISTRICT_ROADS.some(edge => edge.from === region && edge.sidewalk), `${region} needs walkable street edges`);
  }
});

test('each regional street joins the shared route graph from its named district center', () => {
  for (const region of REGIONS) {
    const roads = ROAD_EDGES.filter(edge => edge.from === region.id && edge.kind === 'local');
    if (!roads.length) continue;
    for (const edge of roads) {
      for (const fraction of [0.37, 0.71]) {
        const target = pointAlong(edge.points, fraction);
        const route = planRegionalRoute(
          { x: region.center[0], z: region.center[1] },
          { center: target, regionId: region.id },
        );
        assert.ok(route, `${edge.id} must be reachable from ${region.id}`);
        assert.ok(Math.hypot(route.points.at(-1)[0] - target[0], route.points.at(-1)[1] - target[1]) < 1, `${edge.id} route must finish near its sampled centerline`);
      }
    }
  }
});

test('district buildings are seeded road-front parcels across the regional settlements', () => {
  assert.deepEqual(generateBuildingParcels(), BUILDING_PARCELS);
  assert.ok(BUILDING_PARCELS.length >= 3_000);
  assert.equal(new Set(BUILDING_PARCELS.map(parcel => parcel.id)).size, BUILDING_PARCELS.length);
  assert.equal(BUILDING_HUBS.length, 10);

  const roadsById = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
  for (const parcel of BUILDING_PARCELS) {
    assert.ok(parcel.id.startsWith('parcel-v2-local-'), `${parcel.id} must use a stable street-derived identity`);
    const road = [...roadsById.values()].find(edge => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    assert.ok(road, `${parcel.id} must belong to a named street`);
    assert.ok(isWorldLand(...parcel.center), `${parcel.id} must be on land`);
    let nearest = Infinity;
    for (let i = 1; i < road.points.length; i += 1) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az;
      const length2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((parcel.center[0] - ax) * dx + (parcel.center[1] - az) * dz) / length2));
      nearest = Math.min(nearest, Math.hypot(parcel.center[0] - ax - dx * t, parcel.center[1] - az - dz * t));
    }
    assert.ok(nearest >= 18 && nearest <= 58, `${parcel.id} setback ${nearest.toFixed(1)} m should face its street`);
  }

  const hubs = new Set(BUILDING_PARCELS.map(parcel => parcel.hub));
  for (const hub of BUILDING_HUBS) assert.ok(hubs.has(hub.id), `${hub.id} needs buildings along its local network`);
});
