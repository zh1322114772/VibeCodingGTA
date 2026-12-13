import {
  MARQUEE_SQUARE_FACE_ID,
  planUrbanPublicAccessPaths,
} from './urban-public-surface.mjs';

// Fifteen metres gives the very broad square a human-scale walking loop and
// cross paths while leaving clear open areas for planting and gathering.
export const NEON_MILE_MARQUEE_PROMENADE_SPACING_M = 15;
export const NEON_MILE_MARQUEE_PROMENADE_WIDTH_M = 1.5;

const EPSILON = 1e-7;
const EMPTY_PROMENADE = Object.freeze({
  faceId: MARQUEE_SQUARE_FACE_ID,
  spacingM: NEON_MILE_MARQUEE_PROMENADE_SPACING_M,
  widthM: NEON_MILE_MARQUEE_PROMENADE_WIDTH_M,
  pathRoutes: Object.freeze([]),
  pathQuads: Object.freeze([]),
});

function pointKey(point) {
  return `${point[0].toFixed(2)}:${point[1].toFixed(2)}`;
}

function segmentKey(segment) {
  const endpoints = [pointKey(segment.a), pointKey(segment.b)].sort();
  return `${endpoints[0]}|${endpoints[1]}|${(segment.width ?? 0).toFixed(2)}`;
}

function quadKey(quad) {
  return quad.map(pointKey).sort().join('|');
}

function pointOnSegment(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared : 0;
  return t >= -EPSILON && t <= 1 + EPSILON
    && Math.abs(dx * (point[1] - a[1]) - dz * (point[0] - a[0]))
      <= EPSILON * Math.max(1, Math.sqrt(lengthSquared));
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if (pointOnSegment(point, a, b)) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function project(polygon, axisX, axisZ) {
  let min = Infinity, max = -Infinity;
  for (const point of polygon) {
    const value = point[0] * axisX + point[1] * axisZ;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}

function polygonsOverlap(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
      const firstRange = project(first, axisX, axisZ), secondRange = project(second, axisX, axisZ);
      if (firstRange.max < secondRange.min - EPSILON || secondRange.max < firstRange.min - EPSILON) return false;
    }
  }
  return true;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz);
}

function segmentsCross(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return orient(a, b, c) * orient(a, b, d) < -EPSILON
    && orient(c, d, a) * orient(c, d, b) < -EPSILON;
}

function segmentDistance(a, b, c, d) {
  if (segmentsCross(a, b, c, d)) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

function roadCorridors(face) {
  return face.boundarySegments.flatMap(segment => (segment.roads ?? []).map(road => ({
    a: segment.a,
    b: segment.b,
    clearance: (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8) + 0.15,
  })));
}

function footprintsAreClear(face, quads, parcels, featureFootprints) {
  const parcelFootprints = parcels.filter(parcel => parcel.hub === face.regionId).map(parcel => {
    const angle = parcel.rotation ?? 0, cosine = Math.cos(angle), sine = Math.sin(angle);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
      const localX = sx * parcel.width / 2, localZ = sz * parcel.depth / 2;
      return [parcel.center[0] + cosine * localX + sine * localZ,
        parcel.center[1] - sine * localX + cosine * localZ];
    });
  });
  const roads = roadCorridors(face);
  return quads.every(quad => quad.length === 4
    && quad.every(point => pointInPolygon(point, face.polygon))
    && !parcelFootprints.some(footprint => polygonsOverlap(quad, footprint))
    && !featureFootprints.some(footprint => polygonsOverlap(quad, footprint))
    && roads.every(road => quad.every((point, index) => segmentDistance(
      point, quad[(index + 1) % quad.length], road.a, road.b) >= road.clearance - 1e-5)));
}

