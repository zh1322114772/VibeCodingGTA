import { analyzeUrbanA13GapComponents, searchUrbanA13GapDividerFallback } from './urban-a13-gap-dividers.mjs';
import { blockUrbanA13AuditMaskPolygon, buildUrbanA13AuditMask } from './urban-a13-audit-mask.mjs';
import { planUrbanA13MaskRouteCandidates } from './urban-a13-mask-routes.mjs';
import { buildUrbanA13RouteGeometry } from './urban-a13-route-geometry.mjs';
import { pointInPolygon } from './polygon-contains-point.mjs';

const EPSILON = 1e-7;
const MAX_QUADS = 20_000;
const MAX_OBSTACLES = 20_000;
const MAX_INDEX_BUCKET_ENTRIES = 500_000;
const MAX_COVER_GRID_CELLS = 500_000;
export const A13_RESIDUAL_GARDEN_CELL_SIZE = 1;
export const A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2 = 25;
const A13_WALKING_CLEARANCE_M = .48;
const MIN_BED_LENGTH = 2.5;
const MIN_BED_DEPTH = 1.5;
const MAX_BED_LENGTH = 12;
const BED_BAND_WIDTH = 2.5;
const ROAD_PLANTING_CLEARANCE_M = .3;
const BED_JUNCTION_SIZE = 4;
const MAX_GRID_CANDIDATES = 120_000;
const MAX_GAP_DIVIDER_ITERATIONS = 128;
const MAX_GAP_DIVIDER_COMPONENTS_PER_ITERATION = 4;
const MAX_CONNECTOR_ROUTE_ITERATIONS = 4;
const MAX_CONNECTOR_ANCHOR_SEGMENTS = 512;
const MAX_CONNECTOR_ANCHOR_CELLS = 32;
const MAX_CONNECTOR_ANCHOR_GROUPS = 4;
const MAX_CONNECTOR_ENDPOINT_CELL_PROBES = 100_000;
const MAX_CONNECTOR_ROUTE_CANDIDATES = 48;
const MAX_CONNECTOR_ROUTE_CELLS = 512;
const MAX_CONNECTOR_ROUTE_QUADS_PER_ITERATION = 8_192;
const CONNECTOR_ROUTE_WIDTH_M = 2.4;
const CONNECTOR_MIN_ROUTE_CELLS = 8;
const CONNECTOR_MIN_ENDPOINT_SEPARATION_M = 8;
const CONNECTOR_MAX_ROUTE_EXPANSIONS = 50_000;
const CONNECTOR_MAX_ROUTE_PAIR_PROBES = 256;
const CONNECTOR_MAX_STORED_ROUTE_CELLS = 4_096;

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

function isAxisAlignedRectangle(polygon, bounds) {
  if (polygon.length !== 4 || bounds.minX >= bounds.maxX || bounds.minZ >= bounds.maxZ) return false;
  let corners = 0;
  for (let index = 0; index < polygon.length; index += 1) {
    const [x, z] = polygon[index], next = polygon[(index + 1) % polygon.length];
    if ((x !== next[0] && z !== next[1])
        || (x !== bounds.minX && x !== bounds.maxX) || (z !== bounds.minZ && z !== bounds.maxZ)) return false;
    const bit = 1 << ((x === bounds.maxX ? 1 : 0) + (z === bounds.maxZ ? 2 : 0));
    if (corners & bit) return false;
    corners |= bit;
  }
  return corners === 0b1111;
}

function pointInIndexedPolygon(x, z, entry) {
  const { bounds } = entry;
  if (x < bounds.minX - EPSILON || x > bounds.maxX + EPSILON
      || z < bounds.minZ - EPSILON || z > bounds.maxZ + EPSILON) return false;
  if (!entry.axisAlignedRectangle) return pointInPolygonXY(x, z, entry.polygon);
  if (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) return true;
  const dx = x < bounds.minX ? bounds.minX - x : x > bounds.maxX ? x - bounds.maxX : 0;
  const dz = z < bounds.minZ ? bounds.minZ - z : z > bounds.maxZ ? z - bounds.maxZ : 0;
  return dx * dx + dz * dz <= EPSILON * EPSILON;
}

function segmentDistance(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
  if (o1 * o2 < -EPSILON && o3 * o4 < -EPSILON) return 0;
  const pointDistance = (point, start, end) => {
    const dx = end[0] - start[0], dz = end[1] - start[1], lengthSquared = dx * dx + dz * dz;
    const t = lengthSquared > EPSILON
      ? Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / lengthSquared)) : 0;
    return Math.hypot(point[0] - start[0] - dx * t, point[1] - start[1] - dz * t);
  };
  return Math.min(pointDistance(a, c, d), pointDistance(b, c, d), pointDistance(c, a, b), pointDistance(d, a, b));
}

function polygonsOverlapArea(first, second) {
  // The planned beds and supplied blocker footprints are convex rectangles or quads.
  for (const polygon of [first, second]) for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index], b = polygon[(index + 1) % polygon.length], axis = [-(b[1] - a[1]), b[0] - a[0]];
    const project = shape => shape.map(point => point[0] * axis[0] + point[1] * axis[1]);
    const one = project(first), two = project(second);
    if (Math.min(Math.max(...one), Math.max(...two)) - Math.max(Math.min(...one), Math.min(...two)) <= EPSILON) return false;
  }
  return true;
}

function polygonDistance(first, second) {
  if (polygonsOverlapArea(first, second)) return 0;
  let minimum = Infinity;
  for (let i = 0; i < first.length; i += 1) for (let j = 0; j < second.length; j += 1) {
    minimum = Math.min(minimum, segmentDistance(first[i], first[(i + 1) % first.length],
      second[j], second[(j + 1) % second.length]));
  }
  if (first.some(point => pointInPolygon(point, second)) || second.some(point => pointInPolygon(point, first))) return 0;
  return minimum;
}

function createPolygonIndex(polygons, bucketSize = 24) {
  const buckets = new Map();
  let bucketEntries = 0;
  const add = polygon => {
    const bounds = polygonBounds(polygon), entry = { polygon, bounds,
      axisAlignedRectangle: isAxisAlignedRectangle(polygon, bounds) };
    const minColumn = Math.floor(bounds.minX / bucketSize), maxColumn = Math.floor(bounds.maxX / bucketSize);
    const minRow = Math.floor(bounds.minZ / bucketSize), maxRow = Math.floor(bounds.maxZ / bucketSize);
    const placements = (maxColumn - minColumn + 1) * (maxRow - minRow + 1);
    if (!Number.isSafeInteger(placements) || bucketEntries + placements > MAX_INDEX_BUCKET_ENTRIES) {
      throw new RangeError('A13 residual garden spatial index exceeds its bounded entry count');
    }
    bucketEntries += placements;
    for (let x = minColumn; x <= maxColumn; x += 1) {
      for (let z = minRow; z <= maxRow; z += 1) {
        const key = `${x}:${z}`, bucket = buckets.get(key) ?? [];
        bucket.push(entry);
        buckets.set(key, bucket);
      }
    }
  };
  for (const polygon of polygons) add(polygon);
  const query = bounds => {
    const found = new Set();
    for (let x = Math.floor(bounds.minX / bucketSize); x <= Math.floor(bounds.maxX / bucketSize); x += 1) {
      for (let z = Math.floor(bounds.minZ / bucketSize); z <= Math.floor(bounds.maxZ / bucketSize); z += 1) {
        for (const entry of buckets.get(`${x}:${z}`) ?? []) found.add(entry);
      }
    }
    return [...found].filter(entry => entry.bounds.maxX >= bounds.minX - EPSILON
      && entry.bounds.minX <= bounds.maxX + EPSILON && entry.bounds.maxZ >= bounds.minZ - EPSILON
      && entry.bounds.minZ <= bounds.maxZ + EPSILON);
  };
  query.some = (bounds, predicate) => {
    const minColumn = Math.floor(bounds.minX / bucketSize), maxColumn = Math.floor(bounds.maxX / bucketSize);
    const minRow = Math.floor(bounds.minZ / bucketSize), maxRow = Math.floor(bounds.maxZ / bucketSize);
    const overlaps = entry => entry.bounds.maxX >= bounds.minX - EPSILON
      && entry.bounds.minX <= bounds.maxX + EPSILON && entry.bounds.maxZ >= bounds.minZ - EPSILON
      && entry.bounds.minZ <= bounds.maxZ + EPSILON;
    if (minColumn === maxColumn && minRow === maxRow) {
      for (const entry of buckets.get(`${minColumn}:${minRow}`) ?? []) {
        if (overlaps(entry) && predicate(entry)) return true;
      }
      return false;
    }
    const seen = new Set();
    for (let column = minColumn; column <= maxColumn; column += 1) for (let row = minRow; row <= maxRow; row += 1) {
      for (const entry of buckets.get(`${column}:${row}`) ?? []) {
        if (seen.has(entry)) continue;
        seen.add(entry);
        if (overlaps(entry) && predicate(entry)) return true;
      }
    }
    return false;
  };
  query.add = add;
  query.containsXY = (x, z) => (buckets.get(`${Math.floor(x / bucketSize)}:${Math.floor(z / bucketSize)}`) ?? [])
    .some(entry => pointInIndexedPolygon(x, z, entry));
  query.containsPoint = point => query.containsXY(point[0], point[1]);
  return query;
}

function pointInPolygonXY(x, z, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    const ax = a[0], az = a[1], bx = b[0], bz = b[1], dx = bx - ax, dz = bz - az;
    if (x >= Math.min(ax, bx) - EPSILON && x <= Math.max(ax, bx) + EPSILON
        && z >= Math.min(az, bz) - EPSILON && z <= Math.max(az, bz) + EPSILON) {
      const t = Math.abs(dx) + Math.abs(dz) > EPSILON
        ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))) : 0;
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= EPSILON) return true;
    }
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / dz + ax) inside = !inside;
  }
  return inside;
}

