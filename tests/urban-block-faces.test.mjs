import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractUrbanBlockFaceVariants,
  extractUrbanBlockFaces,
  selectFurnishedEmptyBlockFaces,
} from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { DISTRICT_ROADS } from '../src/world/district-roads.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { legacyToWorld, ROAD_EDGES } from '../src/world/manifest.mjs';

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
  assert.ok(first.every(face => ['building', 'forecourt', 'vacant-land', 'park', 'civic', 'service'].includes(face.use)));
  assert.equal(new Set(first.map(face => face.id)).size, first.length);
});

test('block plans derive coverage, frontage rhythm, and sidewalk entry targets', () => {
  const faces = extractUrbanBlockFaces(dividedSquare, { minArea: 0 });
  assert.ok(faces.length > 0);
  for (const face of faces) {
    assert.equal(face.program, 'building');
    assert.equal(face.use, 'building', 'building faces have their own explicit surface-use key');
    assert.equal(face.plan.frontageRhythmM, 24);
    assert.ok(face.plan.frontageLengthM > 0);
    assert.ok(face.plan.frontageParcelCapacity >= 1);
    assert.ok(face.plan.accessCount > 0);
    assert.equal(face.plan.buildingAreaTargetM2 + face.plan.openSpaceAreaTargetM2, face.area);
    assert.ok(face.plan.coverageTarget > 0.4 && face.plan.coverageTarget < 0.75);
    assert.ok(face.plan.accessPoints.every(access => pointInPolygon(access.point, face.polygon)),
      'each sidewalk entry target must be inside the block polygon');
  }
});

test('too-narrow faces do not receive building coverage without street access', () => {
  const narrow = [
    edge('south-narrow', [[0, 0], [100, 0]]),
    edge('east-narrow', [[100, 0], [100, 10]]),
    edge('north-narrow', [[100, 10], [0, 10]]),
    edge('west-narrow', [[0, 10], [0, 0]]),
  ];
  const [face] = extractUrbanBlockFaces(narrow, { minArea: 0 });
  assert.ok(face);
  assert.equal(face.program, 'vacant-land');
  assert.equal(face.use, 'vacant-land');
  assert.equal(face.plan.buildable, false);
  assert.equal(face.plan.accessRequiredMet, false);
  assert.equal(face.plan.buildingAreaTargetM2, 0);
});

test('existing parcel placements override park and civic labels on occupied faces', () => {
  const planned = extractUrbanBlockFaces(DISTRICT_ROADS, { minArea: 100 });
  const publicFace = planned.find(face => face.regionId === 'downtown'
    && face.program === 'park' && pointInPolygon(face.centroid, face.polygon));
  assert.ok(publicFace, 'the test graph should expose an intentional Downtown park face');

  const parcel = { hub: publicFace.regionId, center: publicFace.centroid, width: 15, depth: 12 };
  const occupied = extractUrbanBlockFaces(DISTRICT_ROADS, { minArea: 100, parcels: [parcel] });
  const revised = occupied.find(face => face.id === publicFace.id);
  assert.equal(revised.parcelCount, 1);
  assert.equal(revised.parcelFootprintAreaM2, 180);
  assert.equal(revised.program, 'building', 'an existing building must take precedence over an empty-park plan');
  assert.equal(revised.use, 'building');
  assert.ok(occupied.some(face => face.program === 'park' && face.id !== publicFace.id),
    'unoccupied designed parks should retain their public-space program');
});

test('rotated parcel footprints count as block occupancy even when their centers sit across a road-face boundary', () => {
  const faces = extractUrbanBlockFaces(dividedSquare, {
    minArea: 0,
    parcels: [{ hub: 'downtown', center: [52, 20], width: 8, depth: 6, rotation: 0 }],
  });
  const touchedWestBlock = faces.find(face => face.centroid[0] < 50 && face.centroid[1] < 40);
  const adjacentEastBlock = faces.find(face => face.centroid[0] > 50 && face.centroid[1] < 40);
  assert.equal(touchedWestBlock.parcelCount, 1,
    'the parcel footprint crosses x=50, so the west face is occupied even though its center is east of the boundary');
  assert.equal(touchedWestBlock.parcelFootprintAreaM2, 48);
  assert.equal(adjacentEastBlock.parcelCount, 1,
    'one parcel may touch both faces; both must suppress a false public-space overlay');
});

test('production public faces do not overlap generated parcel centers', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const publicFaces = faces.filter(face => ['park', 'civic-plaza'].includes(face.program));
  assert.ok(publicFaces.length > 0, 'the actual road graph should retain designed public spaces');
  assert.ok(publicFaces.every(face => face.parcelCount === 0),
    'parks and civic plazas must not be drawn across existing building parcels');
  assert.ok(faces.some(face => face.parcelFootprintAreaM2 > 0),
    'render plans should carry the existing footprint area into scene metadata');
});

