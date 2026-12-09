const EPSILON = 1e-8;
const MAX_QUADS = 20_000;
const MAX_FEATURE_POLYGONS = 20_000;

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
  return point => (buckets.get(`${Math.floor(point[0] / bucketSize)}:${Math.floor(point[1] / bucketSize)}`) ?? [])
    .filter(({ bounds }) => point[0] >= bounds.minX - bucketSize && point[0] <= bounds.maxX + bucketSize
      && point[1] >= bounds.minZ - bucketSize && point[1] <= bounds.maxZ + bucketSize);
}

function createCoverIndex(quads, bucketSize = 24) {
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
  return point => (buckets.get(`${Math.floor(point[0] / bucketSize)}:${Math.floor(point[1] / bucketSize)}`) ?? [])
    .filter(quad => pointInPolygon(point, quad.polygon));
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

function quadCenterAndArea(quad, index = 0) {
  const polygon = quad?.points;
  if (!validPolygon(polygon)) return null;
  const bounds = polygonBounds(polygon);
  const area = Number.isFinite(quad.areaM2) && quad.areaM2 > 0
    ? quad.areaM2 : Math.abs(polygon.reduce((sum, point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0)) / 2;
  return { polygon, bounds, area, index, center: [(bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2] };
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
  const blockers = existingFeatures.map(feature => Array.isArray(feature) ? feature : featurePolygon(feature)).filter(validPolygon);
  const blockerIndex = createPolygonIndex(blockers, 24, obstacleClearance);
  const coverIndex = createCoverIndex(quads);
  const coverBounds = quads.reduce((bounds, quad) => ({
    minX: Math.min(bounds.minX, quad.bounds.minX), minZ: Math.min(bounds.minZ, quad.bounds.minZ),
    maxX: Math.max(bounds.maxX, quad.bounds.maxX), maxZ: Math.max(bounds.maxZ, quad.bounds.maxZ),
  }), { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity });
  const groupSpacing = Math.sqrt(targetAreaPerSite * 5);
  const columns = Math.ceil((coverBounds.maxX - coverBounds.minX) / groupSpacing);
  const rows = Math.ceil((coverBounds.maxZ - coverBounds.minZ) / groupSpacing);
  if (!Number.isSafeInteger(columns * rows) || columns * rows > 1_000_000) {
    throw new RangeError('A13 groundcover group mask exceeds its bounded cell count');
  }
  const occupied = new Map(), sites = [];
  const isFarFromSites = point => {
    const cx = Math.floor(point[0] / minSpacing), cz = Math.floor(point[1] / minSpacing);
    for (let x = cx - 1; x <= cx + 1; x += 1) for (let z = cz - 1; z <= cz + 1; z += 1) {
      for (const previous of occupied.get(`${x}:${z}`) ?? []) {
        if (Math.hypot(point[0] - previous[0], point[1] - previous[1]) < minSpacing) return false;
      }
    }
    return true;
  };
  const coverOwner = point => coverIndex(point).find(quad => pointInPolygon(point, quad.polygon));
  const clusterFitsCover = point => {
    const half = 0.9 + edgeClearance;
    return [[-half, -half], [half, -half], [half, half], [-half, half]]
      .every(([dx, dz]) => coverOwner([point[0] + dx, point[1] + dz]));
  };
  const addCandidate = (point, groupSites, groupId) => {
    const owner = coverOwner(point);
    if (!owner || !clusterFitsCover(point)) return false;
    if (blockerIndex(point).some(({ polygon }) => polygonClearance(point, polygon) < obstacleClearance)) return false;
    if (!isFarFromSites(point)) return false;
    if (groupSites.some(previous => Math.hypot(point[0] - previous.point[0], point[1] - previous.point[1]) < minSpacing)) return false;
    groupSites.push({ point, owner });
    return true;
  };

  let groupCount = 0;
  const maxGroups = Math.ceil(maxSites / 3);
  for (let row = 0; row < rows && groupCount < maxGroups && sites.length + 3 <= maxSites; row += 1) {
    for (let column = 0; column < columns && groupCount < maxGroups && sites.length + 3 <= maxSites; column += 1) {
      const random = randomGenerator(hashString(`${seed}:${faceId}:groundcover:${row}:${column}`));
      const cellMinX = coverBounds.minX + column * groupSpacing, cellMinZ = coverBounds.minZ + row * groupSpacing;
      const cellMaxX = Math.min(coverBounds.maxX, cellMinX + groupSpacing);
      const cellMaxZ = Math.min(coverBounds.maxZ, cellMinZ + groupSpacing);
      let groupCenter = null;
      for (let attempt = 0; attempt < 32 && !groupCenter; attempt += 1) {
        const point = [cellMinX + (0.1 + random() * .8) * (cellMaxX - cellMinX),
          cellMinZ + (0.1 + random() * .8) * (cellMaxZ - cellMinZ)];
        if (coverOwner(point)
            && !blockerIndex(point).some(({ polygon }) => polygonClearance(point, polygon) < obstacleClearance)) groupCenter = point;
      }
      if (!groupCenter) continue;
      const desired = Math.min(3 + Math.floor(random() * 6), maxSites - sites.length);
      const groupId = `${faceId}:groundcover-patch:${row}:${column}`;
      const groupSites = [];
      const attempts = desired * 32;
      for (let attempt = 0; attempt < attempts && groupSites.length < desired; attempt += 1) {
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(random()) * 4.8;
        addCandidate([groupCenter[0] + Math.cos(angle) * radius, groupCenter[1] + Math.sin(angle) * radius], groupSites, groupId);
      }
      if (groupSites.length < 3) continue;
      for (const { point, owner } of groupSites) {
        const siteSeed = Math.floor(random() * 0x7fffffff) || 1;
        const site = Object.freeze({
          id: `${groupId}:${sites.length}`,
          groupId,
          ownerQuadIndex: owner.index,
          seed: siteSeed,
          x: point[0],
          z: point[1],
        });
        sites.push(site);
        const key = `${Math.floor(point[0] / minSpacing)}:${Math.floor(point[1] / minSpacing)}`;
        const bucket = occupied.get(key) ?? [];
        bucket.push(point);
        occupied.set(key, bucket);
      }
      groupCount += 1;
    }
  }
  return Object.freeze(sites);
}