function graphContainsAllFromBase(baseSegments, addedSegments) {
  if (!baseSegments.length || !addedSegments.length) return false;
  const neighbors = new Map();
  const addEdge = segment => {
    const a = pointKey(segment.a), b = pointKey(segment.b);
    neighbors.set(a, [...(neighbors.get(a) ?? []), b]);
    neighbors.set(b, [...(neighbors.get(b) ?? []), a]);
  };
  for (const segment of [...baseSegments, ...addedSegments]) addEdge(segment);
  const reachable = new Set(baseSegments.flatMap(segment => [pointKey(segment.a), pointKey(segment.b)]));
  const queue = [...reachable];
  for (let head = 0; head < queue.length; head += 1) {
    for (const next of neighbors.get(queue[head]) ?? []) {
      if (reachable.has(next)) continue;
      reachable.add(next);
      queue.push(next);
    }
  }
  return addedSegments.every(segment => reachable.has(pointKey(segment.a)) && reachable.has(pointKey(segment.b)));
}

/**
 * Plan only the added Marquee Square promenade geometry. Existing furnishings
 * are passed to the shared route planner as collision obstacles and are never
 * modified. The returned arrays contain only geometry beyond the current
 * sidewalk-connected access paths, so a caller can append them to that plan.
 */
export function planNeonMileMarqueePromenade(face, { parcels = [], features = [] } = {}) {
  if (!face || !Array.isArray(face.polygon) || !Array.isArray(parcels) || !Array.isArray(features)) {
    throw new TypeError('Marquee promenade planning needs a face, parcels, and feature plans');
  }
  if (face.id !== MARQUEE_SQUARE_FACE_ID) return EMPTY_PROMENADE;

  const faceFeatures = features.filter(feature => feature?.id?.startsWith(`${face.id}:furnishing:`));
  // Fail closed if a caller supplies a partial fixture plan; otherwise the
  // resulting corridor could occupy a location reserved by an omitted item.
  if (faceFeatures.length !== 55) return EMPTY_PROMENADE;
  if (faceFeatures.some(feature => !Array.isArray(feature.footprint) || feature.footprint.length < 3
      || feature.footprint.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)))) {
    throw new TypeError('Marquee furnishings need valid collision footprints');
  }
  const featureFootprints = faceFeatures.map(feature => feature.footprint);
  const base = planUrbanPublicAccessPaths(face, { parcels });
  const expanded = planUrbanPublicAccessPaths(face, {
    parcels,
    interiorSpacing: NEON_MILE_MARQUEE_PROMENADE_SPACING_M,
    interiorPathWidth: NEON_MILE_MARQUEE_PROMENADE_WIDTH_M,
    obstacles: featureFootprints,
  });

  // Do not ship a prototype that silently reroutes or removes the existing
  // street entrances. Those remain owned by the current public-path plan.
  if (JSON.stringify(expanded.routes) !== JSON.stringify(base.routes)) return EMPTY_PROMENADE;
  const baseSegmentKeys = new Set(base.networkSegments.map(segmentKey));
  const segments = expanded.networkSegments.filter(segment => !baseSegmentKeys.has(segmentKey(segment)));
  const baseQuadKeys = new Set(base.quads.map(quadKey));
  const quads = expanded.quads.filter(quad => !baseQuadKeys.has(quadKey(quad)));
  if (!segments.length || !quads.length
      || !graphContainsAllFromBase(base.networkSegments, segments)
      || !footprintsAreClear(face, quads, parcels, featureFootprints)) return EMPTY_PROMENADE;

  const pathRoutes = Object.freeze(segments.map((segment, index) => Object.freeze({
    id: `${face.id}:promenade:${index}`,
    role: 'interior-promenade',
    roadId: null,
    width: segment.width,
    hub: Object.freeze([...segment.a]),
    points: Object.freeze([Object.freeze([...segment.a]), Object.freeze([...segment.b])]),
  })));
  return Object.freeze({
    faceId: face.id,
    spacingM: NEON_MILE_MARQUEE_PROMENADE_SPACING_M,
    widthM: NEON_MILE_MARQUEE_PROMENADE_WIDTH_M,
    pathRoutes,
    pathQuads: Object.freeze(quads),
  });
}