test('reachable empty core faces become furnished forecourts instead of blank building or vacant blocks', () => {
  const raw = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const designed = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  });
  const byId = new Map(raw.map(face => [face.id, face]));
  const converted = designed.filter(face => {
    const original = byId.get(face.id);
    return original?.parcelCount === 0 && ['building', 'vacant-land'].includes(original.program)
      && face.program === 'forecourt';
  });
  assert.ok(converted.length >= 4,
    `all four accessible empty core lots should receive a public-space use (got ${converted.length})`);
  assert.ok(converted.every(face => ['downtown', 'neon-mile'].includes(face.regionId)
    && face.parcelCount === 0
    && face.plan.accessCount > 0
    && face.plan.buildingAreaTargetM2 === 0
    && face.plan.openSpaceAreaTargetM2 === face.area),
  'the new forecourts must be unoccupied, reachable, and explicitly planned as open public space');
  const civicIsland = designed.find(face => face.id === 'urban-block-0cc5127a');
  assert.equal(civicIsland?.program, 'park',
    'the civic roundabout interior should remain a deliberate park in the shared block plan');
  assert.equal(civicIsland?.parcelCount, 0);
  assert.ok(civicIsland?.plan.accessCount > 0, 'the civic island should retain a planned street access');
  assert.equal(civicIsland?.plan.openSpaceAreaTargetM2, civicIsland?.area);
  assert.deepEqual(raw, extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS }),
    'the option must leave existing caller results deterministic and unchanged');
  assert.throws(() => extractUrbanBlockFaces(ROAD_EDGES, { designAccessibleEmptyFaces: 1 }), TypeError);
});

test('combined face extraction preserves the exact raw and designed face outputs', () => {
  const variants = extractUrbanBlockFaceVariants(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  assert.deepEqual(variants.originalFaces, extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS }));
  assert.deepEqual(variants.designedFaces, extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  }));
  assert.equal(Object.isFrozen(variants), true);
  assert.equal(Object.isFrozen(variants.originalFaces), true);
  assert.equal(Object.isFrozen(variants.designedFaces), true);
  assert.throws(() => extractUrbanBlockFaceVariants(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: 1,
  }), TypeError);
});

test('production core forecourts remain backed by planned fixture geometry', () => {
  const original = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const designed = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  });
  const features = planUrbanBlockFurnishings(designed, { parcels: BUILDING_PARCELS });
  const selected = selectFurnishedEmptyBlockFaces(original, designed, features);
  const featureIds = new Set(features.map(feature => feature.id.slice(0, feature.id.lastIndexOf(':furnishing:'))));
  for (const face of selected) {
    const originalFace = original.find(candidate => candidate.id === face.id);
    if (originalFace?.parcelCount === 0 && ['building', 'vacant-land'].includes(originalFace.program)
        && face.program === 'forecourt') {
      assert.ok(featureIds.has(face.id), `${face.id} should receive actual furnishings before its program changes`);
    }
  }
  const civicForecourt = selected.find(candidate => candidate.id === 'urban-block-16019e32');
  assert.equal(Math.round(civicForecourt?.area ?? 0), 842,
    'the redesigned civic forecourt should preserve its measured area');
  assert.equal(civicForecourt?.program, 'forecourt');
  assert.equal(civicForecourt?.use, 'forecourt');
  assert.ok(civicForecourt?.plan.accessCount > 0, 'the civic forecourt should retain validated street access');
  assert.ok(featureIds.has(civicForecourt.id), 'the civic forecourt must have planned visible furnishings');
  assert.throws(() => selectFurnishedEmptyBlockFaces(null, [], []), TypeError);
});

test('large reachable empty faces with no safe fixtures retain a truthful ground-hardscape use', () => {
  const original = extractUrbanBlockFaces(dividedSquare, { minArea: 0 });
  const designed = extractUrbanBlockFaces(dividedSquare, { minArea: 0, designAccessibleEmptyFaces: true });
  assert.ok(original.every(face => face.area >= 1_000 && face.plan.accessCount > 0));
  assert.ok(designed.every(face => face.program === 'forecourt'));

  const selected = selectFurnishedEmptyBlockFaces(original, designed, []);
  assert.ok(selected.every(face => face.program === 'ground-hardscape'));
  assert.ok(selected.every(face => face.use === 'ground-hardscape'));
  for (const face of selected) {
    const authored = designed.find(candidate => candidate.id === face.id);
    assert.deepEqual(face.polygon, authored.polygon, 'hardscape must retain the authored block boundary');
    assert.deepEqual(face.plan.accessPoints, authored.plan.accessPoints, 'hardscape must retain validated access points');
    assert.equal(face.plan.accessRequiredMet, true);
    assert.equal(face.plan.buildingAreaTargetM2, 0);
    assert.equal(face.plan.openSpaceAreaTargetM2, face.area);
  }
});

