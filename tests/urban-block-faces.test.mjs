import assert from 'node:assert/strict';
import test from 'node:test';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { DISTRICT_ROADS } from '../src/world/district-roads.mjs';
import { legacyToWorld } from '../src/world/manifest.mjs';

function edge(id, points, options = {}) {
  return { id, kind: 'local', from: 'downtown', to: 'downtown', sidewalk: true, roadClass: 'street', points, ...options };
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const currentPoint = polygon[index], previousPoint = polygon[previous];
    if ((currentPoint[1] > point[1]) !== (previousPoint[1] > point[1])
        && point[0] < (previousPoint[0] - currentPoint[0]) * (point[1] - currentPoint[1])
          / (previousPoint[1] - currentPoint[1]) + currentPoint[0]) inside = !inside;
  }
  return inside;
}

const dividedSquare = [
  edge('south', [[0, 0], [100, 0]]),
  edge('east', [[100, 0], [100, 80]]),
  edge('north', [[100, 80], [0, 80]]),
  edge('west', [[0, 80], [0, 0]]),
  edge('midpoint-avenue', [[50, 0], [50, 80]], { roadClass: 'collector' }),
  edge('cross-street', [[0, 40], [100, 40]]),
];

test('extracts bounded faces from divided road blocks and excludes the outer face', () => {
  const faces = extractUrbanBlockFaces(dividedSquare, { minArea: 0 });
  assert.equal(faces.length, 4);
  assert.ok(faces.every(face => face.area === 2000));
  assert.deepEqual(faces.map(face => face.centroid).sort((a, b) => a[0] - b[0] || a[1] - b[1]), [
    [25, 20], [25, 60], [75, 20], [75, 60],
  ]);
  assert.ok(faces.every(face => face.polygon.length === 4));
  assert.ok(faces.every(face => face.boundaryRoadIds.includes('midpoint-avenue')));
});

test('supports irregular non-square blocks and computes polygon centroids', () => {
  const roads = [
    edge('south', [[0, 0], [120, 0]]),
    edge('east', [[120, 0], [100, 70]]),
    edge('north', [[100, 70], [10, 90]]),
    edge('west', [[10, 90], [0, 0]]),
  ];
  const [face] = extractUrbanBlockFaces(roads, { minArea: 0 });
  assert.ok(face);
  assert.equal(face.area, 8350);
  assert.ok(Math.abs(face.centroid[0] - 55.11) < 0.02);
  assert.ok(Math.abs(face.centroid[1] - 38.24) < 0.02);
  assert.notEqual(face.area, 120 * 90, 'an irregular face must use its polygon area, not its bounding rectangle');
});

test('splits crossing centerlines and drops open, degenerate, and bridge-only closures', () => {
  const roads = [
    ...dividedSquare,
    edge('diagonal-a', [[0, 0], [100, 80]]),
    edge('diagonal-b', [[0, 80], [100, 0]]),
    edge('bridge-shortcut', [[0, 20], [100, 20]], { bridge: true }),
    edge('dangling', [[160, 0], [160, 60]]),
    edge('zero-length', [[200, 0], [200, 0]]),
  ];
  const faces = extractUrbanBlockFaces(roads, { minArea: 0 });
  assert.ok(faces.length > 4, 'at-grade crossings should partition existing blocks');
  assert.ok(faces.every(face => !face.boundaryRoadIds.includes('bridge-shortcut')));
  assert.ok(faces.every(face => face.polygon.length >= 3 && face.area > 0));
});

test('face IDs, polygons, and land-use categories are deterministic', () => {
  const first = extractUrbanBlockFaces(dividedSquare, { minArea: 0 });
  const reordered = extractUrbanBlockFaces([...dividedSquare].reverse(), { minArea: 0 });
  assert.deepEqual(first, reordered);
  assert.ok(first.every(face => ['park', 'civic', 'open', 'service'].includes(face.use)));
  assert.equal(new Set(first.map(face => face.id)).size, first.length);
});

test('face extraction respects region filters and area bounds', () => {
  const mixed = [...dividedSquare, ...dividedSquare.map(item => ({
    ...item,
    id: `neon-${item.id}`,
    from: 'neon-mile',
    to: 'neon-mile',
    points: item.points.map(([x, z]) => [x + 300, z]),
  }))];
  assert.equal(extractUrbanBlockFaces(mixed, { regionIds: ['downtown'], minArea: 0 }).length, 4);
  assert.equal(extractUrbanBlockFaces(mixed, { regionIds: ['downtown', 'neon-mile'], minArea: 0 }).length, 8);
  assert.equal(extractUrbanBlockFaces(dividedSquare, { minArea: 2001 }).length, 0);
  assert.throws(() => extractUrbanBlockFaces(dividedSquare, { minArea: 10, maxArea: 10 }), TypeError);
});

