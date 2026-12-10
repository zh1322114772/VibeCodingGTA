const EPSILON = 1e-8;
const MAX_QUADS = 20_000;
const MAX_FEATURE_POLYGONS = 20_000;
const GROUNDCOVER_PATCH_RADIUS_M = 4.8;
const FLOWER_CLUSTER_LOCAL_BOUNDS = Object.freeze({ minX: -.8, maxX: .784, minZ: -.64, maxZ: .676 });

function validPolygon(polygon) {
  return Array.isArray(polygon) && polygon.length >= 3 && polygon.length <= 256
    && polygon.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite));
}

function polygonBounds(polygon) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of polygon) {
    minX = Math.min(minX, x); minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x); maxZ = Math.max(maxZ, z);
  }
  return { minX, minZ, maxX, maxZ };
}

function boundsOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

function pointOnSegment(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared : 0;
  return t >= -EPSILON && t <= 1 + EPSILON
    && Math.abs(dx * (point[1] - a[1]) - dz * (point[0] - a[0])) <= 1e-7 * Math.max(1, Math.sqrt(lengthSquared));
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[j], b = polygon[i];
    if (pointOnSegment(point, a, b)) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function segmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function polygonClearance(point, polygon) {
  if (pointInPolygon(point, polygon)) return 0;
  let distance = Infinity;
  for (let i = 0; i < polygon.length; i += 1) {
    distance = Math.min(distance, segmentDistance(point, polygon[i], polygon[(i + 1) % polygon.length]));
  }
  return distance;
}

function createPolygonIndex(polygons, bucketSize = 24, padding = 0) {
  const buckets = new Map();
  for (const polygon of polygons) {
    const bounds = polygonBounds(polygon), entry = { polygon, bounds };
    const minX = Math.floor((bounds.minX - padding) / bucketSize), maxX = Math.floor((bounds.maxX + padding) / bucketSize);
    const minZ = Math.floor((bounds.minZ - padding) / bucketSize), maxZ = Math.floor((bounds.maxZ + padding) / bucketSize);
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      const key = `${x}:${z}`, bucket = buckets.get(key) ?? [];
      bucket.push(entry);
      buckets.set(key, bucket);
    }
  }
  return (boundsOrPoint, radius = 0) => {
    const bounds = Array.isArray(boundsOrPoint)
      ? { minX: boundsOrPoint[0] - radius, minZ: boundsOrPoint[1] - radius,
        maxX: boundsOrPoint[0] + radius, maxZ: boundsOrPoint[1] + radius }
      : boundsOrPoint;
    const minX = Math.floor(bounds.minX / bucketSize), maxX = Math.floor(bounds.maxX / bucketSize);
    const minZ = Math.floor(bounds.minZ / bucketSize), maxZ = Math.floor(bounds.maxZ / bucketSize);
    const entries = new Set();
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      for (const entry of buckets.get(`${x}:${z}`) ?? []) entries.add(entry);
    }
    return [...entries].filter(({ bounds: candidate }) => bounds.minX <= candidate.maxX + padding
      && bounds.maxX >= candidate.minX - padding && bounds.minZ <= candidate.maxZ + padding
      && bounds.maxZ >= candidate.minZ - padding);
  };
}

function createCoverIndex(quads, bucketSize = 8) {
  const buckets = new Map();
  for (const quad of quads) {
    const { bounds } = quad;
    const minX = Math.floor(bounds.minX / bucketSize), maxX = Math.floor(bounds.maxX / bucketSize);
    const minZ = Math.floor(bounds.minZ / bucketSize), maxZ = Math.floor(bounds.maxZ / bucketSize);
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      const key = `${x}:${z}`, bucket = buckets.get(key) ?? [];
      bucket.push(quad);
      buckets.set(key, bucket);
    }
  }
  const queryBounds = bounds => {
    const minX = Math.floor(bounds.minX / bucketSize), maxX = Math.floor(bounds.maxX / bucketSize);
    const minZ = Math.floor(bounds.minZ / bucketSize), maxZ = Math.floor(bounds.maxZ / bucketSize);
    const candidates = new Set();
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      for (const quad of buckets.get(`${x}:${z}`) ?? []) candidates.add(quad);
    }
    return [...candidates].filter(quad => bounds.minX <= quad.bounds.maxX && bounds.maxX >= quad.bounds.minX
      && bounds.minZ <= quad.bounds.maxZ && bounds.maxZ >= quad.bounds.minZ);
  };
  return { queryBounds, at: point => queryBounds({ minX: point[0], minZ: point[1], maxX: point[0], maxZ: point[1] })
    .filter(quad => pointInPolygon(point, quad.polygon)) };
}

