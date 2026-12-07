const CROSSWALK_DUPLICATE_DISTANCE = 8;
const CROSSING_ROAD_CLEARANCE = 9;
const SPATIAL_BUCKET_SIZE = 32;
const CROSSWALK_STRIPE_SPACING = 0.92;
const CROSSWALK_STRIPE_HALF_WIDTH = 0.27;

/** Evenly place crosswalk stripe centers so their ends meet, but never pass, the curb edges. */
export function crosswalkStripeOffsets(roadHalfWidth, {
  spacing = CROSSWALK_STRIPE_SPACING,
  stripeHalfWidth = CROSSWALK_STRIPE_HALF_WIDTH,
  minimumCount = 4,
} = {}) {
  if (!Number.isFinite(roadHalfWidth) || roadHalfWidth <= 0
      || !Number.isFinite(spacing) || spacing <= 0
      || !Number.isFinite(stripeHalfWidth) || stripeHalfWidth < 0
      || !Number.isSafeInteger(minimumCount) || minimumCount < 1
      || roadHalfWidth < stripeHalfWidth) {
    throw new RangeError('Crosswalk stripe layout needs positive road width and valid stripe dimensions');
  }
  const count = Math.max(minimumCount, Math.ceil((roadHalfWidth - stripeHalfWidth) / spacing));
  const step = (roadHalfWidth - stripeHalfWidth) / count;
  return Object.freeze(Array.from({ length: count * 2 + 1 }, (_, index) => (index - count) * step));
}

function cellKey(x, z, size) {
  return `${Math.floor(x / size)}:${Math.floor(z / size)}`;
}

function buildRoadSegments(roads) {
  const segments = [];
  const lengths = new Map();
  const segmentsByRoad = new Map();

  for (const road of roads) {
    let distance = 0;
    const roadSegments = [];
    for (let i = 1; i < road.points.length; i++) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length) {
        const segment = { road, ax, az, dx, dz, length, start: distance };
        segments.push(segment);
        roadSegments.push(segment);
      }
      distance += length;
    }
    lengths.set(road.id, distance);
    segmentsByRoad.set(road, roadSegments);
  }

  return { segments, lengths, segmentsByRoad };
}

function buildClearanceIndex(segments) {
  const cells = new Map();
  for (const segment of segments) {
    const minX = Math.floor((Math.min(segment.ax, segment.ax + segment.dx) - CROSSING_ROAD_CLEARANCE) / SPATIAL_BUCKET_SIZE);
    const maxX = Math.floor((Math.max(segment.ax, segment.ax + segment.dx) + CROSSING_ROAD_CLEARANCE) / SPATIAL_BUCKET_SIZE);
    const minZ = Math.floor((Math.min(segment.az, segment.az + segment.dz) - CROSSING_ROAD_CLEARANCE) / SPATIAL_BUCKET_SIZE);
    const maxZ = Math.floor((Math.max(segment.az, segment.az + segment.dz) + CROSSING_ROAD_CLEARANCE) / SPATIAL_BUCKET_SIZE);
    for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
      const key = `${x}:${z}`;
      const bucket = cells.get(key) || [];
      bucket.push(segment);
      cells.set(key, bucket);
    }
  }
  return cells;
}

function findSegmentAtDistance(roadSegments, distance) {
  let low = 0, high = roadSegments.length;
  // Find the first segment whose end reaches this distance. At shared
  // vertices, this deliberately keeps the old behavior of choosing the
  // segment that appeared first in the source polyline.
  while (low < high) {
    const middle = (low + high) >> 1;
    const segment = roadSegments[middle];
    if (segment.start + segment.length < distance) low = middle + 1;
    else high = middle;
  }
  const segment = roadSegments[low];
  return segment && distance >= segment.start && distance <= segment.start + segment.length
    ? segment
    : null;
}

function hasNearbyCrosswalk(cells, candidate) {
  const cellX = Math.floor(candidate.x / CROSSWALK_DUPLICATE_DISTANCE);
  const cellZ = Math.floor(candidate.z / CROSSWALK_DUPLICATE_DISTANCE);
  for (let x = cellX - 1; x <= cellX + 1; x++) for (let z = cellZ - 1; z <= cellZ + 1; z++) {
    for (const other of cells.get(`${x}:${z}`) || []) {
      if (Math.hypot(other.x - candidate.x, other.z - candidate.z) < CROSSWALK_DUPLICATE_DISTANCE) return true;
    }
  }
  return false;
}

