import test from 'node:test';
import assert from 'node:assert/strict';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanA13FaceLayout } from '../src/world/urban-a13-face-layout.mjs';
import {
  MARQUEE_SQUARE_FACE_ID,
  planUrbanPublicAccessPaths,
} from '../src/world/urban-public-surface.mjs';
import {
  NEON_MILE_MARQUEE_PROMENADE_SPACING_M,
  NEON_MILE_MARQUEE_PROMENADE_WIDTH_M,
  planNeonMileMarqueePromenade,
} from '../src/world/neon-mile-marquee-promenade.mjs';

const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
const marquee = faces.find(face => face.id === MARQUEE_SQUARE_FACE_ID);
const basePaths = planUrbanPublicAccessPaths(marquee, { parcels: BUILDING_PARCELS });
const furnishings = planUrbanBlockFurnishings([marquee], {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  maxFeaturesPerFace: 128,
  includeOccupiedResiduals: true,
  pathPlansByFace: new Map([[marquee.id, basePaths]]),
});

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    const cross = (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]);
    const dot = (point[0] - a[0]) * (point[0] - b[0]) + (point[1] - a[1]) * (point[1] - b[1]);
    if (Math.abs(cross) < 1e-6 && dot <= 1e-6) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function polygonsOverlap(first, second) {
  for (const polygon of [first, second]) for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index], b = polygon[(index + 1) % polygon.length];
    const axis = [-(b[1] - a[1]), b[0] - a[0]];
    const projection = points => points.map(point => point[0] * axis[0] + point[1] * axis[1]);
    const firstRange = projection(first), secondRange = projection(second);
    if (Math.max(...firstRange) < Math.min(...secondRange) - 1e-7
        || Math.max(...secondRange) < Math.min(...firstRange) - 1e-7) return false;
  }
  return true;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1,
    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz);
}

function segmentsCross(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return orient(a, b, c) * orient(a, b, d) < -1e-8 && orient(c, d, a) * orient(c, d, b) < -1e-8;
}

function segmentDistance(a, b, c, d) {
  if (segmentsCross(a, b, c, d)) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

function parcelFootprint(parcel) {
  const angle = parcel.rotation ?? 0, cosine = Math.cos(angle), sine = Math.sin(angle);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * parcel.width / 2, z = sz * parcel.depth / 2;
    return [parcel.center[0] + cosine * x + sine * z, parcel.center[1] - sine * x + cosine * z];
  });
}

function segmentKey(segment) {
  const endpoints = [`${segment.a[0].toFixed(2)}:${segment.a[1].toFixed(2)}`,
    `${segment.b[0].toFixed(2)}:${segment.b[1].toFixed(2)}`].sort();
  return endpoints.join('|');
}

function allSegmentsConnectedToBase(baseSegments, addedSegments) {
  const neighbors = new Map();
  for (const segment of [...baseSegments, ...addedSegments]) {
    const a = `${segment.a[0].toFixed(2)}:${segment.a[1].toFixed(2)}`;
    const b = `${segment.b[0].toFixed(2)}:${segment.b[1].toFixed(2)}`;
    neighbors.set(a, [...(neighbors.get(a) ?? []), b]);
    neighbors.set(b, [...(neighbors.get(b) ?? []), a]);
  }
  const reachable = new Set(baseSegments.flatMap(segment => [
    `${segment.a[0].toFixed(2)}:${segment.a[1].toFixed(2)}`,
    `${segment.b[0].toFixed(2)}:${segment.b[1].toFixed(2)}`,
  ]));
  const queue = [...reachable];
  for (let head = 0; head < queue.length; head += 1) for (const next of neighbors.get(queue[head]) ?? []) {
    if (reachable.has(next)) continue;
    reachable.add(next);
    queue.push(next);
  }
  return addedSegments.every(segment => reachable.has(`${segment.a[0].toFixed(2)}:${segment.a[1].toFixed(2)}`)
    && reachable.has(`${segment.b[0].toFixed(2)}:${segment.b[1].toFixed(2)}`));
}

function routeSegments(routes) {
  return routes.map(route => ({ a: route.points[0], b: route.points[1], width: route.width }));
}

function withPromenade(basePlan, promenade) {
  const promenadeSegments = promenade.pathRoutes.map(route => ({
    id: route.id,
    a: route.points[0],
    b: route.points.at(-1),
    width: route.width,
  }));
  return {
    ...basePlan,
    connectorRoutes: [...(basePlan.connectorRoutes ?? []), ...promenade.pathRoutes],
    networkSegments: [...(basePlan.networkSegments ?? []), ...promenadeSegments],
    quads: [...(basePlan.quads ?? []), ...promenade.pathQuads],
  };
}

