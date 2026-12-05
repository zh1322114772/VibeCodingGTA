import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSidewalkStreetTreeSites, isStreetTreeClearOfBuildings, createStreetTreeBuildingIndex, streetTreeBuildingClearance, streetTreeHeight } from '../src/world/street-trees.mjs';
import { BUILDING_PARCELS, roofSilhouetteAllowance } from '../src/world/buildings.mjs';
import { ROAD_EDGES, isWorldLand, worldToLegacy } from '../src/world/manifest.mjs';
import { worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { regionalBuildingMapBound } from '../src/world/building-map-bounds.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';

const roads = [
  { id: 'palm-terrace', from: 'palm-heights', kind: 'local', sidewalk: true, points: [[0, 0], [100, 0]] },
  { id: 'plain-road', from: 'farm', kind: 'local', sidewalk: false, points: [[0, 60], [100, 60]] },
  { id: 'bridge-sidewalk', from: 'palm-heights', kind: 'local', sidewalk: true, bridge: true, points: [[0, 120], [100, 120]] },
];

const options = {
  roadHalfWidth: () => 3.8,
  isLand: () => true,
};

test('street tree sites are deterministic, sidewalk-only, and outside the walk surface', () => {
  const sites = generateSidewalkStreetTreeSites(roads, options);
  assert.deepEqual(sites, generateSidewalkStreetTreeSites(roads, options));
  assert.ok(sites.length >= 8);
  assert.ok(sites.every(site => site.edgeId === 'palm-terrace'));
  assert.ok(sites.every(site => Math.abs(site.z) >= 7.4));
  assert.equal(new Set(sites.map(site => site.id)).size, sites.length);
});

test('per-side tree spacing remains varied and within the target interval', () => {
  const sites = generateSidewalkStreetTreeSites(roads, options).sort((a, b) => a.station - b.station);
  for (const side of [-1, 1]) {
    const stations = sites.filter(site => site.side === side).map(site => site.station);
    for (let i = 1; i < stations.length; i += 1) {
      const gap = stations[i] - stations[i - 1];
      assert.ok(gap >= 16 && gap <= 22, `unexpected tree spacing ${gap}`);
    }
  }
});

test('tree sites on segmented roads retain the matching segment position', () => {
  const edge = {
    id: 'segmented-tree-road', from: 'palm-heights', kind: 'local', sidewalk: true,
    points: [[0, 0], [20, 0], [20, 0], [20, 40], [60, 40]],
  };
  const sites = generateSidewalkStreetTreeSites([edge], options);
  const segments = [];
  let length = 0;
  for (let i = 1; i < edge.points.length; i += 1) {
    const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
    const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
    if (segmentLength < 1e-6) continue;
    segments.push({ ax, az, dx, dz, length: segmentLength, start: length });
    length += segmentLength;
  }
  const laterSegmentSites = sites.filter(site => site.station > 20);
  assert.ok(laterSegmentSites.length > 0);
  for (const site of laterSegmentSites) {
    const segment = segments.find(item => site.station <= item.start + item.length) ?? segments.at(-1);
    const t = (site.station - segment.start) / segment.length;
    const centerX = segment.ax + segment.dx * t, centerZ = segment.az + segment.dz * t;
    const normalX = -segment.dz / segment.length, normalZ = segment.dx / segment.length;
    const offset = 3.8 + 3.7;
    assert.ok(Math.abs(site.x - (centerX + normalX * offset * site.side)) < 1e-9);
    assert.ok(Math.abs(site.z - (centerZ + normalZ * offset * site.side)) < 1e-9);
  }
});

test('junction, land, and obstruction filters leave clear tree sites', () => {
  const sites = generateSidewalkStreetTreeSites(roads, {
    ...options,
    nearJunction: (_edge, x) => Math.abs(x - 50) < 15,
    isLand: (_x, z) => z < -6.5,
    isClear: (_x, _z, _edge, station) => station < 25 || station > 75,
  });
  assert.ok(sites.length > 0);
  assert.ok(sites.every(site => site.side === -1));
  assert.ok(sites.every(site => Math.abs(site.x - 50) >= 15));
  assert.ok(sites.every(site => site.station < 25 || site.station > 75));
});

test('tree sites maintain cross-road clearance when streets converge', () => {
  const crossing = [
    roads[0],
    { id: 'cross', from: 'palm-heights', kind: 'local', sidewalk: true, points: [[50, -50], [50, 50]] },
  ];
  const sites = generateSidewalkStreetTreeSites(crossing, {
    ...options,
    nearJunction: (_edge, x, z) => Math.hypot(x - 50, z) < 14 || Math.hypot(x, z) < 14,
  });
  for (let i = 0; i < sites.length; i += 1) {
    for (let j = i + 1; j < sites.length; j += 1) {
      assert.ok(Math.hypot(sites[i].x - sites[j].x, sites[i].z - sites[j].z) >= 9);
    }
  }
});

test('dense urban trees can use narrow frontage strips while trunks stay clear of buildings', () => {
  const building = { x: 0, z: 0, w: 20, d: 16 };
  assert.equal(streetTreeBuildingClearance('neon-mile'), 1.25);
  assert.equal(streetTreeBuildingClearance('downtown'), 1.25);
  assert.equal(streetTreeBuildingClearance('port-azure'), 1.25);
  assert.equal(streetTreeBuildingClearance('westbrook'), 2.5);
  assert.equal(isStreetTreeClearOfBuildings(11.3, 0, [building], 'neon-mile'), true);
  assert.equal(isStreetTreeClearOfBuildings(11.2, 0, [building], 'neon-mile'), false);
  assert.equal(isStreetTreeClearOfBuildings(11.3, 0, [building], 'westbrook'), false);
});

test('building index preserves strict clearance at cell and footprint boundaries', () => {
  const bounds = [
    { x: 12, z: 0, w: 20, d: 16 },
    { x: 24, z: 24, w: 8, d: 8 },
    { x: -24, z: -24, w: 30, d: 18 },
  ];
  const index = createStreetTreeBuildingIndex(bounds);
  for (const [x, z, regionId] of [
    [23.25, 0, 'neon-mile'],
    [23.249999, 0, 'neon-mile'],
    [24, 20, 'westbrook'],
    [28.249999, 24, 'port-azure'],
    [-8.749999, -24, 'downtown'],
    [100, 100, 'palm-heights'],
  ]) {
    assert.equal(
      isStreetTreeClearOfBuildings(x, z, bounds, regionId, index),
      isStreetTreeClearOfBuildings(x, z, bounds, regionId),
      `indexed clearance must match the exhaustive check at ${x}, ${z}`,
    );
  }
  assert.equal(isStreetTreeClearOfBuildings(23.25, 0, bounds, 'neon-mile', index), true,
    'the existing strict comparison treats exact clearance equality as clear');
  assert.equal(isStreetTreeClearOfBuildings(23.249999, 0, bounds, 'neon-mile', index), false);
});

test('invalid and unusually large bounds use the exact fallback path', () => {
  const huge = { x: 0, z: 0, w: 10_000, d: 8_000 };
  const invalid = { x: Number.NaN, z: 0, w: 8, d: 8 };
  const bounds = [huge, invalid];
  const index = createStreetTreeBuildingIndex(bounds);
  assert.deepEqual(index.fallbackBounds, bounds);
  for (const [x, z, regionId] of [[0, 0, 'downtown'], [4990, 3990, 'westbrook'], [1e100, -1e100, 'port-azure']]) {
    assert.equal(
      isStreetTreeClearOfBuildings(x, z, bounds, regionId, index),
      isStreetTreeClearOfBuildings(x, z, bounds, regionId),
    );
  }
  assert.throws(() => createStreetTreeBuildingIndex([], { cellSize: 0 }), RangeError);
  assert.throws(() => isStreetTreeClearOfBuildings(Number.NaN, 0, bounds, 'downtown', index), TypeError);
});

test('indexed canonical building clearance preserves road site membership and order', () => {
  const bounds = BUILDING_PARCELS.map(parcel => regionalBuildingMapBound(parcel, {
    worldToLegacy,
    worldYawToLegacy,
    terrainHeight: () => 0,
    roofSilhouetteAllowance,
  }));
  const index = createStreetTreeBuildingIndex(bounds);
  const generate = buildingIndex => generateSidewalkStreetTreeSites(ROAD_EDGES, {
    roadHalfWidth,
    isLand: isWorldLand,
    nearJunction: () => false,
    isClear: (x, z, edge) => {
      const local = worldToLegacy(x, z);
      return isStreetTreeClearOfBuildings(local.x, local.z, bounds, edge.from, buildingIndex);
    },
  });

  assert.deepEqual(generate(index), generate(null));
});

test('core street trees stay below the building-canopy scale while regional trees keep their natural height', () => {
  assert.equal(streetTreeHeight(17, 'neon-mile', 3), 9.5);
  assert.equal(streetTreeHeight(11, 'downtown', 0), 8.58);
  assert.ok(Math.abs(streetTreeHeight(17, 'westbrook', 3) - 16.575) < 1e-9);
  assert.throws(() => streetTreeHeight(0, 'neon-mile', 0), RangeError);
});