function featurePolygon(feature) {
  if (Array.isArray(feature) && validPolygon(feature)) return feature;
  if (validPolygon(feature?.footprint)) return feature.footprint;
  if (validPolygon(feature?.polygon)) return feature.polygon;
  const x = feature?.position?.x ?? feature?.x ?? feature?.center?.[0];
  const z = feature?.position?.z ?? feature?.z ?? feature?.center?.[1];
  const width = feature?.width, depth = feature?.depth, rotation = feature?.rotation ?? 0;
  if (![x, z, width, depth, rotation].every(Number.isFinite) || width <= 0 || depth <= 0) return null;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const dx = sx * width / 2, dz = sz * depth / 2;
    return [x + cosine * dx + sine * dz, z - sine * dx + cosine * dz];
  });
}

function corridorPolygon(a, b, halfWidth) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= EPSILON) return [[a[0] - halfWidth, a[1] - halfWidth], [a[0] + halfWidth, a[1] - halfWidth],
    [a[0] + halfWidth, a[1] + halfWidth], [a[0] - halfWidth, a[1] + halfWidth]];
  const nx = -dz / length * halfWidth, nz = dx / length * halfWidth;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function roadObstaclePolygons(roadEdges) {
  const polygons = [];
  for (const edge of roadEdges) {
    const points = edge.points ?? [];
    const halfWidth = ((edge.pavedWidthM ?? 7.6) + (edge.sidewalk ? 2 * (edge.sidewalkWidthM ?? 2.5) : 0)) / 2;
    // Keep a conservative physical clearance footprint at turns for candidate
    // placement; the acceptance mask below uses the exact segment-only road
    // corridors so its connectivity matches the audit.
    for (const [x, z] of points) polygons.push([
      [x - halfWidth, z - halfWidth], [x + halfWidth, z - halfWidth],
      [x + halfWidth, z + halfWidth], [x - halfWidth, z + halfWidth],
    ]);
    for (let index = 1; index < points.length; index += 1) {
      polygons.push(corridorPolygon(points[index - 1], points[index], halfWidth));
    }
  }
  return polygons;
}

function roadEdgesNearFace(roadEdges, facePolygon) {
  if (!facePolygon || !roadEdges.length) return roadEdges;
  const faceBounds = polygonBounds(facePolygon);
  return roadEdges.filter(edge => {
    const points = edge.points ?? [];
    if (!points.length || points.some(point => !Array.isArray(point)
        || point.length !== 2 || !point.every(Number.isFinite))) return true;
    const halfWidth = ((edge.pavedWidthM ?? 7.6) + (edge.sidewalk ? 2 * (edge.sidewalkWidthM ?? 2.5) : 0)) / 2;
    const padding = halfWidth + Math.max(ROAD_PLANTING_CLEARANCE_M, A13_WALKING_CLEARANCE_M);
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of points) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    return maxX + padding >= faceBounds.minX - EPSILON
      && minX - padding <= faceBounds.maxX + EPSILON
      && maxZ + padding >= faceBounds.minZ - EPSILON
      && minZ - padding <= faceBounds.maxZ + EPSILON;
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

function pathAlignedRotation(pathPolygons) {
  let x = 0, y = 0;
  for (const polygon of pathPolygons) {
    let longest = null;
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length], dx = b[0] - a[0], dz = b[1] - a[1];
      const length = Math.hypot(dx, dz);
      if (!longest || length > longest.length) longest = { dx, dz, length };
    }
    if (!longest || longest.length < 4) continue;
    const angle = Math.atan2(-longest.dz, longest.dx);
    x += Math.cos(angle * 2) * longest.length;
    y += Math.sin(angle * 2) * longest.length;
  }
  return x * x + y * y > EPSILON ? Math.atan2(y, x) / 2 : 0;
}

function transformLocal(u, v, cosine, sine) {
  return [u * cosine + v * sine, -u * sine + v * cosine];
}

function rectangleAtLocal(centerU, centerV, length, depth, angle, axis = 'u') {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sv]) => axis === 'u'
    ? transformLocal(centerU + sx * length / 2, centerV + sv * depth / 2, cosine, sine)
    : transformLocal(centerU + sv * depth / 2, centerV + sx * length / 2, cosine, sine));
}

function polygonLocalBounds(polygons, angle) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const bounds = { minU: Infinity, maxU: -Infinity, minV: Infinity, maxV: -Infinity };
  for (const polygon of polygons) for (const [x, z] of polygon) {
    const u = x * cosine - z * sine, v = x * sine + z * cosine;
    bounds.minU = Math.min(bounds.minU, u); bounds.maxU = Math.max(bounds.maxU, u);
    bounds.minV = Math.min(bounds.minV, v); bounds.maxV = Math.max(bounds.maxV, v);
  }
  return bounds;
}

function bandCenters(minimum, maximum, seed, axis, spacingLimit) {
  const extent = maximum - minimum;
  if (extent < BED_BAND_WIDTH + 4) return [];
  if (extent <= 24) return [(minimum + maximum) / 2];
  const random = randomGenerator(hashString(`${seed}:${axis}:band-spacing`));
  const start = minimum + 6, end = maximum - 6, span = end - start;
  let intervals = Math.max(1, Math.round(span / 11));
  if (span / intervals > spacingLimit) intervals = Math.ceil(span / spacingLimit);
  if (span / intervals < 8) intervals = Math.floor(span / 8);
  if (intervals < 1 || span / intervals < 8 - EPSILON || span / intervals > spacingLimit + EPSILON) {
    return [(minimum + maximum) / 2];
  }
  const centers = [start];
  let remaining = span;
  for (let index = 0; index < intervals; index += 1) {
    const future = intervals - index - 1;
    const minimumStep = Math.max(8, remaining - future * spacingLimit);
    const maximumStep = Math.min(spacingLimit, remaining - future * 8);
    const step = index === intervals - 1 ? remaining : minimumStep + random() * Math.max(0, maximumStep - minimumStep);
    remaining -= step;
    centers.push(centers.at(-1) + step);
  }
  return centers;
}

function candidateSegments(minimum, maximum, centers) {
  const stops = [minimum, ...centers, maximum].sort((a, b) => a - b);
  const segments = [];
  for (let index = 0; index < stops.length - 1; index += 1) {
    const start = index === 0 ? stops[index] : stops[index] + BED_JUNCTION_SIZE / 2;
    const end = index === stops.length - 2 ? stops[index + 1] : stops[index + 1] - BED_JUNCTION_SIZE / 2;
    const length = end - start;
    if (length < MIN_BED_LENGTH - EPSILON) continue;
    const pieces = Math.max(1, Math.ceil(length / MAX_BED_LENGTH));
    const pieceLength = length / pieces;
    if (pieceLength < MIN_BED_LENGTH - EPSILON) continue;
    for (let part = 0; part < pieces; part += 1) {
      const from = start + pieceLength * part;
      const to = from + pieceLength;
      segments.push({ center: (from + to) / 2, length: pieceLength });
    }
  }
  return segments;
}

function residualPocketCandidates(coverPolygons, angle, faceId, seed, maxBeds) {
  const candidates = [];
  const lengths = [4, 5, 6, 8, 10, 12];
  const depths = [2.5, 3, 3.5, 4, 5];
  // Meadow cover is compressed as many small rectangles around parcels and
  // paths. Seed candidate centers from each rectangle so disconnected lawn
  // pockets get their own planting bands instead of being missed by a single
  // face-wide lattice.
  for (let polygonIndex = 0; polygonIndex < coverPolygons.length; polygonIndex += 1) {
    const polygon = coverPolygons[polygonIndex];
    const random = randomGenerator(hashString(`${seed}:${faceId}:pocket:${polygonIndex}`));
    const orientations = [...new Set([angle, 0, Math.PI / 2])];
    for (const candidateAngle of orientations) {
      const cosine = Math.cos(candidateAngle), sine = Math.sin(candidateAngle);
      const local = polygon.map(([x, z]) => [x * cosine - z * sine, x * sine + z * cosine]);
      const minU = Math.min(...local.map(point => point[0])), maxU = Math.max(...local.map(point => point[0]));
      const minV = Math.min(...local.map(point => point[1])), maxV = Math.max(...local.map(point => point[1]));
      const extentU = maxU - minU, extentV = maxV - minV;
      if (extentU < 4 || extentV < 2.5) continue;
      const phaseU = random() * 2, phaseV = random() * 2;
      for (let u = minU + 2.75 + phaseU; u <= maxU - 2.75 + EPSILON; u += 5.5) {
        for (let v = minV + 2.75 + phaseV; v <= maxV - 2.75 + EPSILON; v += 5.5) {
          for (const axis of ['u', 'v']) {
            const availableLength = axis === 'u' ? extentU : extentV;
            const availableDepth = axis === 'u' ? extentV : extentU;
            const lengthChoices = lengths.filter(value => value <= availableLength + EPSILON);
            const depthChoices = depths.filter(value => value <= availableDepth + EPSILON);
            if (!lengthChoices.length || !depthChoices.length) continue;
            const length = lengthChoices[Math.floor(random() * lengthChoices.length)];
            const depth = depthChoices[Math.floor(random() * depthChoices.length)];
            candidates.push({ centerU: u, centerV: v, length, depth, axis, angle: candidateAngle, role: 'garden-room' });
            if (candidates.length >= Math.min(MAX_GRID_CANDIDATES, maxBeds * 4 + 2_000)) return candidates;
          }
        }
      }
    }
  }
  return candidates;
}

