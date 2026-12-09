const EPSILON = 1e-8;
const MAX_FACE_VERTICES = 512;
const MAX_BOUNDARY_SEGMENTS = 1024;
const MAX_POLYGONS = 20000;
const MAX_ROAD_EDGES = 4096;
const MAX_ROAD_POINTS = 2048;
const MAX_ROAD_SEGMENTS = 20000;
const MAX_RECT_SIDE_M = 12;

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

function createPolygonIndex(polygons, bounds, bucketSize = 24) {
  const buckets = new Map();
  for (const polygon of polygons) {
    const polygonBoundsValue = polygonBounds(polygon);
    if (polygonBoundsValue.maxX < bounds.minX || polygonBoundsValue.minX > bounds.maxX
        || polygonBoundsValue.maxZ < bounds.minZ || polygonBoundsValue.minZ > bounds.maxZ) continue;
    const entry = { polygon, bounds: polygonBoundsValue };
    const minX = Math.floor(Math.max(polygonBoundsValue.minX, bounds.minX) / bucketSize);
    const maxX = Math.floor(Math.min(polygonBoundsValue.maxX, bounds.maxX) / bucketSize);
    const minZ = Math.floor(Math.max(polygonBoundsValue.minZ, bounds.minZ) / bucketSize);
    const maxZ = Math.floor(Math.min(polygonBoundsValue.maxZ, bounds.maxZ) / bucketSize);
    for (let x = minX; x <= maxX; x += 1) {
      for (let z = minZ; z <= maxZ; z += 1) {
        const key = `${x}:${z}`, bucket = buckets.get(key) ?? [];
        bucket.push(entry);
        buckets.set(key, bucket);
      }
    }
  }
  const query = queryBounds => {
    const minX = Math.floor(Math.max(queryBounds.minX, bounds.minX) / bucketSize);
    const maxX = Math.floor(Math.min(queryBounds.maxX, bounds.maxX) / bucketSize);
    const minZ = Math.floor(Math.max(queryBounds.minZ, bounds.minZ) / bucketSize);
    const maxZ = Math.floor(Math.min(queryBounds.maxZ, bounds.maxZ) / bucketSize);
    const found = new Set();
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      for (const entry of buckets.get(`${x}:${z}`) ?? []) found.add(entry);
    }
    return [...found].filter(({ bounds: polygonBox }) => polygonBox.maxX >= queryBounds.minX
      && polygonBox.minX <= queryBounds.maxX && polygonBox.maxZ >= queryBounds.minZ
      && polygonBox.minZ <= queryBounds.maxZ);
  };
  query.pointCandidates = point => buckets.get(`${Math.floor(point[0] / bucketSize)}:${Math.floor(point[1] / bucketSize)}`) ?? [];
  return query;
}

function rectCorners(bounds) {
  return [[bounds.minX, bounds.minZ], [bounds.maxX, bounds.minZ],
    [bounds.maxX, bounds.maxZ], [bounds.minX, bounds.maxZ]];
}

function pointInRect(point, bounds, inclusive = true) {
  return inclusive
    ? point[0] >= bounds.minX - EPSILON && point[0] <= bounds.maxX + EPSILON
      && point[1] >= bounds.minZ - EPSILON && point[1] <= bounds.maxZ + EPSILON
    : point[0] > bounds.minX + EPSILON && point[0] < bounds.maxX - EPSILON
      && point[1] > bounds.minZ + EPSILON && point[1] < bounds.maxZ - EPSILON;
}

function segmentCrossesRectInterior(a, b, bounds) {
  // Liang-Barsky clipping; boundary-only contact does not leave the polygon.
  const dx = b[0] - a[0], dz = b[1] - a[1];
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, a[0] - bounds.minX], [dx, bounds.maxX - a[0]],
    [-dz, a[1] - bounds.minZ], [dz, bounds.maxZ - a[1]]]) {
    if (Math.abs(p) <= EPSILON) { if (q < -EPSILON) return false; continue; }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1 + EPSILON) return false;
  }
  if ((t1 - t0) * Math.hypot(dx, dz) <= EPSILON) return false;
  const middle = (t0 + t1) / 2;
  return pointInRect([a[0] + dx * middle, a[1] + dz * middle], bounds, false);
}