test('accessible core faces without safe fixtures still receive a planned ground surface', () => {
  const narrow = [
    edge('south-small', [[0, 0], [100, 0]]),
    edge('east-small', [[100, 0], [100, 8]]),
    edge('north-small', [[100, 8], [0, 8]]),
    edge('west-small', [[0, 8], [0, 0]]),
  ];
  const original = extractUrbanBlockFaces(narrow, { minArea: 0 });
  const designed = extractUrbanBlockFaces(narrow, { minArea: 0, designAccessibleEmptyFaces: true });
  const selected = selectFurnishedEmptyBlockFaces(original, designed, []);
  assert.equal(designed[0].program, 'forecourt');
  assert.equal(Math.round(selected[0].area), 800);
  assert.equal(selected[0].program, 'ground-hardscape');
  assert.equal(selected[0].use, 'ground-hardscape');
});

test('face extraction rejects malformed parcel occupancy data', () => {
  assert.throws(() => extractUrbanBlockFaces(dividedSquare, {
    minArea: 0,
    parcels: [{ hub: 'downtown', center: [10], width: 12, depth: 9 }],
  }), TypeError);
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
  const useByProgram = Object.freeze({
    building: 'building', forecourt: 'forecourt', 'vacant-land': 'vacant-land',
    park: 'park', 'civic-plaza': 'civic', 'service-yard': 'service',
  });
  assert.ok(faces.every(face => face.use === useByProgram[face.program]),
    'each block program maps to a distinct renderer surface-use key');
  assert.deepEqual([...new Set(faces.map(face => face.use))].sort(),
    ['building', 'civic', 'forecourt', 'park', 'service', 'vacant-land']);

  const downtown = faces.filter(face => face.regionId === 'downtown');
  const civicPattern = /civic-roundabout|city-hall|civic-center/;
  const civicFronts = downtown.filter(face => civicPattern.test(face.boundaryRoadIds.join(' ')));
  const waterfrontFronts = downtown.filter(face => /waterfront|parkway|garden-quarter|civic-park/.test(face.boundaryRoadIds.join(' ')));
  assert.ok(civicFronts.some(face => ['civic-plaza', 'park'].includes(face.program)),
    'the City Hall/civic-roundabout area should have a deliberately programmed public face');
  assert.ok(waterfrontFronts.some(face => face.program === 'park'),
    'at least one waterfront edge should become a programmed park');
  assert.equal(downtown.filter(face => face.program === 'park').length, 3,
    'park space is reserved for three intentional Downtown faces instead of every face sharing a named road');
  assert.ok(downtown.some(face => face.program === 'building' && face.plan.buildingAreaTargetM2 > 0),
    'ordinary Downtown blocks need a usable building coverage target');

  const reviewedPoint = legacyToWorld(24, 18);
  const reviewedFace = downtown.find(face => pointInPolygon([reviewedPoint.x, reviewedPoint.z], face.polygon));
  assert.ok(reviewedFace, 'the reviewed (24,18) Downtown point should resolve to an authored face');
  assert.equal(reviewedFace.use, 'park', 'the roundabout/waterfront block should become a programmed park');
  assert.ok(reviewedFace.boundaryRoadIds.some(id => id.includes('civic-roundabout')),
    'the reviewed block should identify the roundabout boundary that calls for public use');

  const neon = faces.filter(face => face.regionId === 'neon-mile');
  assert.ok(neon.some(face => face.use === 'park'), 'Neon Mile marquee and garden edges should make pocket parks');
  assert.ok(neon.some(face => face.use === 'forecourt'), 'compact market and studio blocks should retain explicit forecourt use');
  assert.equal(neon.filter(face => face.program === 'park').length, 3,
    'Neon Mile should reserve a small, intentional share of faces for parks');
  assert.ok(neon.some(face => face.program === 'building' && face.plan.frontageRhythmM === 20),
    'the Neon Mile storefront rhythm should be available to ordinary building blocks');
  assert.ok(neon.filter(face => face.program === 'building').every(face => face.plan.accessRequiredMet),
    'every building-planned Neon Mile face must expose at least one road-side access target');

  const port = faces.filter(face => face.regionId === 'port-azure');
  assert.ok(port.length > 0 && port.every(face => face.use === 'service'),
    'Port Azure terminal blocks should read as working service yards');
});
