import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  planUrbanA13MeadowCover,
  prepareUrbanA13MeadowCoverStaticQuery,
} from '../src/world/urban-a13-meadow-cover.mjs';

const cacheBaseline = JSON.parse(readFileSync(new URL('./fixtures/urban-a13-meadow-cover-cache-baseline.json', import.meta.url), 'utf8'));

const square = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const face = (polygon = square(0, 0, 20, 20), boundarySegments = []) => ({
  id: 'synthetic-a13', regionId: 'downtown', polygon, boundarySegments,
});
const inside = ([x, z], polygon) => {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[j], b = polygon[i];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
  }
  return result;
};
const quadContains = (point, quad) => inside(point, quad.points);
const bounds = polygon => ({
  minX: Math.min(...polygon.map(([x]) => x)), maxX: Math.max(...polygon.map(([x]) => x)),
  minZ: Math.min(...polygon.map(([, z]) => z)), maxZ: Math.max(...polygon.map(([, z]) => z)),
});
const overlaps = (a, b) => {
  const aa = bounds(a), bb = bounds(b);
  return aa.minX <= bb.maxX && aa.maxX >= bb.minX && aa.minZ <= bb.maxZ && aa.maxZ >= bb.minZ;
};
const contained = (inner, outer) => {
  const a = bounds(inner), b = bounds(outer);
  return a.minX >= b.minX && a.maxX <= b.maxX && a.minZ >= b.minZ && a.maxZ <= b.maxZ;
};

test('A13 meadow mask is deterministic, frozen, merged, and capped at 12 m per side', () => {
  const input = face(square(0, 0, 20, 20));
  const first = planUrbanA13MeadowCover(input);
  const second = planUrbanA13MeadowCover(input);
  assert.deepEqual(first, second);
  assert.equal(first.length, 4, 'a clear rectangular face merges into capped large rectangles');
  assert.equal(first.reduce((sum, quad) => sum + quad.areaM2, 0), 400);
  assert.ok(first.every(quad => Math.max(
    Math.hypot(quad.points[1][0] - quad.points[0][0], quad.points[1][1] - quad.points[0][1]),
    Math.hypot(quad.points[3][0] - quad.points[0][0], quad.points[3][1] - quad.points[0][1]),
  ) <= 12));
  assert.ok(Object.isFrozen(first) && Object.isFrozen(first[0]) && Object.isFrozen(first[0].points));
  assert.ok(first[0].points.every(Object.isFrozen));
});

test('parcel, final path, planted polygons, and road with sidewalk are excluded by full footprint', () => {
  const input = face(square(0, 0, 32, 24), [{
    a: [0, 0], b: [32, 0], roads: [{ pavedWidthM: 4, sidewalk: true }],
  }]);
  const obstacles = {
    parcels: [{ hub: 'downtown', center: [6, 12], width: 5.5, depth: 7.5 }],
    pathQuads: [square(14, 10, 16, 24)],
    plantedSurfaces: [{ kind: 'landscapeBed', footprint: square(22, 10, 28, 16) }],
  };
  const cover = planUrbanA13MeadowCover(input, obstacles);
  const blockers = [square(3.25, 8.25, 8.75, 15.75), square(14, 10, 16, 24),
    square(22, 10, 28, 16), square(0, -4.5, 32, 4.5)];
  for (const quad of cover) {
    assert.ok(contained(quad.points, square(0, 0, 32, 24)), 'every output footprint stays inside the face');
    assert.ok(blockers.every(blocker => !overlaps(quad.points, blocker)),
      `output footprint ${JSON.stringify(quad.points)} clears every blocker polygon`);
  }
});

test('narrow boundary-crossing obstacles remove every intersected 2 m cell footprint', () => {
  const polygon = square(0, 0, 24, 20);
  const narrowBed = square(2.5, 9.7, 21.5, 10.3);
  const cover = planUrbanA13MeadowCover(face(polygon), { plantedSurfaces: [narrowBed] });
  for (const quad of cover) {
    assert.ok(contained(quad.points, polygon), 'quad must stay wholly within the face');
    assert.ok(!overlaps(quad.points, narrowBed), 'quad must not bridge across the narrow bed');
  }
  assert.ok(cover.some(quad => bounds(quad.points).maxZ <= 8));
  assert.ok(cover.some(quad => bounds(quad.points).minZ >= 12));
});