function rectInsidePolygon(bounds, polygon) {
  const corners = rectCorners(bounds);
  const center = [(bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2];
  if (!corners.every(point => pointInPolygon(point, polygon)) || !pointInPolygon(center, polygon)) return false;
  for (let index = 0; index < polygon.length; index += 1) {
    if (segmentCrossesRectInterior(polygon[index], polygon[(index + 1) % polygon.length], bounds)) return false;
  }
  return true;
}

function polygonOverlapsRect(polygon, bounds) {
  if (polygon.some(point => pointInRect(point, bounds))) return true;
  const corners = rectCorners(bounds);
  if (corners.some(point => pointInPolygon(point, polygon))) return true;
  for (let index = 0; index < polygon.length; index += 1) {
    if (segmentCrossesRectInterior(polygon[index], polygon[(index + 1) % polygon.length], bounds)) return true;
  }
  return false;
}

function parcelPolygon(parcel) {
  if (validPolygon(parcel?.polygon)) return parcel.polygon;
  const width = parcel?.width ?? parcel?.w, depth = parcel?.depth ?? parcel?.d;
  const center = parcel?.center ?? [parcel?.x, parcel?.z];
  const rotation = parcel?.rotation ?? 0;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(depth) || depth <= 0
      || !Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite)
      || !Number.isFinite(rotation)) return null;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center[0] + cosine * x + sine * z, center[1] - sine * x + cosine * z];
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

function surfacePolygon(surface) {
  return Array.isArray(surface) ? surface : surface?.polygon ?? surface?.footprint ?? null;
}

/**
 * Rasterizes the A13 residual-ground mask and compresses safe cells to
 * world-space rectangles. The default requires a whole cell clear of all
 * boundaries; center-sampled mode matches the A13 audit mask while downstream
 * planting placement still validates full footprints against those obstacles.
 */
