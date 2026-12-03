import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSidewalkStreetTreeSites, isStreetTreeClearOfBuildings, streetTreeBuildingClearance, streetTreeHeight } from '../src/world/street-trees.mjs';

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

test('core street trees stay below the building-canopy scale while regional trees keep their natural height', () => {
  assert.equal(streetTreeHeight(17, 'neon-mile', 3), 9.5);
  assert.equal(streetTreeHeight(11, 'downtown', 0), 8.58);
  assert.ok(Math.abs(streetTreeHeight(17, 'westbrook', 3) - 16.575) < 1e-9);
  assert.throws(() => streetTreeHeight(0, 'neon-mile', 0), RangeError);
});