test('center-sampled A13 audit mask keeps open cell centers while full mode keeps conservative footprints', () => {
  const polygon = square(0, 0, 12, 12);
  const narrowBlocker = square(.25, .25, .75, 1.75);
  const conservative = planUrbanA13MeadowCover(face(polygon), {
    plantedSurfaces: [narrowBlocker], cellSize: 2,
  });
  const auditMask = planUrbanA13MeadowCover(face(polygon), {
    plantedSurfaces: [narrowBlocker], cellSize: 2, safetyMode: 'center-sampled',
  });
  assert.ok(!conservative.some(quad => quadContains([1, 1], quad)),
    'full-footprint mode excludes a cell intersecting the obstacle');
  assert.ok(auditMask.some(quad => quadContains([1, 1], quad)),
    'audit mode keeps a cell whose center remains outside the obstacle');
});

test('optional full roadEdges mask excludes interior road pavement and sidewalk corridors', () => {
  const polygon = square(0, 0, 20, 20);
  const roadEdges = [{
    id: 'interior-crossing',
    pavedWidthM: 4,
    sidewalk: true,
    points: [[10, 0], [10, 20]],
  }];
  const cover = planUrbanA13MeadowCover(face(polygon), { roadEdges });
  const roadAndSidewalkCorridor = square(5.5, 0, 14.5, 20);
  assert.ok(cover.length > 0, 'safe portions outside the road corridor remain covered');
  for (const quad of cover) {
    assert.ok(contained(quad.points, polygon));
    assert.ok(!overlaps(quad.points, roadAndSidewalkCorridor),
      `cover quad overlaps the crossing road corridor: ${JSON.stringify(quad.points)}`);
  }
});

test('open concave face coverage follows the 2 m center mask', () => {
  const polygon = [[0, 0], [20, 0], [20, 8], [8, 8], [8, 20], [0, 20]];
  const cover = planUrbanA13MeadowCover(face(polygon));
  let eligible = 0;
  for (let z = 1; z < 20; z += 2) for (let x = 1; x < 20; x += 2) {
    const expected = inside([x, z], polygon);
    const actual = cover.some(quad => quadContains([x, z], quad));
    assert.equal(actual, expected);
    if (expected) eligible += 1;
  }
  assert.equal(cover.reduce((sum, quad) => sum + quad.areaM2, 0), eligible * 4);
});

test('indexed scalar raster checks preserve serialized pre-cache output in both safety modes', () => {
  const input = face(square(0, 0, 240, 240), [{
    a: [0, 0], b: [240, 0], roads: [{ pavedWidthM: 8, sidewalk: true }],
  }]);
  input.regionId = 'r';
  const parcels = Array.from({ length: 64 }, (_, index) => ({
    hub: 'r', center: [(index % 8) * 30 + 15, Math.floor(index / 8) * 30 + 15],
    width: 8, depth: 10, rotation: (index % 4) * .13,
  }));
  const roadEdges = Array.from({ length: 8 }, (_, index) => ({
    points: [[30 + index * 24, 0], [30 + index * 24, 240]],
    pavedWidthM: 4, sidewalk: index % 3 === 0, sidewalkWidthM: 2,
  }));
  const plantedSurfaces = Array.from({ length: 50 }, (_, index) => square(
    (index % 10) * 24 + 2, Math.floor(index / 10) * 48 + 2,
    (index % 10) * 24 + 6, Math.floor(index / 10) * 48 + 6,
  ));
  const pathQuads = Array.from({ length: 10 }, (_, index) => square(index * 22 + 5, 0, index * 22 + 7, 240));
  const centerSampled = planUrbanA13MeadowCover(input, {
    parcels, roadEdges, plantedSurfaces, pathQuads, cellSize: 1, maxCells: 100_000,
    safetyMode: 'center-sampled',
  });
  assert.deepEqual(centerSampled, cacheBaseline.centerSampled);
  assert.equal(JSON.stringify(centerSampled), JSON.stringify(cacheBaseline.centerSampled),
    'center-sampled cover geometry must serialize identically to the pre-optimization baseline');
  const fullFootprint = planUrbanA13MeadowCover(input, {
    parcels, roadEdges, plantedSurfaces, pathQuads, cellSize: 2, maxCells: 100_000,
    safetyMode: 'full-footprint',
  });
  assert.deepEqual(fullFootprint, cacheBaseline.fullFootprint);
  assert.equal(JSON.stringify(fullFootprint), JSON.stringify(cacheBaseline.fullFootprint),
    'full-footprint cover geometry must serialize identically to the pre-optimization baseline');
});