function maskComponentRibbonCandidates(coverPolygons, coverIndex, angle, faceId, seed, maxBeds, cellSize) {
  const bounds = polygonBounds(coverPolygons.flat());
  const columns = Math.ceil((bounds.maxX - bounds.minX) / cellSize);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSize);
  if (!Number.isSafeInteger(columns * rows) || columns * rows > MAX_COVER_GRID_CELLS) {
    throw new RangeError('A13 residual garden component grid exceeds its bounded cell count');
  }
  const occupied = new Uint8Array(columns * rows), visited = new Uint8Array(columns * rows);
  for (let index = 0; index < occupied.length; index += 1) {
    const row = Math.floor(index / columns), column = index - row * columns;
    const x = bounds.minX + (column + .5) * cellSize, z = bounds.minZ + (row + .5) * cellSize;
    if (coverIndex.containsXY(x, z)) occupied[index] = 1;
  }
  const components = [];
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const queue = new Int32Array(occupied.length);
  for (let start = 0; start < occupied.length; start += 1) {
    if (!occupied[start] || visited[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    const cells = [];
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    const visitNeighbor = next => {
      if (!occupied[next] || visited[next]) return;
      visited[next] = 1;
      queue[tail++] = next;
    };
    while (head < tail) {
      const current = queue[head++], row = Math.floor(current / columns), column = current - row * columns;
      const x = bounds.minX + (column + .5) * cellSize, z = bounds.minZ + (row + .5) * cellSize;
      const u = x * cosine - z * sine, v = x * sine + z * cosine;
      cells.push(current);
      minU = Math.min(minU, u); maxU = Math.max(maxU, u); minV = Math.min(minV, v); maxV = Math.max(maxV, v);
      if (column > 0) visitNeighbor(current - 1);
      if (column + 1 < columns) visitNeighbor(current + 1);
      if (row > 0) visitNeighbor(current - columns);
      if (row + 1 < rows) visitNeighbor(current + columns);
    }
    components.push({ cells, areaM2: cells.length * cellSize ** 2, minU, maxU, minV, maxV });
  }
  components.sort((a, b) => b.areaM2 - a.areaM2 || a.minU - b.minU || a.minV - b.minV);
  const componentDiagnostics = {
    maskComponentCount: components.length,
    maskComponentsOver100m2: components.filter(component => component.areaM2 > 100).length,
    largestMaskComponentsM2: components.slice(0, 5).map(component => +component.areaM2.toFixed(1)),
  };
  const profiles = [[2.5, 1.5], [3, 2], [4, 2.5], [6, 3], [8, 3.5], [10, 4], [12, 5]];

  // A compact bed on a 4 m lattice divides broad turf rooms while retaining
  // planted-negative space for lawns and pedestrian movement.
  const coverageCellSize = faceId === 'urban-block-b2d25adf' ? 2 : 4;
  const coverageAnchors = new Map();
  for (const component of components) for (const cellIndex of component.cells) {
    const cellRow = Math.floor(cellIndex / columns), cellColumn = cellIndex - cellRow * columns;
    const cellX = bounds.minX + (cellColumn + .5) * cellSize, cellZ = bounds.minZ + (cellRow + .5) * cellSize;
    const cellU = cellX * cosine - cellZ * sine, cellV = cellX * sine + cellZ * cosine;
    const column = Math.floor(cellX / coverageCellSize), row = Math.floor(cellZ / coverageCellSize);
    const key = `${column}:${row}`;
    const distance = (cellX - (column * coverageCellSize + coverageCellSize / 2)) ** 2
      + (cellZ - (row * coverageCellSize + coverageCellSize / 2)) ** 2;
    let tile = coverageAnchors.get(key);
    if (!tile) {
      tile = { key, distance: Infinity, cells: [] };
      coverageAnchors.set(key, tile);
    }
    const candidate = { x: cellX, z: cellZ, u: cellU, v: cellV, distance };
    const insertAt = tile.cells.findIndex(existing => distance < existing.distance
      || (distance === existing.distance && (cellX < existing.x || (cellX === existing.x && cellZ < existing.z))));
    if (insertAt >= 0) tile.cells.splice(insertAt, 0, candidate);
    else if (tile.cells.length < 2) tile.cells.push(candidate);
    if (tile.cells.length > 2) tile.cells.pop();
    tile.distance = Math.min(tile.distance, distance);
  }
  const coverageCandidates = [...coverageAnchors.values()]
    .sort((a, b) => hashString(`${seed}:${faceId}:coverage-cell:${a.key}`)
      - hashString(`${seed}:${faceId}:coverage-cell:${b.key}`) || a.key.localeCompare(b.key))
    .map(tile => {
      const anchors = tile.cells.sort((a, b) => a.distance - b.distance
        || a.x - b.x || a.z - b.z).slice(0, 2);
      const candidates = [];
      for (const anchor of anchors) for (const candidateAngle of [...new Set([angle, 0, Math.PI / 2])]) {
        const centerU = anchor.x * Math.cos(candidateAngle) - anchor.z * Math.sin(candidateAngle);
        const centerV = anchor.x * Math.sin(candidateAngle) + anchor.z * Math.cos(candidateAngle);
        for (const [length, depth] of [[4, 2.5], [3, 2], [2.5, 1.5]]) {
          candidates.push({ centerU, centerV, length, depth, axis: 'u', angle: candidateAngle, role: 'ribbon' });
        }
      }
      return { key: tile.key, candidates };
    });

  const candidates = [];
  const maxCandidates = Math.min(MAX_GRID_CANDIDATES, maxBeds * 2 + 2_000);
  for (let componentIndex = 0; componentIndex < components.length; componentIndex += 1) {
    const component = components[componentIndex];
    if (component.areaM2 < 20 || component.maxU - component.minU < MIN_BED_DEPTH
        || component.maxV - component.minV < MIN_BED_DEPTH) continue;
    // Select one real safe cell near each 6 m ribbon-grid anchor. Component
    // local phases ensure narrow/disconnected pockets are not skipped by a
    // face-wide lattice.
    const random = randomGenerator(hashString(`${seed}:${faceId}:component:${componentIndex}`));
    const phaseU = random() * 3, phaseV = random() * 3;
    const anchors = new Map();
    for (const cellIndex of component.cells) {
      const cellRow = Math.floor(cellIndex / columns), cellColumn = cellIndex - cellRow * columns;
      const x = bounds.minX + (cellColumn + .5) * cellSize, z = bounds.minZ + (cellRow + .5) * cellSize;
      const u = x * cosine - z * sine, v = x * sine + z * cosine;
      const column = Math.floor((u - component.minU + phaseU) / 6);
      const row = Math.floor((v - component.minV + phaseV) / 6);
      const key = `${column}:${row}`;
      const targetU = component.minU + column * 6 + 3 - phaseU;
      const targetV = component.minV + row * 6 + 3 - phaseV;
      const distance = (u - targetU) ** 2 + (v - targetV) ** 2;
      if (distance < (anchors.get(key)?.distance ?? Infinity)) anchors.set(key, { x, z, u, v, distance, column, row });
    }
    const orderedAnchors = [...anchors.values()].sort((a, b) => a.v - b.v || a.u - b.u);
    for (const anchor of orderedAnchors) {
      const profileIndex = hashString(`${seed}:${faceId}:${componentIndex}:${anchor.column}:${anchor.row}`) % profiles.length;
      const [length, depth] = profiles[profileIndex];
      const orientations = [...new Set([angle, 0, Math.PI / 2])];
      for (const candidateAngle of orientations) {
        const centerU = anchor.x * Math.cos(candidateAngle) - anchor.z * Math.sin(candidateAngle);
        const centerV = anchor.x * Math.sin(candidateAngle) + anchor.z * Math.cos(candidateAngle);
        for (const axis of ['u', 'v']) {
          candidates.push({ centerU, centerV, length, depth, axis, angle: candidateAngle, role: 'ribbon' });
          // Try the minimum footprint in all three orientations when the
          // varied bed doesn't fit an irregular edge of the mask.
          if (length !== 4 || depth !== 2.5) candidates.push({ centerU, centerV, length: 4, depth: 2.5,
            axis, angle: candidateAngle, role: 'ribbon' });
        }
      }
      if (candidates.length >= maxCandidates) {
        candidates.componentDiagnostics = componentDiagnostics;
        candidates.coverageCandidates = coverageCandidates;
        return candidates;
      }
    }
    // Smaller residual masks produce narrow raster runs. Probe their shared
    // cell corners too; those are natural centers for 4 m planting ribbons.
    const corners = new Map();
    for (const cellIndex of component.cells) {
      const cellRow = Math.floor(cellIndex / columns), cellColumn = cellIndex - cellRow * columns;
      const cellX = bounds.minX + (cellColumn + .5) * cellSize, cellZ = bounds.minZ + (cellRow + .5) * cellSize;
      for (const dx of [-.5, .5]) for (const dz of [-.5, .5]) {
        const x = cellX + dx * cellSize, z = cellZ + dz * cellSize, key = `${x}:${z}`;
        if (!corners.has(key)) corners.set(key, [x, z]);
      }
    }
    for (const [x, z] of corners.values()) {
      const code = hashString(`${seed}:${faceId}:${componentIndex}:corner:${x}:${z}`);
      const [length, depth] = profiles[code % profiles.length];
      const candidateAngle = code % 2 ? 0 : Math.PI / 2;
      const axis = 'u';
      const centerU = x * Math.cos(candidateAngle) - z * Math.sin(candidateAngle);
      const centerV = x * Math.sin(candidateAngle) + z * Math.cos(candidateAngle);
      candidates.push({ centerU, centerV, length, depth, axis, angle: candidateAngle, role: 'ribbon' });
      if (length !== 4 || depth !== 2.5) candidates.push({ centerU, centerV, length: 4, depth: 2.5,
        axis, angle: candidateAngle, role: 'ribbon' });
      if (candidates.length >= maxCandidates) {
        candidates.componentDiagnostics = componentDiagnostics;
        candidates.coverageCandidates = coverageCandidates;
        return candidates;
      }
    }
  }
  candidates.componentDiagnostics = componentDiagnostics;
  candidates.coverageCandidates = coverageCandidates;
  return candidates;
}

function fullFootprintInsideMask(footprint, coverIndex, facePolygon = null, sampleSpacing = .75) {
  const bounds = polygonBounds(footprint);
  const stepsX = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / sampleSpacing));
  const stepsZ = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / sampleSpacing));
  const corners = footprint;
  for (const [x, z] of corners) {
    if (!coverIndex.containsXY(x, z) || (facePolygon && !pointInPolygonXY(x, z, facePolygon))) return false;
  }
  for (let ix = 0; ix <= stepsX; ix += 1) for (let iz = 0; iz <= stepsZ; iz += 1) {
    const x = bounds.minX + (bounds.maxX - bounds.minX) * ix / stepsX;
    const z = bounds.minZ + (bounds.maxZ - bounds.minZ) * iz / stepsZ;
    if (pointInPolygonXY(x, z, footprint)
        && (!coverIndex.containsXY(x, z) || (facePolygon && !pointInPolygonXY(x, z, facePolygon)))) return false;
  }
  return true;
}