function hashString(value) {
  let hash = 2166136261;
  for (const character of String(value)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return hash || 1;
}

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 0x100000000;
  };
}

function featurePolygon(feature) {
  if (validPolygon(feature?.footprint)) return feature.footprint;
  const x = feature?.position?.x ?? feature?.x, z = feature?.position?.z ?? feature?.z;
  const width = feature?.width, depth = feature?.depth, rotation = feature?.rotation ?? 0;
  if (![x, z, width, depth, rotation].every(Number.isFinite) || width <= 0 || depth <= 0) return null;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const dx = sx * width / 2, dz = sz * depth / 2;
    return [x + cosine * dx + sine * dz, z - sine * dx + cosine * dz];
  });
}

function plantingObstaclePolygon(feature) {
  if (Array.isArray(feature)) return feature;
  if (feature?.kind === 'tree' && feature.position
      && Number.isFinite(feature.position.x) && Number.isFinite(feature.position.z)) {
    // Tree furnishing width describes its canopy. Ground planting only needs
    // clearance from the visible trunk/collision footprint, so retain the
    // blocker while using the renderer's 0.72 m trunk bound.
    return featurePolygon({ ...feature, footprint: null, width: .72, depth: .72 });
  }
  return featurePolygon(feature);
}

function polygonArea(polygon) {
  return Math.abs(polygon.reduce((sum, point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0)) / 2;
}

function triangleArea(a, b, c) {
  return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
}

function cross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function pointInTriangle(point, a, b, c, orientation) {
  const ab = cross(a, b, point) * orientation, bc = cross(b, c, point) * orientation;
  const ca = cross(c, a, point) * orientation;
  return ab >= -EPSILON && bc >= -EPSILON && ca >= -EPSILON;
}

function triangulate(polygon) {
  const orientation = polygonArea(polygon) > 0
    ? Math.sign(polygon.reduce((sum, point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0)) : 1;
  const remaining = polygon.map((_, index) => index), triangles = [];
  let guard = polygon.length * polygon.length;
  while (remaining.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let index = 0; index < remaining.length; index += 1) {
      const previous = remaining[(index + remaining.length - 1) % remaining.length];
      const current = remaining[index], next = remaining[(index + 1) % remaining.length];
      const a = polygon[previous], b = polygon[current], c = polygon[next];
      if (cross(a, b, c) * orientation <= EPSILON) continue;
      let containsVertex = false;
      for (const other of remaining) {
        if (other !== previous && other !== current && other !== next
            && pointInTriangle(polygon[other], a, b, c, orientation)) {
          containsVertex = true;
          break;
        }
      }
      if (containsVertex) continue;
      const area = triangleArea(a, b, c);
      if (area > EPSILON) triangles.push({ a, b, c, area });
      remaining.splice(index, 1);
      clipped = true;
      break;
    }
    if (!clipped) return [];
  }
  if (remaining.length === 3) {
    const [a, b, c] = remaining.map(index => polygon[index]), area = triangleArea(a, b, c);
    if (area > EPSILON) triangles.push({ a, b, c, area });
  }
  return triangles;
}

function samplePolygonPoint(quad, random) {
  const target = random() * quad.area;
  let triangle = quad.triangles.at(-1);
  for (const candidate of quad.triangles) {
    if (target <= candidate.cumulativeArea) {
      triangle = candidate;
      break;
    }
  }
  const root = Math.sqrt(random()), along = random();
  return [
    (1 - root) * triangle.a[0] + root * (1 - along) * triangle.b[0] + root * along * triangle.c[0],
    (1 - root) * triangle.a[1] + root * (1 - along) * triangle.b[1] + root * along * triangle.c[1],
  ];
}

function rotatedFootprint(center, rotation, { halfWidth, halfDepth, offsetX = 0, offsetZ = 0 }) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const adjustedCenter = [center[0] + cosine * offsetX + sine * offsetZ,
    center[1] - sine * offsetX + cosine * offsetZ];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [
    adjustedCenter[0] + cosine * sx * halfWidth + sine * sz * halfDepth,
    adjustedCenter[1] - sine * sx * halfWidth + cosine * sz * halfDepth,
  ]);
}