test('prepared per-face parcel and road queries preserve output bytes and candidate order', () => {
  const polygon = square(0, 0, 240, 240);
  const input = face(polygon, [{ a: [0, 0], b: [240, 0], roads: [{ pavedWidthM: 8, sidewalk: true }] }]);
  input.regionId = 'r';
  const parcels = Array.from({ length: 64 }, (_, index) => ({
    hub: 'r', center: [(index % 8) * 30 + 15, Math.floor(index / 8) * 30 + 15],
    width: 8, depth: 10, rotation: (index % 4) * .13,
  }));
  const roadEdges = Array.from({ length: 8 }, (_, index) => ({
    points: [[30 + index * 24, 0], [30 + index * 24, 240]],
    pavedWidthM: 4, sidewalk: index % 3 === 0, sidewalkWidthM: 2,
  }));
  const preparedStaticQuery = prepareUrbanA13MeadowCoverStaticQuery(input, { parcels, roadEdges });
  const firstDynamic = {
    pathQuads: [square(3, 0, 5, 240)],
    plantedSurfaces: [square(12, 12, 18, 18)],
  };
  const finalDynamic = {
    pathQuads: [square(3, 0, 5, 240), square(225, 0, 227, 240)],
    plantedSurfaces: [square(12, 12, 18, 18), square(180, 180, 188, 188)],
  };

  for (const safetyMode of ['center-sampled', 'full-footprint']) {
    for (const dynamic of [firstDynamic, finalDynamic]) {
      const options = {
        ...dynamic, parcels, roadEdges, cellSize: safetyMode === 'center-sampled' ? 1 : 2,
        maxCells: 100_000, safetyMode,
      };
      const expected = planUrbanA13MeadowCover(input, options);
      const actual = planUrbanA13MeadowCover(input, { ...options, preparedStaticQuery });
      assert.deepEqual(actual, expected);
      assert.equal(JSON.stringify(actual), JSON.stringify(expected),
        `${safetyMode} rectangles retain byte-for-byte order with prepared static inputs`);
      assert.equal(actual.length, expected.length);
      assert.equal(actual.reduce((sum, quad) => sum + quad.areaM2, 0),
        expected.reduce((sum, quad) => sum + quad.areaM2, 0));
    }
  }
});

test('prepared static queries are scoped to the face and exact source arrays', () => {
  const input = face(square(0, 0, 24, 24));
  const parcels = [{ hub: 'downtown', center: [12, 12], width: 4, depth: 4, rotation: 0 }];
  const roadEdges = [{ points: [[6, 0], [6, 24]], pavedWidthM: 2 }];
  const preparedStaticQuery = prepareUrbanA13MeadowCoverStaticQuery(input, { parcels, roadEdges });
  assert.throws(() => planUrbanA13MeadowCover(input, {
    parcels: [...parcels], roadEdges, preparedStaticQuery,
  }), TypeError, 'a different parcel source must require a fresh static query');
  assert.throws(() => planUrbanA13MeadowCover(face(square(0, 0, 24, 24)), {
    parcels, roadEdges, preparedStaticQuery,
  }), TypeError, 'a different face must require a fresh static query');
  assert.throws(() => planUrbanA13MeadowCover(input, { preparedStaticQuery: {} }), TypeError,
    'opaque prepared handles cannot be forged');
});

test('cached parcel and road polygons invalidate when mutable geometry changes', () => {
  const input = face(square(0, 0, 24, 24));
  const parcel = { hub: 'downtown', center: [12, 12], width: 4, depth: 4, rotation: 0 };
  const road = { points: [[6, 0], [6, 24]], pavedWidthM: 2 };
  const options = { parcels: [parcel], roadEdges: [road] };
  planUrbanA13MeadowCover(input, options);
  parcel.center[0] = 18;
  road.points[0][0] = 18;
  road.points[1][0] = 18;
  const actual = planUrbanA13MeadowCover(input, options);
  const fresh = planUrbanA13MeadowCover(input, {
    parcels: [{ hub: 'downtown', center: [18, 12], width: 4, depth: 4, rotation: 0 }],
    roadEdges: [{ points: [[18, 0], [18, 24]], pavedWidthM: 2 }],
  });
  assert.deepEqual(actual, fresh);
});

test('large clear masks compress to a small rectangle count and reject masks beyond the cell bound', () => {
  const cover = planUrbanA13MeadowCover(face(square(-100, -100, 100, 100)));
  assert.ok(cover.length > 1 && cover.length < 500, 'the dimension cap still keeps rectangle output compact');
  assert.equal(cover.reduce((sum, quad) => sum + quad.areaM2, 0), 40_000);
  assert.throws(() => planUrbanA13MeadowCover(face(square(0, 0, 100, 100)), { maxCells: 2499 }), RangeError);
});