// Residual room cuts may sit in audit-open gaps between compressed meadow
// cover quads. Match the acceptance raster's cell-center convention exactly;
// obstacle and access clearances below still validate the physical footprint.
function fullFootprintInsideOpenGapMask(footprint, gapMask, facePolygon) {
  if (!gapMask?.mask || !Number.isFinite(gapMask.cellSize) || gapMask.cellSize <= 0
      || !footprint.every(point => pointInPolygon(point, facePolygon))) return false;
  const bounds = polygonBounds(footprint), size = gapMask.cellSize;
  const minColumn = Math.max(0, Math.floor((bounds.minX - gapMask.origin[0]) / size));
  const maxColumn = Math.min(gapMask.columns - 1, Math.floor((bounds.maxX - gapMask.origin[0]) / size));
  const minRow = Math.max(0, Math.floor((bounds.minZ - gapMask.origin[1]) / size));
  const maxRow = Math.min(gapMask.rows - 1, Math.floor((bounds.maxZ - gapMask.origin[1]) / size));
  for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
    const center = [gapMask.origin[0] + (column + .5) * size, gapMask.origin[1] + (row + .5) * size];
    if (pointInPolygon(center, footprint) && !gapMask.mask[row * gapMask.columns + column]) return false;
  }
  return true;
}

function fullFootprintInsideFace(footprint, facePolygon, sampleSpacing = .75) {
  if (!facePolygon) return true;
  const bounds = polygonBounds(footprint);
  const stepsX = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / sampleSpacing));
  const stepsZ = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / sampleSpacing));
  if (!footprint.every(point => pointInPolygon(point, facePolygon))) return false;
  for (let ix = 0; ix <= stepsX; ix += 1) for (let iz = 0; iz <= stepsZ; iz += 1) {
    const point = [bounds.minX + (bounds.maxX - bounds.minX) * ix / stepsX,
      bounds.minZ + (bounds.maxZ - bounds.minZ) * iz / stepsZ];
    if (pointInPolygon(point, footprint) && !pointInPolygon(point, facePolygon)) return false;
  }
  return true;
}

function createResidualGapMask(coverPolygons, coverIndex, facePolygon, blockingLayers = null) {
  if (facePolygon && blockingLayers) {
    const raster = buildUrbanA13AuditMask({ polygon: facePolygon }, { cellSizeM: 1, blockingLayers });
    return { mask: raster.open, columns: raster.columns, rows: raster.rows,
      origin: [raster.bounds.minX, raster.bounds.minZ], cellSize: raster.cellSizeM };
  }
  const bounds = facePolygon ? polygonBounds(facePolygon) : polygonBounds(coverPolygons.flat());
  const origin = [bounds.minX, bounds.minZ];
  const columns = Math.ceil(bounds.maxX - bounds.minX - EPSILON);
  const rows = Math.ceil(bounds.maxZ - bounds.minZ - EPSILON);
  if (columns < 1 || rows < 1 || !Number.isSafeInteger(columns * rows)
      || columns * rows > MAX_COVER_GRID_CELLS) return null;
  const mask = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const point = [origin[0] + column + .5, origin[1] + row + .5];
    if (facePolygon && !pointInPolygon(point, facePolygon)) continue;
    if (coverIndex.containsPoint(point)) mask[row * columns + column] = 1;
  }
  return { mask, columns, rows, origin };
}

function blockResidualGapCells(mask, columns, rows, origin, footprint) {
  const cellSizeM = 1;
  return blockUrbanA13AuditMaskPolygon({
    open: mask,
    columns,
    rows,
    bounds: { minX: origin[0], minZ: origin[1], maxX: origin[0] + columns, maxZ: origin[1] + rows },
    cellSizeM,
  }, footprint);
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const along = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * along, point[1] - a[1] - dz * along);
}

function connectorRouteAnchors(mask, columns, rows, origin, pathNetworkSegments, pathSurfaceIndex) {
  if (!mask || !pathNetworkSegments.length || !pathSurfaceIndex) return { anchors: [], probes: 0, segmentsSampled: 0 };
  const selectedSegments = Math.min(MAX_CONNECTOR_ANCHOR_SEGMENTS, pathNetworkSegments.length);
  const anchorByCell = new Map();
  let probes = 0, segmentsSampled = 0;
  for (let sample = 0; sample < selectedSegments && probes < MAX_CONNECTOR_ENDPOINT_CELL_PROBES; sample += 1) {
    const segmentIndex = selectedSegments === 1 ? 0
      : Math.floor(sample * (pathNetworkSegments.length - 1) / (selectedSegments - 1));
    const segment = pathNetworkSegments[segmentIndex];
    const { a, b, width } = segment;
    const reach = (width + CONNECTOR_ROUTE_WIDTH_M) / 2 + .9;
    const minColumn = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach - origin[0]) - .5));
    const maxColumn = Math.min(columns - 1, Math.ceil((Math.max(a[0], b[0]) + reach - origin[0]) - .5));
    const minRow = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach - origin[1]) - .5));
    const maxRow = Math.min(rows - 1, Math.ceil((Math.max(a[1], b[1]) + reach - origin[1]) - .5));
    const nearby = [];
    for (let row = minRow; row <= maxRow && probes < MAX_CONNECTOR_ENDPOINT_CELL_PROBES; row += 1) {
      for (let column = minColumn; column <= maxColumn && probes < MAX_CONNECTOR_ENDPOINT_CELL_PROBES; column += 1) {
        probes += 1;
        const cell = row * columns + column;
        if (!mask[cell]) continue;
        const point = [origin[0] + column + .5, origin[1] + row + .5];
        const distance = pointSegmentDistance(point, a, b);
        if (distance > reach) continue;
        const cap = corridorPolygon(point, point, CONNECTOR_ROUTE_WIDTH_M / 2);
        const capBounds = polygonBounds(cap);
        if (!pathSurfaceIndex.some(capBounds, ({ polygon }) => polygonsOverlapArea(cap, polygon))) continue;
        nearby.push({ cell, distance, segmentIndex });
      }
    }
    if (probes >= MAX_CONNECTOR_ENDPOINT_CELL_PROBES) break;
    segmentsSampled += 1;
    nearby.sort((first, second) => first.distance - second.distance || first.cell - second.cell);
    for (const candidate of nearby.slice(0, 8)) {
      const previous = anchorByCell.get(candidate.cell);
      if (!previous || candidate.distance < previous.distance
          || (candidate.distance === previous.distance && candidate.segmentIndex < previous.segmentIndex)) {
        anchorByCell.set(candidate.cell, candidate);
      }
    }
  }

  const remaining = [...anchorByCell.values()].sort((a, b) => a.cell - b.cell);
  if (!remaining.length) return { anchors: [], probes, segmentsSampled };
  const anchors = [remaining.shift()];
  while (remaining.length && anchors.length < MAX_CONNECTOR_ANCHOR_CELLS) {
    let bestIndex = -1, bestDistance = -1;
    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index], row = Math.floor(candidate.cell / columns), column = candidate.cell - row * columns;
      const nearestSquared = anchors.reduce((minimum, anchor) => {
        const anchorRow = Math.floor(anchor.cell / columns), anchorColumn = anchor.cell - anchorRow * columns;
        return Math.min(minimum, (column - anchorColumn) ** 2 + (row - anchorRow) ** 2);
      }, Infinity);
      if (nearestSquared > bestDistance || (nearestSquared === bestDistance
          && (bestIndex < 0 || candidate.cell < remaining[bestIndex].cell))) {
        bestDistance = nearestSquared;
        bestIndex = index;
      }
    }
    if (bestIndex < 0 || bestDistance < CONNECTOR_MIN_ENDPOINT_SEPARATION_M ** 2) break;
    anchors.push(remaining.splice(bestIndex, 1)[0]);
  }
  return { anchors, probes, segmentsSampled };
}

function connectorRouteClearanceMask(mask, columns, rows, origin, {
  facePolygon,
  hardObstacleIndex,
  plantedObstacleIndex,
  embeddedFeatureIndex,
  width,
  clearance,
}) {
  const safe = Uint8Array.from(mask);
  const faceBounds = facePolygon ? polygonBounds(facePolygon) : null;
  for (let cell = 0; cell < safe.length; cell += 1) {
    if (!safe[cell]) continue;
    const row = Math.floor(cell / columns), column = cell - row * columns;
    const center = [origin[0] + column + .5, origin[1] + row + .5];
    const footprint = corridorPolygon(center, center, width / 2);
    const bounds = polygonBounds(footprint);
    if (faceBounds && (bounds.minX < faceBounds.minX - EPSILON || bounds.maxX > faceBounds.maxX + EPSILON
        || bounds.minZ < faceBounds.minZ - EPSILON || bounds.maxZ > faceBounds.maxZ + EPSILON)) {
      safe[cell] = 0;
      continue;
    }
    const clearanceBounds = {
      minX: bounds.minX - clearance,
      maxX: bounds.maxX + clearance,
      minZ: bounds.minZ - clearance,
      maxZ: bounds.maxZ + clearance,
    };
    const plantedClearanceBounds = {
      minX: bounds.minX - A13_WALKING_CLEARANCE_M,
      maxX: bounds.maxX + A13_WALKING_CLEARANCE_M,
      minZ: bounds.minZ - A13_WALKING_CLEARANCE_M,
      maxZ: bounds.maxZ + A13_WALKING_CLEARANCE_M,
    };
    if (hardObstacleIndex.some(clearanceBounds,
      ({ polygon }) => polygonDistance(footprint, polygon) < clearance - EPSILON)
        || plantedObstacleIndex.some(plantedClearanceBounds,
          ({ polygon }) => polygonDistance(footprint, polygon) < A13_WALKING_CLEARANCE_M - EPSILON)
        || embeddedFeatureIndex.some(clearanceBounds,
          ({ polygon }) => polygonDistance(footprint, polygon) < clearance - EPSILON)) safe[cell] = 0;
  }
  return safe;
}