function flowerClusterFootprint(center, rotation, edgeClearance = 0) {
  const { minX, maxX, minZ, maxZ } = FLOWER_CLUSTER_LOCAL_BOUNDS;
  return rotatedFootprint(center, rotation, {
    halfWidth: (maxX - minX) / 2 + edgeClearance,
    halfDepth: (maxZ - minZ) / 2 + edgeClearance,
    offsetX: (minX + maxX) / 2,
    offsetZ: (minZ + maxZ) / 2,
  });
}

function segmentIntersectionParameters(a, b, c, d) {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1];
  const denominator = rx * sz - rz * sx;
  const qx = c[0] - a[0], qz = c[1] - a[1];
  if (Math.abs(denominator) <= EPSILON) {
    if (Math.abs(qx * rz - qz * rx) > EPSILON) return [];
    const lengthSquared = rx * rx + rz * rz;
    if (lengthSquared <= EPSILON) return [];
    const first = (qx * rx + qz * rz) / lengthSquared;
    const second = first + (sx * rx + sz * rz) / lengthSquared;
    const low = Math.max(0, Math.min(first, second)), high = Math.min(1, Math.max(first, second));
    return low <= high + EPSILON ? [Math.max(0, low), Math.min(1, high)] : [];
  }
  const t = (qx * sz - qz * sx) / denominator, u = (qx * rz - qz * rx) / denominator;
  return t >= -EPSILON && t <= 1 + EPSILON && u >= -EPSILON && u <= 1 + EPSILON
    ? [Math.max(0, Math.min(1, t))] : [];
}

function polygonContainsUnion(footprint, coverIndex) {
  const bounds = polygonBounds(footprint), cover = coverIndex.queryBounds(bounds);
  let coveredArea = 0;
  for (const quad of cover) {
    for (const triangle of quad.triangles) {
      if (!boundsOverlap(bounds, triangle.bounds)) continue;
      const clipped = clipConvexPolygon(footprint, triangle.points);
      if (clipped.length >= 3) coveredArea += polygonArea(clipped);
    }
  }
  // The meadow planner emits disjoint mask cells (shared boundaries have zero
  // area), so summed triangle intersections equal the union area. Comparing
  // area rather than testing every mask edge preserves full footprint
  // containment while staying bounded for thousands of 2 m cells.
  return coveredArea >= polygonArea(footprint) - 1e-6;
}