export function planUrbanA13MeadowCover(face, {
  parcels = [], pathQuads = [], plantedSurfaces = [], roadEdges = [], cellSize = 2, maxCells = 50000,
  safetyMode = 'full-footprint',
} = {}) {
  const roadSegmentCount = Array.isArray(roadEdges)
    ? roadEdges.reduce((sum, edge) => sum + Math.max(0, (edge?.points?.length ?? 0) - 1), 0) : Infinity;
  if (!face || !validPolygon(face.polygon) || face.polygon.length > MAX_FACE_VERTICES
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length > MAX_BOUNDARY_SEGMENTS
      || !Array.isArray(parcels) || !Array.isArray(pathQuads) || !Array.isArray(plantedSurfaces)
      || !Array.isArray(roadEdges) || roadEdges.length > MAX_ROAD_EDGES || roadSegmentCount > MAX_ROAD_SEGMENTS
      || !['full-footprint', 'center-sampled'].includes(safetyMode)
      || parcels.length + pathQuads.length + plantedSurfaces.length > MAX_POLYGONS
      || !Number.isFinite(cellSize) || cellSize <= 0
      || cellSize > MAX_RECT_SIDE_M
      || !Number.isInteger(maxCells) || maxCells < 1 || maxCells > 1_000_000
      || pathQuads.some(polygon => !validPolygon(polygon))
      || roadEdges.some(edge => !Array.isArray(edge?.points) || edge.points.length < 2 || edge.points.length > MAX_ROAD_POINTS
        || edge.points.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))
        || (Object.hasOwn(edge, 'pavedWidthM') && (!Number.isFinite(edge.pavedWidthM) || edge.pavedWidthM <= 0))
        || (edge.sidewalkWidthM !== undefined && (!Number.isFinite(edge.sidewalkWidthM) || edge.sidewalkWidthM < 0)))
      || face.boundarySegments.some(segment => !Array.isArray(segment.a) || segment.a.length !== 2
        || !segment.a.every(Number.isFinite) || !Array.isArray(segment.b) || segment.b.length !== 2
        || !segment.b.every(Number.isFinite))) {
    throw new TypeError('A13 meadow cover needs bounded face, parcel, path, and planting inputs');
  }

  const faceBounds = polygonBounds(face.polygon);
  const columns = Math.ceil((faceBounds.maxX - faceBounds.minX) / cellSize);
  const rows = Math.ceil((faceBounds.maxZ - faceBounds.minZ) / cellSize);
  if (!Number.isSafeInteger(columns * rows) || columns * rows > maxCells) {
    throw new RangeError(`A13 meadow cover mask exceeds maxCells (${maxCells})`);
  }

  const parcelPolygons = parcels.filter(parcel => parcel?.hub === undefined || parcel.hub === face.regionId)
    .map(parcelPolygon).filter(Boolean);
  const plantPolygons = plantedSurfaces.map(surfacePolygon).filter(validPolygon);
  const roadPolygons = face.boundarySegments.flatMap(segment => (segment.roads ?? []).map(road => {
    const pavedHalfWidth = Number.isFinite(road.pavedWidthM) && road.pavedWidthM > 0 ? road.pavedWidthM / 2 : 3.8;
    return corridorPolygon(segment.a, segment.b, pavedHalfWidth + (road.sidewalk ? 2.5 : 0));
  }));
  for (const road of roadEdges) {
    const halfWidth = (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8)
      + (road.sidewalk ? (road.sidewalkWidthM ?? 2.5) : 0);
    for (let index = 1; index < road.points.length; index += 1) {
      roadPolygons.push(corridorPolygon(road.points[index - 1], road.points[index], halfWidth));
    }
  }
  const obstacles = [...parcelPolygons, ...pathQuads, ...plantPolygons, ...roadPolygons];
  const obstacleIndex = createPolygonIndex(obstacles, faceBounds);
  const maxColumnsPerQuad = Math.max(1, Math.floor(MAX_RECT_SIDE_M / cellSize + EPSILON));
  const maxRowsPerQuad = maxColumnsPerQuad;

  // A row is stored as half-open [startColumn, endColumn) runs.
  const active = new Map(), rectangles = [];
  const finish = (span, firstRow, lastRow) => {
    const x0 = faceBounds.minX + span[0] * cellSize, x1 = faceBounds.minX + span[1] * cellSize;
    const z0 = faceBounds.minZ + firstRow * cellSize, z1 = faceBounds.minZ + lastRow * cellSize;
    rectangles.push([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  };
  for (let row = 0; row < rows; row += 1) {
    const spans = [];
    let runStart = -1;
    for (let column = 0; column < columns; column += 1) {
      const x0 = faceBounds.minX + column * cellSize, z0 = faceBounds.minZ + row * cellSize;
      const cell = { minX: x0, minZ: z0, maxX: x0 + cellSize, maxZ: z0 + cellSize };
      const center = [(cell.minX + cell.maxX) / 2, (cell.minZ + cell.maxZ) / 2];
      let safe;
      if (safetyMode === 'center-sampled') {
        let blocked = false;
        for (const { polygon, bounds: obstacleBounds } of obstacleIndex.pointCandidates(center)) {
          if (center[0] < obstacleBounds.minX || center[0] > obstacleBounds.maxX
              || center[1] < obstacleBounds.minZ || center[1] > obstacleBounds.maxZ) continue;
          if (pointInPolygon(center, polygon)) { blocked = true; break; }
        }
        safe = pointInPolygon(center, face.polygon) && !blocked;
      } else {
        const candidates = obstacleIndex(cell);
        safe = rectInsidePolygon(cell, face.polygon)
          && !candidates.some(({ polygon }) => polygonOverlapsRect(polygon, cell));
      }
      if (safe && runStart < 0) runStart = column;
      if (!safe && runStart >= 0) {
        for (let start = runStart; start < column; start += maxColumnsPerQuad) {
          spans.push([start, Math.min(column, start + maxColumnsPerQuad)]);
        }
        runStart = -1;
      }
    }
    if (runStart >= 0) for (let start = runStart; start < columns; start += maxColumnsPerQuad) {
      spans.push([start, Math.min(columns, start + maxColumnsPerQuad)]);
    }
    const currentKeys = new Set(spans.map(span => `${span[0]}:${span[1]}`));
    for (const [key, firstRow] of active) if (!currentKeys.has(key) || row - firstRow >= maxRowsPerQuad) {
      finish(key.split(':').map(Number), firstRow, row);
      active.delete(key);
    }
    for (const span of spans) {
      const key = `${span[0]}:${span[1]}`;
      if (!active.has(key)) active.set(key, row);
    }
  }
  for (const [key, firstRow] of active) finish(key.split(':').map(Number), firstRow, rows);

  rectangles.sort((a, b) => a[0][1] - b[0][1] || a[0][0] - b[0][0] || a[2][1] - b[2][1] || a[2][0] - b[2][0]);
  return Object.freeze(rectangles.map(points => {
    const frozenPoints = Object.freeze(points.map(point => Object.freeze(point)));
    const width = Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]);
    const depth = Math.hypot(points[3][0] - points[0][0], points[3][1] - points[0][1]);
    return Object.freeze({ points: frozenPoints, areaM2: width * depth });
  }));
}