test('only same-grade local roads in a single selected district bound faces', () => {
  const threeSides = dividedSquare.slice(0, 3);
  assert.equal(extractUrbanBlockFaces([
    ...threeSides,
    edge('bridge-close', [[0, 80], [0, 0]], { bridge: true }),
  ], { minArea: 0 }).length, 0, 'a bridge deck does not close a ground-level block');
  assert.equal(extractUrbanBlockFaces([
    ...threeSides,
    edge('arterial-close', [[0, 80], [0, 0]], { kind: 'arterial' }),
  ], { minArea: 0 }).length, 0, 'non-local highways and arterials are not block boundaries');
  assert.equal(extractUrbanBlockFaces([
    ...threeSides,
    edge('cross-district-close', [[0, 80], [0, 0]], { to: 'neon-mile' }),
  ], { minArea: 0 }).length, 0, 'inter-district routes are not treated as neighborhood face edges');
});

test('authored district faces receive intentional civic, park, forecourt, and service uses', () => {
  const faces = extractUrbanBlockFaces(DISTRICT_ROADS, { minArea: 100 });
  assert.ok(faces.length >= 20, `urban street plans should expose block faces (got ${faces.length})`);
  assert.ok(faces.every(face => face.area >= 100 && face.area <= 90_000));
  assert.ok(faces.every(face => face.polygon.length >= 3));
  assert.ok(faces.every(face => face.centroid.every(Number.isFinite)));
  assert.deepEqual(faces, extractUrbanBlockFaces(DISTRICT_ROADS,
    { regionIds: ['downtown', 'neon-mile', 'port-azure'], minArea: 100 }));

  const downtown = faces.filter(face => face.regionId === 'downtown');
  const civicPattern = /civic-roundabout|city-hall|civic-center/;
  const civicFronts = downtown.filter(face => civicPattern.test(face.boundaryRoadIds.join(' ')));
  const waterfrontFronts = downtown.filter(face => /waterfront|parkway|garden-quarter|civic-park/.test(face.boundaryRoadIds.join(' ')));
  assert.ok(civicFronts.length > 0 && civicFronts.every(face => ['civic', 'park'].includes(face.use)),
    'City Hall and civic-roundabout blocks should receive deliberate public use');
  assert.ok(waterfrontFronts.length > 0 && waterfrontFronts.every(face => face.use === 'park'),
    'waterfront parkway blocks should become park space');
  assert.ok(downtown.filter(face => face.area >= 14_000)
    .every(face => ['park', 'civic'].includes(face.use)), 'oversized Downtown blocks should be public space');

  const reviewedPoint = legacyToWorld(24, 18);
  const reviewedFace = downtown.find(face => pointInPolygon([reviewedPoint.x, reviewedPoint.z], face.polygon));
  assert.ok(reviewedFace, 'the reviewed (24,18) Downtown point should resolve to an authored face');
  assert.equal(reviewedFace.use, 'park', 'the roundabout/waterfront block should become a programmed park');
  assert.ok(reviewedFace.boundaryRoadIds.some(id => id.includes('civic-roundabout')),
    'the reviewed block should identify the roundabout boundary that calls for public use');

  const neon = faces.filter(face => face.regionId === 'neon-mile');
  assert.ok(neon.some(face => face.use === 'park'), 'Neon Mile marquee and garden edges should make pocket parks');
  assert.ok(neon.some(face => face.use === 'open'), 'compact market and studio blocks should retain open forecourt use');
  assert.ok(neon.filter(face => /crescent|theatre-boulevard|music-quarter|oceanfront|marina|garden/.test(face.boundaryRoadIds.join(' ')))
    .every(face => face.use === 'park'), 'marquee and garden faces should receive pocket-park use');
  assert.ok(neon.filter(face => face.area >= 15_000).every(face => face.use === 'park'),
    'oversized Neon Mile blocks should receive public park use');

  const port = faces.filter(face => face.regionId === 'port-azure');
  assert.ok(port.length > 0 && port.every(face => face.use === 'service'),
    'Port Azure terminal blocks should read as working service yards');
});