function splitConnectorAnchors(anchors, columns, rows, cellSizeM) {
  if (anchors.length < 2) return [];
  const partitions = [];
  for (const axis of ['horizontal', 'vertical']) {
    const coordinate = cell => axis === 'horizontal' ? cell % columns : Math.floor(cell / columns);
    const ordered = [...anchors].sort((first, second) => coordinate(first.cell) - coordinate(second.cell)
      || first.cell - second.cell);
    const start = ordered[0], end = ordered.at(-1);
    if (!start || !end
        || (coordinate(end.cell) - coordinate(start.cell)) * cellSizeM < CONNECTOR_MIN_ENDPOINT_SEPARATION_M) continue;
    partitions.push({ startCells: [start.cell], endCells: [end.cell] });
  }
  return partitions;
}

function connectorAnchorGroups(mask, columns, rows, anchors) {
  if (mask.length > 100_000 || !anchors.length) return [];
  const anchorByCell = new Map(anchors.map(anchor => [anchor.cell, anchor]));
  const visited = new Uint8Array(mask.length), queue = new Int32Array(mask.length), groups = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || visited[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    const groupAnchors = [];
    while (head < tail) {
      const cell = queue[head++], row = Math.floor(cell / columns), column = cell - row * columns;
      const anchor = anchorByCell.get(cell);
      if (anchor) groupAnchors.push(anchor);
      const visit = next => {
        if (mask[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      };
      if (row > 0) visit(cell - columns);
      if (column > 0) visit(cell - 1);
      if (column + 1 < columns) visit(cell + 1);
      if (row + 1 < rows) visit(cell + columns);
    }
    if (groupAnchors.length >= 2) groups.push({ area: tail, anchors: groupAnchors });
  }
  return groups.sort((a, b) => b.anchors.length - a.anchors.length || b.area - a.area
    || a.anchors[0].cell - b.anchors[0].cell);
}

function routeEndpointOverlapsPath(routeGeometry, endpoint, pathSurfaceIndex) {
  const point = endpoint === 'start' ? routeGeometry.points[0] : routeGeometry.points.at(-1);
  const cap = corridorPolygon(point, point, CONNECTOR_ROUTE_WIDTH_M / 2);
  return pathSurfaceIndex.some(polygonBounds(cap), ({ polygon }) => polygonsOverlapArea(cap, polygon));
}

function gapDividerBedCandidate(segment) {
  const bounds = polygonBounds(segment);
  const width = bounds.maxX - bounds.minX, depth = bounds.maxZ - bounds.minZ;
  const horizontal = width >= depth;
  return {
    centerU: (bounds.minX + bounds.maxX) / 2,
    centerV: (bounds.minZ + bounds.maxZ) / 2,
    length: horizontal ? width : depth,
    depth: horizontal ? depth : width,
    axis: horizontal ? 'u' : 'v',
    angle: 0,
    role: 'gap-divider',
  };
}

/**
 * Plans deterministic, path-aligned garden-bed ribbons inside a safe residual
 * meadow mask. Rotated bands use 4 m center beds and bounded 4–12 m segments;
 * staggered room spacing leaves connected open rooms below the A13 area target.
 */
/**
 * Plan residual planting plus bounded path connectors for large exact 1 m gaps.
 * `pathNetworkSegments` must be the already sidewalk-rooted network represented
 * by `pathObstacles`; connector endpoints are accepted only when their 2.4 m
 * caps overlap those rendered surfaces.
 */
export function planUrbanA13ResidualGardenPlan(faceId, meadowQuads, {
  existingFeatures = [],
  pathObstacles = [],
  pathNetworkSegments = [],
  additionalObstacles = [],
  roadEdges = [],
  facePolygon = null,
  cellSize = 2,
  maxBeds = 2_000,
  maxOpenAreaM2 = 100,
  obstacleClearance = .2,
  height = .4,
  seed = faceId,
} = {}) {
  if (typeof faceId !== 'string' || !faceId || !Array.isArray(meadowQuads) || meadowQuads.length > MAX_QUADS
      || meadowQuads.some(quad => !quad || !validPolygon(quad.points))
      || !Array.isArray(existingFeatures) || existingFeatures.length > MAX_OBSTACLES
      || !Array.isArray(pathObstacles) || pathObstacles.length > MAX_OBSTACLES
      || !Array.isArray(pathNetworkSegments) || pathNetworkSegments.length > MAX_OBSTACLES
      || !Array.isArray(additionalObstacles) || additionalObstacles.length > MAX_OBSTACLES
      || !Array.isArray(roadEdges) || roadEdges.length > MAX_OBSTACLES
      || existingFeatures.length + pathObstacles.length + additionalObstacles.length > MAX_OBSTACLES
      || [...existingFeatures, ...pathObstacles, ...additionalObstacles].some(item => !validPolygon(featurePolygon(item)))
      || pathNetworkSegments.some(segment => !segment || !Array.isArray(segment.a) || segment.a.length !== 2
        || !segment.a.every(Number.isFinite) || !Array.isArray(segment.b) || segment.b.length !== 2
        || !segment.b.every(Number.isFinite) || !Number.isFinite(segment.width)
        || segment.width < 1.5 || segment.width > 12
        || Math.hypot(segment.b[0] - segment.a[0], segment.b[1] - segment.a[1]) > 500)
      || roadEdges.some(edge => !Array.isArray(edge?.points) || edge.points.length < 2
        || edge.points.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))
        || (edge.pavedWidthM !== undefined && (!Number.isFinite(edge.pavedWidthM) || edge.pavedWidthM <= 0))
        || (edge.sidewalkWidthM !== undefined && (!Number.isFinite(edge.sidewalkWidthM) || edge.sidewalkWidthM < 0)))
      || (facePolygon !== null && !validPolygon(facePolygon))
      || !Number.isFinite(cellSize) || cellSize <= 0 || cellSize > 4
      || !Number.isInteger(maxBeds) || maxBeds < 0 || maxBeds > 10_000
      || !Number.isFinite(maxOpenAreaM2) || maxOpenAreaM2 < 1 || maxOpenAreaM2 > 10_000
      || !Number.isFinite(obstacleClearance) || obstacleClearance < 0
      || !Number.isFinite(height) || height <= 0
      || (typeof seed !== 'string' && !Number.isFinite(seed))) {
    throw new TypeError('A13 residual gardens need bounded meadow, obstacle, and bed inputs');
  }
  const emptyPlan = diagnostics => Object.freeze({
    beds: Object.freeze([]),
    connectorRoutes: Object.freeze([]),
    connectorQuads: Object.freeze([]),
    connectorSegments: Object.freeze([]),
    remainingGapRaster: null,
    diagnostics: Object.freeze({ faceId, ...diagnostics }),
  });
  if (meadowQuads.length === 0) return emptyPlan({});

  const coverPolygons = meadowQuads.map(quad => quad.points);
  // Candidate beds are bounded by the face polygon, so roads whose widest
  // corridor cannot reach that face cannot affect any placement or gap mask.
  const roadObstacles = roadObstaclePolygons(roadEdgesNearFace(roadEdges, facePolygon));
  const roadObstacleIndex = createPolygonIndex(roadObstacles);
  const accessPathObstacleIndex = createPolygonIndex(pathObstacles.map(featurePolygon).filter(validPolygon));
  const allObstacles = [...existingFeatures, ...pathObstacles, ...additionalObstacles, ...roadObstacles]
    .map(featurePolygon).filter(validPolygon);
  const coverIndex = createPolygonIndex(coverPolygons);
  const obstacleIndex = createPolygonIndex(allObstacles);
  const dividerEmbeddedFeatureKinds = new Set(['tree', 'lamp', 'landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster']);
  const dividerHardObstacleIndex = createPolygonIndex([
    ...existingFeatures.filter(feature => !dividerEmbeddedFeatureKinds.has(feature.kind)).map(featurePolygon),
    ...pathObstacles.map(featurePolygon), ...additionalObstacles.map(featurePolygon), ...roadObstacles,
  ].filter(validPolygon));
  const dividerPlantedObstacleIndex = createPolygonIndex(existingFeatures
    .filter(feature => ['landscapeBed', 'raisedBed', 'gardenIsland'].includes(feature.kind))
    .map(featurePolygon).filter(validPolygon));
  const dividerEmbeddedFeatures = existingFeatures.filter(feature => ['tree', 'lamp'].includes(feature.kind)
    && Number.isFinite(feature.position?.x) && Number.isFinite(feature.position?.z)
    && validPolygon(featurePolygon(feature)));
  const embeddedFeaturesByPolygon = new Map();
  for (const feature of dividerEmbeddedFeatures) {
    const polygon = featurePolygon(feature), features = embeddedFeaturesByPolygon.get(polygon) ?? [];
    features.push(feature);
    embeddedFeaturesByPolygon.set(polygon, features);
  }
  const dividerEmbeddedFeatureIndex = createPolygonIndex([...embeddedFeaturesByPolygon.keys()]);
  const angle = pathAlignedRotation(pathObstacles.map(featurePolygon).filter(validPolygon));
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const bounds = polygonLocalBounds(coverPolygons, angle);
  const totalArea = meadowQuads.reduce((sum, quad) => sum + (Number.isFinite(quad.areaM2) && quad.areaM2 > 0
    ? quad.areaM2 : Math.abs(quad.points.reduce((area, point, index) => {
      const next = quad.points[(index + 1) % quad.points.length];
      return area + point[0] * next[1] - next[0] * point[1];
    }, 0)) / 2), 0);
  if (totalArea <= maxOpenAreaM2) return emptyPlan({ eligibleMaskAreaM2: +totalArea.toFixed(1) });

  const spacingLimit = Math.min(12.2, Math.sqrt(maxOpenAreaM2) + BED_BAND_WIDTH - .8);
  const centerU = bandCenters(bounds.minU, bounds.maxU, seed, 'u', spacingLimit);
  const centerV = bandCenters(bounds.minV, bounds.maxV, seed, 'v', spacingLimit);
  const uSegments = candidateSegments(bounds.minU, bounds.maxU, centerU);
  const vSegments = candidateSegments(bounds.minV, bounds.maxV, centerV);
  const localCandidates = [];
  for (const u of centerU) for (const v of centerV) {
    localCandidates.push({ centerU: u, centerV: v, length: BED_JUNCTION_SIZE, depth: BED_JUNCTION_SIZE, role: 'junction' });
  }
  for (const v of centerV) for (const segment of uSegments) {
    localCandidates.push({ centerU: segment.center, centerV: v, length: segment.length, depth: BED_BAND_WIDTH, role: 'u-band' });
  }
  for (const u of centerU) for (const segment of vSegments) {
    localCandidates.push({ centerU: u, centerV: segment.center, length: segment.length, depth: BED_BAND_WIDTH,
      axis: 'v', role: 'v-band' });
  }
  const ribbonCandidates = maskComponentRibbonCandidates(coverPolygons, coverIndex, angle, faceId, seed, maxBeds, cellSize);
  const coverageCandidates = ribbonCandidates.coverageCandidates ?? [];
  localCandidates.push(...ribbonCandidates);
  if (localCandidates.length > Math.min(MAX_GRID_CANDIDATES, maxBeds * 8 + 20_000)) {
    throw new RangeError('A13 residual garden candidate count exceeds its work bound');
  }

  const beds = [];
  const connectorRoutes = [], connectorQuads = [], connectorSegments = [];
  const placedIndex = createPolygonIndex([]);
  const stats = { faceId, eligibleMaskAreaM2: +totalArea.toFixed(1), ...ribbonCandidates.componentDiagnostics,
    candidates: 0, maskRejected: 0,
    obstacleRejected: 0, overlapRejected: 0, accepted: 0, rejectedPhysical: 0,
    gapDividerIterations: 0, gapDividerBeds: 0, gapDividerRejected: 0, gapDividerRetryPasses: 0,
    gapDividerOpenMaskFallbackBeds: 0, gapDividerBoundarySplits: 0,
    gapDividerRejectReasons: {},
    connectorRouteIterations: 0, connectorRouteCandidates: 0, connectorRouteGeometryQuads: 0,
    connectorRouteAnchorProbes: 0, connectorRoutesAccepted: 0, connectorRouteCellsAccepted: 0,
    connectorRouteClearCells: 0, connectorRouteAnchorCells: 0,
    connectorRouteQuadsAccepted: 0, connectorRouteMaskCellsBlocked: 0,
    connectorRouteLargestBeforeM2: 0, connectorRouteLargestAfterM2: 0,
    connectorRouteRejectReasons: {} };
  const recordBed = (candidate, footprint, candidateAngle) => {
    const bedAngle = candidateAngle + (candidate.axis === 'v' ? Math.PI / 2 : 0);
    const item = { center: transformLocal(candidate.centerU, candidate.centerV, Math.cos(candidateAngle), Math.sin(candidateAngle)), footprint };
    const id = `${faceId}:residual-garden:${candidate.role}:${beds.length}`;
    beds.push(Object.freeze({
      id,
      seed: hashString(`${seed}:${id}`),
      kind: 'landscapeBed',
      role: candidate.role,
      position: Object.freeze({ x: item.center[0], z: item.center[1] }),
      x: item.center[0],
      z: item.center[1],
      rotation: bedAngle,
      width: candidate.length,
      depth: candidate.depth,
      height,
      footprint: Object.freeze(footprint.map(point => Object.freeze(point))),
    }));
    stats.accepted += 1;
    placedIndex.add(footprint);
    return true;
  };
  const accept = candidate => {
    stats.candidates += 1;
    if (beds.length >= maxBeds || candidate.length < MIN_BED_LENGTH - EPSILON
      || candidate.length > MAX_BED_LENGTH + EPSILON || candidate.depth < MIN_BED_DEPTH || candidate.depth > 5) {
      stats.rejectedPhysical += 1;
      return false;
    }
    const candidateAngle = candidate.angle ?? angle;
    const bedAngle = candidateAngle + (candidate.axis === 'v' ? Math.PI / 2 : 0);
    const footprint = rectangleAtLocal(candidate.centerU, candidate.centerV, candidate.length, candidate.depth, candidateAngle, candidate.axis);
    if (!fullFootprintInsideMask(footprint, coverIndex, facePolygon)) {
      stats.maskRejected += 1; return false;
    }
    const footprintBounds = polygonBounds(footprint);
    const clearanceBounds = {
      minX: footprintBounds.minX - obstacleClearance,
      maxX: footprintBounds.maxX + obstacleClearance,
      minZ: footprintBounds.minZ - obstacleClearance,
      maxZ: footprintBounds.maxZ + obstacleClearance,
    };
    if (obstacleIndex.some(clearanceBounds,
      ({ polygon }) => polygonDistance(footprint, polygon) < obstacleClearance - EPSILON)) {
      stats.obstacleRejected += 1;
      return false;
    }
    const accessPathClearanceBounds = {
      minX: footprintBounds.minX - A13_WALKING_CLEARANCE_M,
      maxX: footprintBounds.maxX + A13_WALKING_CLEARANCE_M,
      minZ: footprintBounds.minZ - A13_WALKING_CLEARANCE_M,
      maxZ: footprintBounds.maxZ + A13_WALKING_CLEARANCE_M,
    };
    if (accessPathObstacleIndex.some(accessPathClearanceBounds,
      ({ polygon }) => polygonDistance(footprint, polygon) < A13_WALKING_CLEARANCE_M - EPSILON)) {
      stats.obstacleRejected += 1;
      return false;
    }
    const roadClearanceBounds = {
      minX: footprintBounds.minX - ROAD_PLANTING_CLEARANCE_M,
      maxX: footprintBounds.maxX + ROAD_PLANTING_CLEARANCE_M,
      minZ: footprintBounds.minZ - ROAD_PLANTING_CLEARANCE_M,
      maxZ: footprintBounds.maxZ + ROAD_PLANTING_CLEARANCE_M,
    };
    if (roadObstacleIndex.some(roadClearanceBounds,
      ({ polygon }) => polygonDistance(footprint, polygon) < ROAD_PLANTING_CLEARANCE_M - EPSILON)) {
      stats.obstacleRejected += 1;
      return false;
    }
    if (placedIndex.some(footprintBounds, ({ polygon }) => polygonsOverlapArea(footprint, polygon))) {
      stats.overlapRejected += 1;
      return false;
    }
    return recordBed(candidate, footprint, candidateAngle);
  };

  const plantedGapObstacles = existingFeatures
    .filter(feature => ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind))
    .map(featurePolygon).filter(validPolygon);
  const exactBlockingLayers = [
    additionalObstacles.map(featurePolygon).filter(validPolygon),
    pathObstacles.map(featurePolygon).filter(validPolygon),
    plantedGapObstacles,
    roadObstacles,
  ];
  const gapMask = createResidualGapMask(coverPolygons, coverIndex, facePolygon, exactBlockingLayers);
  if (gapMask) {
    for (const bed of beds) blockResidualGapCells(gapMask.mask, gapMask.columns, gapMask.rows, gapMask.origin, bed.footprint);
    stats.connectorRouteLargestBeforeM2 = analyzeUrbanA13GapComponents(gapMask.mask, gapMask)[0]?.areaM2 ?? 0;
    stats.connectorRouteLargestAfterM2 = stats.connectorRouteLargestBeforeM2;
    if (facePolygon && pathNetworkSegments.length && pathObstacles.length) {
      const initialPathPolygons = pathObstacles.map(featurePolygon).filter(validPolygon);
      const connectorPathSurfaceIndex = createPolygonIndex(initialPathPolygons);
      const embeddedFeatureKinds = new Set(['tree', 'lamp']);
      const connectorHardObstacleIndex = createPolygonIndex([
        ...existingFeatures.filter(feature => !['tree', 'lamp', 'landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster']
          .includes(feature.kind)).map(featurePolygon),
        ...additionalObstacles.map(featurePolygon),
        ...roadObstacles,
      ].filter(validPolygon));
      const connectorPlantedObstacleIndex = createPolygonIndex(plantedGapObstacles);
      const connectorEmbeddedFeatureIndex = createPolygonIndex(existingFeatures
        .filter(feature => embeddedFeatureKinds.has(feature.kind)).map(featurePolygon).filter(validPolygon));
      const rootedNetworkSegments = [...pathNetworkSegments];
      for (let iteration = 0; iteration < MAX_CONNECTOR_ROUTE_ITERATIONS; iteration += 1) {
        const gapComponentsBefore = analyzeUrbanA13GapComponents(gapMask.mask, gapMask);
        const largest = gapComponentsBefore[0];
        if (!largest || largest.areaM2 <= maxOpenAreaM2) break;
        const totalOpenAreaBeforeM2 = gapComponentsBefore.reduce((sum, component) => sum + component.areaM2, 0);
        const { minColumn, maxColumn, minRow, maxRow } = largest.bounds;
        const cropColumns = maxColumn - minColumn + 1, cropRows = maxRow - minRow + 1;
        const cropMask = new Uint8Array(cropColumns * cropRows);
        for (let row = 0; row < cropRows; row += 1) {
          const sourceStart = (minRow + row) * gapMask.columns + minColumn;
          cropMask.set(gapMask.mask.subarray(sourceStart, sourceStart + cropColumns), row * cropColumns);
        }
        const cropOrigin = [gapMask.origin[0] + minColumn, gapMask.origin[1] + minRow];
        const routeMask = connectorRouteClearanceMask(cropMask, cropColumns, cropRows, cropOrigin, {
          facePolygon,
          hardObstacleIndex: connectorHardObstacleIndex,
          plantedObstacleIndex: connectorPlantedObstacleIndex,
          embeddedFeatureIndex: connectorEmbeddedFeatureIndex,
          width: CONNECTOR_ROUTE_WIDTH_M,
          clearance: obstacleClearance,
        });
        stats.connectorRouteClearCells += routeMask.reduce((sum, value) => sum + value, 0);
        const anchorPlan = connectorRouteAnchors(routeMask, cropColumns, cropRows, cropOrigin,
          rootedNetworkSegments, connectorPathSurfaceIndex);
        stats.connectorRouteAnchorCells += anchorPlan.anchors.length;
        stats.connectorRouteAnchorProbes += anchorPlan.probes;
        if (anchorPlan.anchors.length < 2) break;
        const anchorGroups = connectorAnchorGroups(routeMask, cropColumns, cropRows, anchorPlan.anchors);
        if (!anchorGroups.length) break;
        const endpointPlans = anchorGroups.slice(0, MAX_CONNECTOR_ANCHOR_GROUPS)
          .flatMap(group => splitConnectorAnchors(group.anchors, cropColumns, cropRows, gapMask.cellSize));
        if (!endpointPlans.length) break;
        stats.connectorRouteIterations += 1;
        const routeCandidates = [];
        const routeCandidateKeys = new Set();
        for (const endpoints of endpointPlans) {
          const candidates = planUrbanA13MaskRouteCandidates(routeMask, {
            columns: cropColumns,
            rows: cropRows,
            startCells: endpoints.startCells,
            endCells: endpoints.endCells,
            maxCandidates: Math.ceil(MAX_CONNECTOR_ROUTE_CANDIDATES / endpointPlans.length),
            maxExpandedCells: CONNECTOR_MAX_ROUTE_EXPANSIONS,
            maxRouteCells: MAX_CONNECTOR_ROUTE_CELLS,
            maxRoutePairProbes: CONNECTOR_MAX_ROUTE_PAIR_PROBES,
            maxCandidateRouteCells: CONNECTOR_MAX_STORED_ROUTE_CELLS,
          });
          for (const candidate of candidates) {
            const key = candidate.startCell <= candidate.endCell ? String(candidate.startCell)+':'+candidate.endCell : String(candidate.endCell)+':'+candidate.startCell;
            if (routeCandidateKeys.has(key)) continue;
            routeCandidateKeys.add(key);
            routeCandidates.push(candidate);
          }
        }
        stats.connectorRouteCandidates += routeCandidates.length;
        let bestRoutePlan = null, geometryQuadsThisIteration = 0;
        const simulatedMask = new Uint8Array(gapMask.mask.length);
        for (const route of routeCandidates) {
          if (route.cells.length < CONNECTOR_MIN_ROUTE_CELLS) {
            stats.connectorRouteRejectReasons['short-route'] = (stats.connectorRouteRejectReasons['short-route'] ?? 0) + 1;
            continue;
          }
          const geometry = buildUrbanA13RouteGeometry(route, {
            columns: cropColumns,
            rows: cropRows,
            origin: cropOrigin,
            cellSizeM: gapMask.cellSize,
            width: CONNECTOR_ROUTE_WIDTH_M,
          });
          geometryQuadsThisIteration += geometry.quads.length;
          stats.connectorRouteGeometryQuads += geometry.quads.length;
          if (geometryQuadsThisIteration > MAX_CONNECTOR_ROUTE_QUADS_PER_ITERATION) {
            stats.connectorRouteRejectReasons['geometry-budget'] = (stats.connectorRouteRejectReasons['geometry-budget'] ?? 0) + 1;
            break;
          }
          if (!routeEndpointOverlapsPath(geometry, 'start', connectorPathSurfaceIndex)
              || !routeEndpointOverlapsPath(geometry, 'end', connectorPathSurfaceIndex)) {
            stats.connectorRouteRejectReasons['path-connection'] = (stats.connectorRouteRejectReasons['path-connection'] ?? 0) + 1;
            continue;
          }
          let rejectReason = null;
          for (const quad of geometry.quads) {
            if (!fullFootprintInsideFace(quad, facePolygon)) {
              rejectReason = 'face-boundary'; break;
            }
            const quadBounds = polygonBounds(quad);
            const clearanceBounds = {
              minX: quadBounds.minX - obstacleClearance,
              maxX: quadBounds.maxX + obstacleClearance,
              minZ: quadBounds.minZ - obstacleClearance,
              maxZ: quadBounds.maxZ + obstacleClearance,
            };
            if (connectorHardObstacleIndex.some(clearanceBounds,
              ({ polygon }) => polygonDistance(quad, polygon) < obstacleClearance - EPSILON)) {
              rejectReason = 'hard-obstacle-clearance'; break;
            }
            const plantedClearanceBounds = {
              minX: quadBounds.minX - A13_WALKING_CLEARANCE_M,
              maxX: quadBounds.maxX + A13_WALKING_CLEARANCE_M,
              minZ: quadBounds.minZ - A13_WALKING_CLEARANCE_M,
              maxZ: quadBounds.maxZ + A13_WALKING_CLEARANCE_M,
            };
            if (connectorPlantedObstacleIndex.some(plantedClearanceBounds,
              ({ polygon }) => polygonDistance(quad, polygon) < A13_WALKING_CLEARANCE_M - EPSILON)
                || placedIndex.some(plantedClearanceBounds,
                  ({ polygon }) => polygonDistance(quad, polygon) < A13_WALKING_CLEARANCE_M - EPSILON)) {
              rejectReason = 'planted-bed-clearance'; break;
            }
            if (connectorEmbeddedFeatureIndex.some(clearanceBounds,
              ({ polygon }) => polygonDistance(quad, polygon) < obstacleClearance - EPSILON)) {
              rejectReason = 'tree-or-lamp-clearance'; break;
            }
            const roadClearanceBounds = {
              minX: quadBounds.minX - ROAD_PLANTING_CLEARANCE_M,
              maxX: quadBounds.maxX + ROAD_PLANTING_CLEARANCE_M,
              minZ: quadBounds.minZ - ROAD_PLANTING_CLEARANCE_M,
              maxZ: quadBounds.maxZ + ROAD_PLANTING_CLEARANCE_M,
            };
            if (roadObstacleIndex.some(roadClearanceBounds,
              ({ polygon }) => polygonDistance(quad, polygon) < ROAD_PLANTING_CLEARANCE_M - EPSILON)) {
              rejectReason = 'road-clearance'; break;
            }
          }
          if (rejectReason) {
            stats.connectorRouteRejectReasons[rejectReason] = (stats.connectorRouteRejectReasons[rejectReason] ?? 0) + 1;
            continue;
          }
          let cellsBlocked = 0;
          simulatedMask.set(gapMask.mask);
          for (const quad of geometry.quads) {
            cellsBlocked += blockResidualGapCells(simulatedMask, gapMask.columns, gapMask.rows, gapMask.origin, quad);
          }
          const simulatedComponents = cellsBlocked > 0
            ? analyzeUrbanA13GapComponents(simulatedMask, gapMask) : [];
          const simulatedLargest = simulatedComponents[0]?.areaM2 ?? 0;
          const simulatedOpenAreaM2 = simulatedComponents.reduce((sum, component) => sum + component.areaM2, 0);
          if (cellsBlocked === 0 || (simulatedLargest >= largest.areaM2
              && simulatedOpenAreaM2 >= totalOpenAreaBeforeM2)) {
            stats.connectorRouteRejectReasons['no-improvement'] = (stats.connectorRouteRejectReasons['no-improvement'] ?? 0) + 1;
            continue;
          }
          const isBetter = !bestRoutePlan || simulatedLargest < bestRoutePlan.afterAreaM2
            || (simulatedLargest === bestRoutePlan.afterAreaM2
              && simulatedOpenAreaM2 < bestRoutePlan.afterOpenAreaM2)
            || (simulatedLargest === bestRoutePlan.afterAreaM2
              && simulatedOpenAreaM2 === bestRoutePlan.afterOpenAreaM2
              && route.cells.length < bestRoutePlan.route.cells.length)
            || (simulatedLargest === bestRoutePlan.afterAreaM2
              && simulatedOpenAreaM2 === bestRoutePlan.afterOpenAreaM2
              && route.cells.length === bestRoutePlan.route.cells.length
              && (route.startCell < bestRoutePlan.route.startCell
                || (route.startCell === bestRoutePlan.route.startCell && route.endCell < bestRoutePlan.route.endCell)));
          if (isBetter) bestRoutePlan = { route, geometry, cellsBlocked,
            afterAreaM2: simulatedLargest, afterOpenAreaM2: simulatedOpenAreaM2 };
        }
        if (!bestRoutePlan) break;
        const globalCells = bestRoutePlan.route.cells.map(cell => {
          const row = Math.floor(cell / cropColumns), column = cell - row * cropColumns;
          return (minRow + row) * gapMask.columns + minColumn + column;
        });
        connectorRoutes.push(Object.freeze({
          startCell: globalCells[0],
          endCell: globalCells.at(-1),
          cells: Object.freeze(globalCells),
          width: CONNECTOR_ROUTE_WIDTH_M,
          points: bestRoutePlan.geometry.points,
        }));
        for (const quad of bestRoutePlan.geometry.quads) {
          blockResidualGapCells(gapMask.mask, gapMask.columns, gapMask.rows, gapMask.origin, quad);
          connectorQuads.push(quad);
          connectorPathSurfaceIndex.add(quad);
          accessPathObstacleIndex.add(quad);
          obstacleIndex.add(quad);
          dividerHardObstacleIndex.add(quad);
        }
        connectorSegments.push(...bestRoutePlan.geometry.networkSegments);
        rootedNetworkSegments.push(...bestRoutePlan.geometry.networkSegments);
        stats.connectorRoutesAccepted += 1;
        stats.connectorRouteCellsAccepted += bestRoutePlan.route.cells.length;
        stats.connectorRouteQuadsAccepted += bestRoutePlan.geometry.quads.length;
        stats.connectorRouteMaskCellsBlocked += bestRoutePlan.cellsBlocked;
        stats.connectorRouteLargestAfterM2 = bestRoutePlan.afterAreaM2;
      }
    }
  }

  // Crossings are planted first; band segments terminate exactly at these beds,
  // creating irregular, walkable garden rooms without overlapping the shells.
  for (const candidate of localCandidates) if (candidate.role === 'junction') accept(candidate);
  for (const candidate of localCandidates) if (candidate.role !== 'junction') accept(candidate);
  // After the room-forming ribbons, seed any otherwise-empty world-aligned
  // 12 m mask cells. This improves spatial reach without disrupting the bed
  // bands that keep open residual rooms below the target area.
  for (const group of coverageCandidates) {
    if (beds.length >= maxBeds) break;
    for (const candidate of group.candidates) {
      const before = beds.length;
      accept(candidate);
      if (beds.length > before) break;
    }
  }

  if (gapMask) {
    for (const bed of beds) blockResidualGapCells(gapMask.mask, gapMask.columns, gapMask.rows, gapMask.origin, bed.footprint);
    for (let iteration = 0; iteration < MAX_GAP_DIVIDER_ITERATIONS && beds.length < maxBeds; iteration += 1) {
      // Geometry checks stay at the caller; the bounded helper tries the next
      // component only after every cut and offset for this one is rejected.
      const dividerTrialMasks = new WeakMap();
      const dividerSearch = searchUrbanA13GapDividerFallback(gapMask.mask, {
        ...gapMask,
        targetAreaM2: maxOpenAreaM2,
        maxSegmentLengthM: MAX_BED_LENGTH,
        bedWidthM: MIN_BED_DEPTH,
        maxCandidateCuts: 96,
        maxComponents: MAX_GAP_DIVIDER_COMPONENTS_PER_ITERATION,
      }, (divider, { target }) => {
            const candidates = divider.segments.map(gapDividerBedCandidate);
            const stagedIndex = createPolygonIndex([]);
            const staged = [];
            const skippedSegments = {};
            for (const candidate of candidates) {
              let rejectReason = null;
              if (beds.length + staged.length >= maxBeds) rejectReason = 'bed-cap';
              else if (candidate.length < MIN_BED_LENGTH - EPSILON || candidate.length > MAX_BED_LENGTH + EPSILON
                  || candidate.depth < MIN_BED_DEPTH || candidate.depth > 5) rejectReason = 'physical-size';
              if (rejectReason) {
                skippedSegments[rejectReason] = (skippedSegments[rejectReason] ?? 0) + 1;
                continue;
              }
              const footprint = rectangleAtLocal(candidate.centerU, candidate.centerV, candidate.length,
                candidate.depth, candidate.angle, candidate.axis);
              const coverMaskAccepted = fullFootprintInsideMask(footprint, coverIndex, facePolygon);
              const openGapFallbackAccepted = !coverMaskAccepted
                && fullFootprintInsideOpenGapMask(footprint, gapMask, facePolygon);
              if (!coverMaskAccepted && !openGapFallbackAccepted) rejectReason = 'mask';
              const footprintBounds = polygonBounds(footprint);
              const clearanceBounds = {
                minX: footprintBounds.minX - obstacleClearance,
                maxX: footprintBounds.maxX + obstacleClearance,
                minZ: footprintBounds.minZ - obstacleClearance,
                maxZ: footprintBounds.maxZ + obstacleClearance,
              };
              if (!rejectReason && dividerHardObstacleIndex.some(clearanceBounds,
                ({ polygon }) => polygonDistance(footprint, polygon) < obstacleClearance - EPSILON)) rejectReason = 'obstacle-clearance';
              const accessPathClearanceBounds = {
                minX: footprintBounds.minX - A13_WALKING_CLEARANCE_M,
                maxX: footprintBounds.maxX + A13_WALKING_CLEARANCE_M,
                minZ: footprintBounds.minZ - A13_WALKING_CLEARANCE_M,
                maxZ: footprintBounds.maxZ + A13_WALKING_CLEARANCE_M,
              };
              if (!rejectReason && accessPathObstacleIndex.some(accessPathClearanceBounds,
                ({ polygon }) => polygonDistance(footprint, polygon) < A13_WALKING_CLEARANCE_M - EPSILON)) {
                rejectReason = 'access-path-walking-clearance';
              }
              const roadClearanceBounds = {
                minX: footprintBounds.minX - ROAD_PLANTING_CLEARANCE_M,
                maxX: footprintBounds.maxX + ROAD_PLANTING_CLEARANCE_M,
                minZ: footprintBounds.minZ - ROAD_PLANTING_CLEARANCE_M,
                maxZ: footprintBounds.maxZ + ROAD_PLANTING_CLEARANCE_M,
              };
              if (!rejectReason && roadObstacleIndex.some(roadClearanceBounds,
                ({ polygon }) => polygonDistance(footprint, polygon) < ROAD_PLANTING_CLEARANCE_M - EPSILON)) {
                rejectReason = 'road-clearance';
              }
              if (!rejectReason && dividerPlantedObstacleIndex.some(footprintBounds,
                ({ polygon }) => polygonsOverlapArea(footprint, polygon))) rejectReason = 'existing-bed-overlap';
              if (!rejectReason && dividerEmbeddedFeatureIndex.some(clearanceBounds, ({ polygon }) =>
                embeddedFeaturesByPolygon.get(polygon).some(feature => {
                  const center = [feature.position.x, feature.position.z];
                  if (pointInPolygon(center, footprint)) return false;
                  return polygonDistance(footprint, polygon) < obstacleClearance - EPSILON;
                }))) rejectReason = 'tree-or-lamp-clearance';
              if (!rejectReason && placedIndex.some(footprintBounds,
                ({ polygon }) => polygonsOverlapArea(footprint, polygon))) rejectReason = 'placed-bed-overlap';
              if (!rejectReason && stagedIndex.some(footprintBounds,
                ({ polygon }) => polygonsOverlapArea(footprint, polygon))) rejectReason = 'divider-overlap';
              if (rejectReason) {
                skippedSegments[rejectReason] = (skippedSegments[rejectReason] ?? 0) + 1;
                continue;
              }
              staged.push({ candidate, footprint, openGapFallbackAccepted });
              stagedIndex.add(footprint);
            }
            let simulatedMask = dividerTrialMasks.get(target.mask);
            if (!simulatedMask) {
              simulatedMask = new Uint8Array(target.mask.length);
              dividerTrialMasks.set(target.mask, simulatedMask);
            }
            simulatedMask.set(target.mask);
            let cellsBlocked = 0;
            for (const item of staged) {
              cellsBlocked += blockResidualGapCells(simulatedMask, target.columns, target.rows, target.origin, item.footprint);
            }
            const simulatedComponents = cellsBlocked > 0
              ? analyzeUrbanA13GapComponents(simulatedMask, { columns: target.columns, rows: target.rows }) : [];
            const simulatedLargest = simulatedComponents[0]?.areaM2 ?? target.areaM2;
            if (cellsBlocked === 0 || simulatedComponents.length < 2 || simulatedLargest >= target.areaM2) {
              stats.gapDividerRejected += 1;
              const reason = cellsBlocked === 0 ? Object.keys(skippedSegments)[0] ?? 'no-mask-cells'
                : simulatedComponents.length < 2 ? 'no-boundary-to-boundary-split' : 'no-improvement';
              stats.gapDividerRejectReasons[reason] = (stats.gapDividerRejectReasons[reason] ?? 0) + 1;
              return null;
            }
            return { staged, afterAreaM2: simulatedLargest, afterComponentCount: simulatedComponents.length,
              skippedSegments };
      });
      stats.gapDividerRetryPasses += dividerSearch.offsetRetries;
      const bestDividerPlan = dividerSearch.plan;
      if (!bestDividerPlan) break;
      for (const [reason, count] of Object.entries(bestDividerPlan.skippedSegments)) {
        stats.gapDividerRejectReasons[reason] = (stats.gapDividerRejectReasons[reason] ?? 0) + count;
      }
      for (const item of bestDividerPlan.staged) {
          stats.candidates += 1;
          recordBed(item.candidate, item.footprint, item.candidate.angle);
          if (item.openGapFallbackAccepted) stats.gapDividerOpenMaskFallbackBeds += 1;
          blockResidualGapCells(gapMask.mask, gapMask.columns, gapMask.rows, gapMask.origin, item.footprint);
      }
      stats.gapDividerIterations += 1;
      stats.gapDividerBeds += bestDividerPlan.staged.length;
      stats.gapDividerBoundarySplits += 1;
    }

  }
  if (typeof process !== 'undefined' && process.env?.A13_GARDEN_DIAGNOSTICS === '1') {
    if (gapMask) {
      const remainingComponents = analyzeUrbanA13GapComponents(gapMask.mask, gapMask);
      stats.gapMaskRemainingAreaM2 = gapMask.mask.reduce((sum, value) => sum + value, 0);
      stats.gapMaskLargestRemainingAreaM2 = remainingComponents[0]?.areaM2 ?? 0;
      stats.gapMaskComponentsOverTarget = remainingComponents.filter(component => component.areaM2 > maxOpenAreaM2).length;
    }
    console.error(JSON.stringify(stats));
  }
  return Object.freeze({
    beds: Object.freeze(beds),
    connectorRoutes: Object.freeze(connectorRoutes),
    connectorQuads: Object.freeze(connectorQuads),
    connectorSegments: Object.freeze(connectorSegments),
    remainingGapRaster: gapMask ? Object.freeze({
      open: Uint8Array.from(gapMask.mask),
      columns: gapMask.columns,
      rows: gapMask.rows,
      bounds: Object.freeze({
        minX: gapMask.origin[0], minZ: gapMask.origin[1],
        maxX: gapMask.origin[0] + gapMask.columns,
        maxZ: gapMask.origin[1] + gapMask.rows,
      }),
      cellSizeM: 1,
    }) : null,
    diagnostics: Object.freeze({
      ...stats,
      gapDividerRejectReasons: Object.freeze({ ...stats.gapDividerRejectReasons }),
      connectorRouteRejectReasons: Object.freeze({ ...stats.connectorRouteRejectReasons }),
    }),
  });
}

/** Backwards-compatible beds-only interface for existing world planners. */
export function planUrbanA13ResidualGardenBeds(faceId, meadowQuads, options = {}) {
  return planUrbanA13ResidualGardenPlan(faceId, meadowQuads, options).beds;
}
