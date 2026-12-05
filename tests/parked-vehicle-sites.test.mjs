import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { REGIONS, ROAD_EDGES, isWorldLand, isWorldRoad, worldToLegacy } from '../src/world/manifest.mjs';
import { createParkedVehicleRoadIndex, generateParkedVehicleSites } from '../src/gameplay/parked-vehicle-sites.mjs';

const source = await readFile(new URL('../src/gameplay/parked-vehicle-sites.mjs', import.meta.url), 'utf8');
const exhaustiveSource = source
  .replace("from './vehicle-classes.mjs'", `from '${new URL('../src/gameplay/vehicle-classes.mjs', import.meta.url).href}'`)
  .replace('const spaced = spaceCandidates(candidates, spacing);', 'const spaced = spaceCandidatesExhaustively(candidates, spacing);');
assert.notEqual(exhaustiveSource, source, 'the exhaustive reference must select the original spacing loop');
const exhaustiveUrl = `data:text/javascript;base64,${Buffer.from(exhaustiveSource).toString('base64')}`;
const { generateParkedVehicleSites: generateParkedVehicleSitesExhaustive } = await import(exhaustiveUrl);

function runWithCandidateCount(generate, options) {
  let candidateCount = 0;
  const sites = generate({ ...options, isBlocked: () => { candidateCount += 1; return false; } });
  return { sites, candidateCount };
}

function assertMatchesExhaustive(options) {
  const actual = runWithCandidateCount(generateParkedVehicleSites, options);
  const expected = runWithCandidateCount(generateParkedVehicleSitesExhaustive, options);
  assert.equal(actual.candidateCount, expected.candidateCount);
  assert.deepEqual(actual.sites, expected.sites, `selected sites differ at spacing ${options.spacing}`);
  return actual;
}

function exhaustiveRoadQuery(roads, x, z, halfWidth = 8) {
  for (const road of roads) for (let index = 1; index < road.points.length; index += 1) {
    const [ax, az] = road.points[index - 1], [bx, bz] = road.points[index];
    const dx = bx - ax, dz = bz - az, lengthSquared = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared));
    if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) <= halfWidth) return true;
  }
  return false;
}

const syntheticRoads = [
  { id: 'z-route', points: [[0, 0], [620, 80], [760, 420]] },
  { id: 'a-route', points: [[-300, -200], [320, 360]] },
  { id: 'bridge-route', bridge: true, points: [[0, 0], [900, 900]] },
];
const syntheticOptions = {
  regions: [{ id: 'north', center: [0, 0] }, { id: 'south', center: [500, 500] }],
  roads: syntheticRoads,
  worldToLocal: (x, z) => ({ x: x * .7 + 3, z: z * 1.1 - 8 }),
  isLand: () => true,
  isRoad: () => false,
  count: 24,
  sampleStep: 20,
};

test('spatial spacing preserves exhaustive results for finite positive spacings', () => {
  for (const spacing of [.01, .25, 2, 24, 100, Number.MIN_VALUE, Number.MAX_VALUE]) {
    const result = assertMatchesExhaustive({ ...syntheticOptions, spacing });
    assert.ok(result.sites.length > 0 && result.sites.length <= 24);
  }
});

test('nonpositive and nonfinite spacing retains the exhaustive fallback semantics', () => {
  for (const spacing of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assertMatchesExhaustive({ ...syntheticOptions, spacing });
  }
});

test('nonfinite local coordinates preserve the original strict-distance behavior', () => {
  const options = {
    ...syntheticOptions,
    roads: [{ id: 'finite-route', points: [[0, 0], [300, 0]] }],
    worldToLocal: (x, z) => ({ x: x < 100 ? Number.NaN : x, z }),
    spacing: 24,
  };
  assertMatchesExhaustive(options);
});

test('road segment index matches the original inclusive corridor test at boundaries', () => {
  const roads = [
    { id: 'horizontal', points: [[0, 0], [100, 0], [100, 100]] },
    { id: 'zero-length', points: [[200, 200], [200, 200]] },
    { id: 'wide-fallback', points: [[-3000, 0], [3000, 0]] },
  ];
  const index = createParkedVehicleRoadIndex(roads);
  assert.equal(index.fallbackSegments.length, 1, 'oversized segments remain on the exhaustive fallback');
  for (const [x, z] of [
    [50, 0], [50, 8], [50, 8.000001], [100, 50], [200, 200], [0, 5000], [-3000, 8], [3000, -8],
  ]) {
    assert.equal(index.isRoad(x, z), exhaustiveRoadQuery(roads, x, z), `road result differs at ${x}, ${z}`);
  }
  assert.equal(index.isRoad(Number.NaN, 0), false);
  assert.throws(() => createParkedVehicleRoadIndex([], { cellSize: 0 }), RangeError);
  assert.throws(() => createParkedVehicleRoadIndex([], { halfWidth: -1 }), RangeError);
});

test('production road and region inputs preserve all candidate and selected-site results', () => {
  const coreLand = (x, z) => {
    const local = worldToLegacy(x, z);
    const core = local.x >= -620 && local.x <= 620 && local.z >= -260 && local.z <= 860;
    return core || isWorldLand(x, z);
  };
  const result = assertMatchesExhaustive({
    regions: REGIONS,
    roads: ROAD_EDGES,
    worldToLocal: worldToLegacy,
    isLand: coreLand,
    isRoad: isWorldRoad,
  });
  const options = {
    regions: REGIONS,
    roads: ROAD_EDGES,
    worldToLocal: worldToLegacy,
    isLand: coreLand,
    isRoad: isWorldRoad,
  };
  const roadIndex = createParkedVehicleRoadIndex(ROAD_EDGES);
  const indexedSites = generateParkedVehicleSites({ ...options, roadIndex });
  const linearSites = generateParkedVehicleSites(options);
  assert.deepEqual(indexedSites, linearSites, 'indexed corridor lookup preserves canonical site membership and order');
  assert.equal(result.sites.length, 150);
  assert.ok(result.candidateCount > result.sites.length);
});