function isBlockedByOtherRoad(clearanceIndex, candidate) {
  const bucket = clearanceIndex.get(cellKey(candidate.x, candidate.z, SPATIAL_BUCKET_SIZE)) || [];
  for (const segment of bucket) {
    if (segment.road.id === candidate.roadId || segment.road.bridge) continue;
    const t = Math.max(0, Math.min(1,
      ((candidate.x - segment.ax) * segment.dx + (candidate.z - segment.az) * segment.dz)
      / (segment.length * segment.length)));
    if (Math.hypot(candidate.x - segment.ax - t * segment.dx,
      candidate.z - segment.az - t * segment.dz) < CROSSING_ROAD_CLEARANCE) return true;
  }
  return false;
}

function collectApproach(candidates, segment, fraction, lengths, segmentsByRoad) {
  const along = segment.start + fraction * segment.length;
  const roadLength = lengths.get(segment.road.id);
  const roadSegments = segmentsByRoad.get(segment.road);
  for (const sign of [-1, 1]) {
    const target = along + sign * 14;
    if (target < 2 || target > roadLength - 2) continue;
    const part = findSegmentAtDistance(roadSegments, target);
    if (!part) continue;
    const t = (target - part.start) / part.length;
    candidates.push({ roadId: part.road.id, x: part.ax + t * part.dx, z: part.az + t * part.dz,
      dx: part.dx / part.length, dz: part.dz / part.length });
  }
}

function filterCrosswalkCandidates(candidates, clearanceIndex) {
  const result = [];
  const acceptedByCell = new Map();
  for (const candidate of candidates) {
    if (hasNearbyCrosswalk(acceptedByCell, candidate) || isBlockedByOtherRoad(clearanceIndex, candidate)) continue;
    const key = cellKey(candidate.x, candidate.z, CROSSWALK_DUPLICATE_DISTANCE);
    const bucket = acceptedByCell.get(key) || [];
    bucket.push(candidate);
    acceptedByCell.set(key, bucket);
    result.push(candidate);
  }
  return result;
}

/**
 * Build crosswalk approaches for multiple road families in a single
 * intersection pass. The spatial indexes only remove impossible comparisons;
 * emitted crossings retain the source road order, positions and clearances.
 */
export function createCrosswalksForPrefixes(roads, prefixes) {
  if (!Array.isArray(roads) || !Array.isArray(prefixes)
    || prefixes.some(prefix => typeof prefix !== 'string')) {
    throw new TypeError('Crosswalk planning needs roads and string prefixes');
  }

  const uniquePrefixes = [...new Set(prefixes)];
  const { segments, lengths, segmentsByRoad } = buildRoadSegments(roads);
  const clearanceIndex = buildClearanceIndex(segments);
  const candidatesByPrefix = new Map(uniquePrefixes.map(prefix => [prefix, []]));
  const targetPrefixesByRoad = new Map(roads.map(road => [road,
    uniquePrefixes.filter(prefix => road.id.startsWith(prefix))]));

  for (let i = 0; i < segments.length; i++) {
    const a = segments[i], aPrefixes = targetPrefixesByRoad.get(a.road) || [];
    if (!aPrefixes.length || a.road.bridge) {
      // A non-target segment can still intersect a target segment, so only
      // skip it when no requested road family can use it as an approach.
      if (a.road.bridge) continue;
    }
    for (let j = i + 1; j < segments.length; j++) {
      const b = segments[j], bPrefixes = targetPrefixesByRoad.get(b.road) || [];
      if (a.road === b.road || a.road.bridge || b.road.bridge || (!aPrefixes.length && !bPrefixes.length)) continue;
      const cross = a.dx * b.dz - a.dz * b.dx;
      if (Math.abs(cross) < a.length * b.length * .35) continue;
      const ox = b.ax - a.ax, oz = b.az - a.az;
      const t = (ox * b.dz - oz * b.dx) / cross, u = (ox * a.dz - oz * a.dx) / cross;
      if (t < -1e-8 || t > 1 + 1e-8 || u < -1e-8 || u > 1 + 1e-8) continue;
      for (const prefix of aPrefixes) collectApproach(candidatesByPrefix.get(prefix), a, t, lengths, segmentsByRoad);
      for (const prefix of bPrefixes) collectApproach(candidatesByPrefix.get(prefix), b, u, lengths, segmentsByRoad);
    }
  }

  return new Map(uniquePrefixes.map(prefix => [prefix,
    filterCrosswalkCandidates(candidatesByPrefix.get(prefix), clearanceIndex)]));
}

// Place crossings on approaches to same-grade road intersections. Distances
// are measured along the polyline, so a bend does not break an approach.
export function createCrosswalks(roads, prefix = 'local-westbrook-') {
  return createCrosswalksForPrefixes(roads, [prefix]).get(prefix);
}