function clipConvexPolygon(subject, clip) {
  let output = subject;
  const orientation = Math.sign(clip.reduce((sum, point, index) => {
    const next = clip[(index + 1) % clip.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0)) || 1;
  for (let edge = 0; edge < clip.length && output.length; edge += 1) {
    const a = clip[edge], b = clip[(edge + 1) % clip.length], input = output;
    output = [];
    let previous = input.at(-1), previousSide = cross(a, b, previous) * orientation;
    for (const current of input) {
      const currentSide = cross(a, b, current) * orientation;
      if (currentSide >= -EPSILON) {
        if (previousSide < -EPSILON) output.push(lineIntersection(previous, current, a, b));
        output.push(current);
      } else if (previousSide >= -EPSILON) output.push(lineIntersection(previous, current, a, b));
      previous = current;
      previousSide = currentSide;
    }
  }
  return output;
}

function lineIntersection(a, b, c, d) {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1];
  const denominator = rx * sz - rz * sx;
  if (Math.abs(denominator) <= EPSILON) return b;
  const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / denominator;
  return [a[0] + rx * t, a[1] + rz * t];
}

function segmentsIntersect(a, b, c, d) {
  const values = [cross(a, b, c), cross(a, b, d), cross(c, d, a), cross(c, d, b)];
  if (values[0] * values[1] < -EPSILON && values[2] * values[3] < -EPSILON) return true;
  return pointOnSegment(c, a, b) || pointOnSegment(d, a, b) || pointOnSegment(a, c, d) || pointOnSegment(b, c, d);
}

function polygonsOverlap(a, b) {
  for (let first = 0; first < a.length; first += 1) for (let second = 0; second < b.length; second += 1) {
    if (segmentsIntersect(a[first], a[(first + 1) % a.length], b[second], b[(second + 1) % b.length])) return true;
  }
  return pointInPolygon(a[0], b) || pointInPolygon(b[0], a);
}

function polygonToPolygonClearance(a, b) {
  if (polygonsOverlap(a, b)) return 0;
  let distance = Infinity;
  for (const point of a) distance = Math.min(distance, polygonClearance(point, b));
  for (const point of b) distance = Math.min(distance, polygonClearance(point, a));
  return distance;
}

function quadCenterAndArea(quad, index = 0) {
  const polygon = quad?.points;
  if (!validPolygon(polygon)) return null;
  const bounds = polygonBounds(polygon);
  const triangles = triangulate(polygon), area = triangles.reduce((sum, triangle) => sum + triangle.area, 0);
  let cumulativeArea = 0;
  for (const triangle of triangles) {
    cumulativeArea += triangle.area;
    triangle.cumulativeArea = cumulativeArea;
    triangle.points = [triangle.a, triangle.b, triangle.c];
    triangle.bounds = polygonBounds(triangle.points);
  }
  if (area <= EPSILON) return null;
  return { polygon, bounds, area, triangles, index, center: [(bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2] };
}

/**
 * Plans deterministic flower-cluster sites wholly inside the A13 meadow mask.
 * Sites are sparse, lightly jittered and grouped by the meadow patches that
 * contain them. `existingFeatures` may be furnishing records or polygons.
 */
export function planUrbanA13GroundcoverClusters(faceId, meadowQuads, {
  existingFeatures = [],
  maxSites = 400,
  targetAreaPerSite = 80,
  minSpacing = 2.8,
  edgeClearance = .15,
  obstacleClearance = 1.4,
  seed = faceId,
} = {}) {
  if (typeof faceId !== 'string' || !faceId || !Array.isArray(meadowQuads) || meadowQuads.length > MAX_QUADS
      || !Array.isArray(existingFeatures) || existingFeatures.length > MAX_FEATURE_POLYGONS
      || existingFeatures.some(feature => !validPolygon(Array.isArray(feature) ? feature : featurePolygon(feature)))
      || meadowQuads.some(quad => !quadCenterAndArea(quad))
      || !Number.isInteger(maxSites) || maxSites < 0 || maxSites > 2_000
      || !Number.isFinite(targetAreaPerSite) || targetAreaPerSite < 16
      || !Number.isFinite(minSpacing) || minSpacing < .5
      || !Number.isFinite(edgeClearance) || edgeClearance < 0
      || !Number.isFinite(obstacleClearance) || obstacleClearance < 0
      || (typeof seed !== 'string' && !Number.isFinite(seed))) {
    throw new TypeError('A13 groundcover planning needs bounded meadow polygons and options');
  }
  if (maxSites === 0 || meadowQuads.length === 0) return Object.freeze([]);

  const quads = meadowQuads.map((quad, index) => quadCenterAndArea(quad, index))
    .filter(Boolean)
    .sort((a, b) => a.center[1] - b.center[1] || a.center[0] - b.center[0] || a.index - b.index);
  const blockers = existingFeatures.filter(feature => Array.isArray(feature) || feature?.blocksMovement !== false)
    .map(plantingObstaclePolygon).filter(validPolygon);
  const blockerIndex = createPolygonIndex(blockers, 24, obstacleClearance);
  const coverIndex = createCoverIndex(quads);
  const totalCoverArea = quads.reduce((sum, quad) => sum + quad.area, 0);
  const targetSiteCount = Math.min(maxSites, Math.floor(totalCoverArea / targetAreaPerSite));
  if (targetSiteCount < 3) return Object.freeze([]);
  const groupCount = Math.ceil(targetSiteCount / 5);
  const groupSpacing = Math.sqrt(targetAreaPerSite * 5);
  const occupied = new Map(), sites = [], groupCenters = [];
  const random = randomGenerator(hashString(`${seed}:${faceId}:groundcover:area-sampler`));
  const isFarFromSites = point => {
    const cx = Math.floor(point[0] / minSpacing), cz = Math.floor(point[1] / minSpacing);
    for (let x = cx - 1; x <= cx + 1; x += 1) for (let z = cz - 1; z <= cz + 1; z += 1) {
      for (const previous of occupied.get(`${x}:${z}`) ?? []) {
        if (Math.hypot(point[0] - previous[0], point[1] - previous[1]) < minSpacing) return false;
      }
    }
    return true;
  };
  const coverOwner = point => coverIndex.at(point).find(quad => pointInPolygon(point, quad.polygon));
  const makeCandidate = (point, groupSites) => {
    const owner = coverOwner(point);
    if (!owner) return false;
    const siteSeed = Math.floor(random() * 0x7fffffff) || 1;
    const rotation = (siteSeed / 0x7fffffff) * Math.PI * 2;
    const renderedFootprint = flowerClusterFootprint(point, rotation);
    const clearanceFootprint = flowerClusterFootprint(point, rotation, edgeClearance);
    const footprintBounds = polygonBounds(clearanceFootprint);
    if (!polygonContainsUnion(clearanceFootprint, coverIndex)) return false;
    if (blockerIndex(footprintBounds, obstacleClearance).some(({ polygon }) =>
      polygonToPolygonClearance(clearanceFootprint, polygon) < obstacleClearance - 1e-8)) return false;
    if (!isFarFromSites(point)) return false;
    if (groupSites.some(previous => Math.hypot(point[0] - previous.point[0], point[1] - previous.point[1]) < minSpacing)) return false;
    groupSites.push({ point, owner, siteSeed, renderedFootprint, clearanceFootprint });
    return true;
  };
  const sampleCoverPoint = () => {
    const target = random() * totalCoverArea;
    let owner = quads.at(-1);
    // Walk the sorted area distribution without allocating a cumulative array.
    let residual = target;
    for (const quad of quads) {
      if (residual <= quad.area) { owner = quad; break; }
      residual -= quad.area;
    }
    return { point: samplePolygonPoint(owner, random), owner };
  };

  const groupSizes = Array(groupCount).fill(3);
  let remainingToAssign = targetSiteCount - groupCount * 3;
  while (remainingToAssign > 0) {
    const start = Math.floor(random() * groupSizes.length);
    let assigned = false;
    for (let offset = 0; offset < groupSizes.length; offset += 1) {
      const index = (start + offset) % groupSizes.length;
      if (groupSizes[index] >= 8) continue;
      groupSizes[index] += 1;
      remainingToAssign -= 1;
      assigned = true;
      break;
    }
    if (!assigned) break;
  }

  let groupIndex = 0, centerSpacing = groupSpacing;
  for (const desired of groupSizes) {
    let groupSites = null, groupCenter = null;
    for (const spacing of [centerSpacing, centerSpacing * .75, centerSpacing * .5]) {
      for (let centerAttempt = 0; centerAttempt < 24 && !groupSites; centerAttempt += 1) {
        const sampled = sampleCoverPoint(), point = sampled.point;
        if (groupCenters.some(previous => Math.hypot(point[0] - previous[0], point[1] - previous[1]) < spacing)) continue;
        // Use a real, fully-valid planting position as the patch anchor. A
        // random bounding-box center often lands on an obstacle or at a
        // fragmented-mask edge, wasting nearly all attempts around it.
        const anchor = [];
        if (!makeCandidate(point, anchor)) continue;
        const candidates = anchor;
        for (let attempt = 0; attempt < desired * 32 && candidates.length < desired; attempt += 1) {
          const angle = random() * Math.PI * 2;
          const radius = Math.sqrt(random()) * GROUNDCOVER_PATCH_RADIUS_M;
          makeCandidate([anchor[0].point[0] + Math.cos(angle) * radius,
            anchor[0].point[1] + Math.sin(angle) * radius], candidates);
        }
        if (candidates.length >= 3) { groupSites = candidates; groupCenter = anchor[0].point; }
      }
      if (groupSites) break;
    }
    if (!groupSites) continue;
    groupCenters.push(groupCenter);
    const groupId = `${faceId}:groundcover-patch:${groupIndex++}`;
    for (const { point, owner, siteSeed, renderedFootprint, clearanceFootprint } of groupSites) {
      sites.push(Object.freeze({
        id: `${groupId}:${sites.length}`,
        groupId,
        ownerQuadIndex: owner.index,
        seed: siteSeed,
        x: point[0],
        z: point[1],
        renderedFootprint: Object.freeze(renderedFootprint.map(vertex => Object.freeze(vertex))),
        clearanceFootprint: Object.freeze(clearanceFootprint.map(vertex => Object.freeze(vertex))),
      }));
      const key = `${Math.floor(point[0] / minSpacing)}:${Math.floor(point[1] / minSpacing)}`;
      const bucket = occupied.get(key) ?? [];
      bucket.push(point);
      occupied.set(key, bucket);
    }
    centerSpacing = groupSpacing;
  }
  return Object.freeze(sites);
}
