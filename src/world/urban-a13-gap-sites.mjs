const EPSILON = 1e-8;
const MAX_SAMPLES = 1800;
const MAX_OUTPUT_SITES = 220;

function polygonBounds(polygon) {
  const xs = polygon.map(point => point[0]), zs = polygon.map(point => point[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

function createPointPolygonIndex(polygons, bucketSize = 32) {
  const buckets = new Map();
  for (const polygon of polygons) {
    const bounds = polygonBounds(polygon);
    const minX = Math.floor(bounds.minX / bucketSize), maxX = Math.floor(bounds.maxX / bucketSize);
    const minZ = Math.floor(bounds.minZ / bucketSize), maxZ = Math.floor(bounds.maxZ / bucketSize);
    const entry = { polygon, bounds };
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      const key = `${x}:${z}`, bucket = buckets.get(key) ?? [];
      bucket.push(entry);
      buckets.set(key, bucket);
    }
  }
  return point => (buckets.get(`${Math.floor(point[0] / bucketSize)}:${Math.floor(point[1] / bucketSize)}`) ?? [])
    .some(({ polygon, bounds }) => point[0] >= bounds.minX && point[0] <= bounds.maxX
      && point[1] >= bounds.minZ && point[1] <= bounds.maxZ && pointInPolygon(point, polygon));
}

function pointOnSegment(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared : 0;
  return t >= -1e-7 && t <= 1 + 1e-7
    && Math.abs(dx * (point[1] - a[1]) - dz * (point[0] - a[0])) <= 1e-6 * Math.max(1, Math.sqrt(lengthSquared));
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

function segmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function parcelPolygon(parcel) {
  if (Array.isArray(parcel.polygon)) return parcel.polygon;
  const center = parcel.center ?? [parcel.x, parcel.z];
  const cosine = Math.cos(parcel.rotation ?? 0), sine = Math.sin(parcel.rotation ?? 0);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * parcel.width / 2, z = sz * parcel.depth / 2;
    return [center[0] + cosine * x + sine * z, center[1] - sine * x + cosine * z];
  });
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

function validPoint(point, face, containsParcel, roads, insidePath, clearance) {
  if (!pointInPolygon(point, face.polygon)) return false;
  if (containsParcel(point) || insidePath(point)) return false;
  return roads.every(road => segmentDistance(point, road.a, road.b) >= road.clearance + clearance);
}

function cellKey(point, size) { return `${Math.floor(point[0] / size)}:${Math.floor(point[1] / size)}`; }

function bucketNeighbors(point, buckets, size, radius) {
  const cx = Math.floor(point[0] / size), cz = Math.floor(point[1] / size), reach = Math.ceil(radius / size);
  const neighbors = [];
  for (let x = cx - reach; x <= cx + reach; x += 1) for (let z = cz - reach; z <= cz + reach; z += 1) {
    neighbors.push(...(buckets.get(`${x}:${z}`) ?? []));
  }
  return neighbors;
}

/**
 * Reorders existing [x, z] landscape candidates by the size of the clear
 * residual space they occupy, and appends deterministic, safe candidates for
 * residual pockets the path planner did not nominate. `options.parcels` accepts
 * parcel records (center/width/depth/rotation) or polygon records; roads and
 * sidewalks come from face.boundarySegments, and pathQuads are [x, z] polygons.
 * Options: maxSites (<=220), sampleSpacing, minSiteSpacing, clearance,
 * sidewalkDepth, and seed. The result contains frozen [x, z] point arrays.
 */
export function prioritizeA13LandscapeSites(face, pathQuads, candidateSites, options = {}) {
  const {
    parcels: parcelRecords = [], maxSites = 180, sampleSpacing = 8,
    minSiteSpacing = 10, clearance = .6, sidewalkDepth = 2.5,
    seed = face?.id ?? 'a13',
  } = options;
  if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3
      || !Array.isArray(face.boundarySegments) || !Array.isArray(pathQuads)
      || !Array.isArray(candidateSites) || !Array.isArray(parcelRecords)
      || !Number.isInteger(maxSites) || maxSites < 0 || maxSites > MAX_OUTPUT_SITES
      || !Number.isFinite(sampleSpacing) || sampleSpacing < 2
      || !Number.isFinite(minSiteSpacing) || minSiteSpacing < 1
      || !Number.isFinite(clearance) || clearance < 0
      || !Number.isFinite(sidewalkDepth) || sidewalkDepth < 0
      || pathQuads.some(polygon => !Array.isArray(polygon) || polygon.length < 3
        || polygon.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)))
      || candidateSites.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) {
    throw new TypeError('A13 gap-site prioritization needs a face and bounded polygon/site inputs');
  }
  const parcels = parcelRecords.filter(parcel => parcel?.hub === undefined || parcel.hub === face.regionId)
    .map(parcelPolygon);
  const roads = face.boundarySegments.flatMap(segment => (segment.roads ?? []).map(road => ({
    a: segment.a, b: segment.b,
    clearance: (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8)
      + (road.sidewalk ? sidewalkDepth : 0),
  })));
  const containsParcel = createPointPolygonIndex(parcels);
  const insidePath = createPointPolygonIndex(pathQuads);
  const bounds = polygonBounds(face.polygon);
  const area = Math.max(0, (bounds.maxX - bounds.minX) * (bounds.maxZ - bounds.minZ));
  const sampleCount = Math.min(MAX_SAMPLES, Math.max(160, Math.ceil(area / (sampleSpacing * sampleSpacing))));
  const random = randomGenerator(hashString(seed));
  const samples = [];
  for (let index = 0; index < sampleCount; index += 1) {
    const point = [bounds.minX + random() * (bounds.maxX - bounds.minX),
      bounds.minZ + random() * (bounds.maxZ - bounds.minZ)];
    if (validPoint(point, face, containsParcel, roads, insidePath, clearance)) samples.push(point);
  }

  // Build approximate residual components from jittered samples. Spatial buckets
  // keep the neighbor graph bounded even for the largest A13 blocks.
  const connectRadius = sampleSpacing * 2.2, buckets = new Map();
  for (let index = 0; index < samples.length; index += 1) {
    const point = samples[index];
    for (const other of bucketNeighbors(point, buckets, connectRadius, connectRadius)) {
      if (Math.hypot(point[0] - samples[other][0], point[1] - samples[other][1]) <= connectRadius) {
        (samples[index].neighbors ??= []).push(other);
        (samples[other].neighbors ??= []).push(index);
      }
    }
    const key = cellKey(point, connectRadius), bucket = buckets.get(key) ?? [];
    bucket.push(index);
    buckets.set(key, bucket);
  }
  const components = [], componentBySample = new Int32Array(samples.length).fill(-1);
  for (let start = 0; start < samples.length; start += 1) {
    if (componentBySample[start] !== -1) continue;
    const id = components.length, queue = [start];
    componentBySample[start] = id;
    for (let head = 0; head < queue.length; head += 1) {
      for (const next of samples[queue[head]].neighbors ?? []) if (componentBySample[next] === -1) {
        componentBySample[next] = id;
        queue.push(next);
      }
    }
    components.push({ id, weight: queue.length, sites: [] });
  }
  const componentForPoint = point => {
    let nearest = -1, nearestDistance = (sampleSpacing * 3) ** 2;
    for (let index = 0; index < samples.length; index += 1) {
      const dx = point[0] - samples[index][0], dz = point[1] - samples[index][1], distance = dx * dx + dz * dz;
      if (distance < nearestDistance) { nearest = index; nearestDistance = distance; }
    }
    return nearest < 0 ? -1 : componentBySample[nearest];
  };
  for (const point of candidateSites) if (validPoint(point, face, containsParcel, roads, insidePath, clearance)) {
    const component = componentForPoint(point);
    if (component >= 0) components[component].sites.push({ point, existing: true });
  }
  const generated = [];
  for (let index = 0; index < samples.length; index += 1) generated.push({
    point: [samples[index][0] + (random() - .5) * sampleSpacing * .4,
      samples[index][1] + (random() - .5) * sampleSpacing * .4],
    component: componentBySample[index],
    order: index,
  });
  generated.sort((a, b) => components[b.component].weight - components[a.component].weight || a.order - b.order);
  const placed = [], placedBuckets = new Map();
  const add = point => {
    if (!validPoint(point, face, containsParcel, roads, insidePath, clearance)) return false;
    if (bucketNeighbors(point, placedBuckets, minSiteSpacing, minSiteSpacing)
      .some(other => Math.hypot(point[0] - other[0], point[1] - other[1]) < minSiteSpacing)) return false;
    const frozen = Object.freeze([point[0], point[1]]);
    placed.push(frozen);
    const key = cellKey(point, minSiteSpacing), bucket = placedBuckets.get(key) ?? [];
    bucket.push(frozen);
    placedBuckets.set(key, bucket);
    return true;
  };
  for (const component of [...components].sort((a, b) => b.weight - a.weight || a.id - b.id)) {
    for (const item of component.sites) {
      if (placed.length >= maxSites) break;
      add(item.point);
    }
    for (const item of generated) {
      if (placed.length >= maxSites) break;
      if (item.component === component.id) add(item.point);
    }
    if (placed.length >= maxSites) break;
  }
  return Object.freeze(placed);
}