test('Marquee Square gets denser deterministic paths connected to both street approaches', () => {
  const featuresBefore = structuredClone(furnishings);
  const first = planNeonMileMarqueePromenade(marquee, { parcels: BUILDING_PARCELS, features: furnishings });
  const second = planNeonMileMarqueePromenade(marquee, { parcels: BUILDING_PARCELS, features: furnishings });

  assert.deepEqual(first, second, 'the additional promenade stays deterministic');
  assert.equal(first.faceId, MARQUEE_SQUARE_FACE_ID);
  assert.equal(first.spacingM, 15);
  assert.equal(first.widthM, 1.5);
  assert.ok(first.pathRoutes.length >= 110,
    `expected denser plaza circulation, got ${first.pathRoutes.length} route records`);
  assert.ok(first.pathQuads.length >= 200,
    `expected connected paths to break up the broad square, got ${first.pathQuads.length} quads`);
  assert.ok(first.pathRoutes.every(route => route.id && route.role === 'interior-promenade'
    && route.width === NEON_MILE_MARQUEE_PROMENADE_WIDTH_M && route.points.length === 2),
  'additional path routes expose the same points/ID/width metadata shape as existing public routes');
  assert.ok(first.pathQuads.every(quad => quad.length === 4));
  assert.ok(allSegmentsConnectedToBase(basePaths.networkSegments, routeSegments(first.pathRoutes)),
    'every added route edge connects to the existing sidewalk-access graph');
  assert.deepEqual(furnishings, featuresBefore, 'path planning leaves all 55 existing features unchanged');
  assert.equal(furnishings.length, 55);
});

test('every added Marquee promenade corridor clears face, parcels, road pavement, and fixtures', () => {
  const promenade = planNeonMileMarqueePromenade(marquee, { parcels: BUILDING_PARCELS, features: furnishings });
  const parcelFootprints = BUILDING_PARCELS.filter(parcel => parcel.hub === marquee.regionId).map(parcelFootprint);
  const featureFootprints = furnishings.map(feature => feature.footprint);
  const roads = marquee.boundarySegments.flatMap(segment => segment.roads.map(road => ({
    a: segment.a,
    b: segment.b,
    clearance: road.pavedWidthM / 2 + 0.15,
  })));

  for (const quad of promenade.pathQuads) {
    assert.ok(quad.every(point => pointInPolygon(point, marquee.polygon)), 'quad remains inside the rendered face');
    assert.ok(parcelFootprints.every(footprint => !polygonsOverlap(quad, footprint)), 'quad clears building lots');
    assert.ok(featureFootprints.every(footprint => !polygonsOverlap(quad, footprint)), 'quad preserves planted/seating fixtures');
    for (const road of roads) for (let index = 0; index < quad.length; index += 1) {
      assert.ok(segmentDistance(quad[index], quad[(index + 1) % quad.length], road.a, road.b)
        >= road.clearance - 1e-5, 'quad clears the road pavement corridor');
    }
  }
});

test('Marquee-only prototype returns no geometry for any other face', () => {
  const otherFace = faces.find(face => face.regionId === 'neon-mile' && face.id !== MARQUEE_SQUARE_FACE_ID);
  const result = planNeonMileMarqueePromenade(otherFace, { parcels: BUILDING_PARCELS, features: furnishings });
  assert.deepEqual(result.pathRoutes, []);
  assert.deepEqual(result.pathQuads, []);
});

test('Marquee prototype fails closed when the complete fixture obstacle plan is missing', () => {
  const result = planNeonMileMarqueePromenade(marquee, { parcels: BUILDING_PARCELS, features: furnishings.slice(0, -1) });
  assert.deepEqual(result.pathRoutes, []);
  assert.deepEqual(result.pathQuads, []);
});

test('Marquee promenade keeps the existing access routes byte-for-byte stable', () => {
  const expanded = planUrbanPublicAccessPaths(marquee, {
    parcels: BUILDING_PARCELS,
    interiorSpacing: NEON_MILE_MARQUEE_PROMENADE_SPACING_M,
    interiorPathWidth: NEON_MILE_MARQUEE_PROMENADE_WIDTH_M,
    obstacles: furnishings.map(feature => feature.footprint),
  });
  assert.deepEqual(expanded.routes, basePaths.routes);
  assert.equal(new Set(basePaths.networkSegments.map(segmentKey)).size, basePaths.networkSegments.length);
});

test('Marquee A13 planting runs after its fixture-aware promenade and preserves existing fixtures', () => {
  const promenade = planNeonMileMarqueePromenade(marquee, { parcels: BUILDING_PARCELS, features: furnishings });
  const layout = planUrbanA13FaceLayout(marquee, withPromenade(basePaths, promenade), furnishings);
  const addedBeds = layout.addedFeatures.filter(feature => feature.kind === 'landscapeBed');
  const addedFlowers = layout.addedFeatures.filter(feature => feature.kind === 'flowerCluster');

  assert.equal(layout.pathPlan.connectorRoutes.filter(route => route.role === 'interior-promenade').length,
    promenade.pathRoutes.length, 'the common A13 pass keeps the fixture-aware promenade routes');
  assert.ok(addedBeds.length >= 30, `expected substantial plaza beds after path routing, got ${addedBeds.length}`);
  assert.ok(addedFlowers.length >= 10, `expected layered low planting after path routing, got ${addedFlowers.length}`);
  assert.ok(layout.pathPlan.landscapeQuads.length > 0, 'the full public-space pass retains its meadow surface');
  assert.deepEqual(layout.faceFeatures.slice(0, furnishings.length), furnishings,
    'the A13 pass leaves all established trees, raised beds, benches, and lamps unchanged');
});
