const EPSILON = 1e-8;
const MAX_FACE_VERTICES = 512;
const MAX_BOUNDARY_SEGMENTS = 1024;
const MAX_POLYGONS = 20000;
const MAX_ROAD_EDGES = 4096;
const MAX_ROAD_POINTS = 2048;
const MAX_ROAD_SEGMENTS = 20000;
const MAX_RECT_SIDE_M = 12;
// These geometry inputs are shared across repeated face rasterizations in the
// layout worker. Keep polygon conversion results by input object, while
// validating the small source tuple before reuse so edits to mutable inputs
// cannot leave stale collision masks behind.
const parcelPolygonCache = new WeakMap();
const roadEdgePolygonCache = new WeakMap();
const boundaryRoadPolygonCache = new WeakMap();
const staticObstacleIndexCache = new WeakMap();
const preparedStaticQueryData = new WeakMap();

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

function pointOnSegmentXY(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? ((x - a[0]) * dx + (z - a[1]) * dz) / lengthSquared : 0;
  return t >= -EPSILON && t <= 1 + EPSILON
    && Math.abs(dx * (z - a[1]) - dz * (x - a[0])) <= 1e-7 * Math.max(1, Math.sqrt(lengthSquared));
}

function pointInPolygonXY(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[j], b = polygon[i];
    if (pointOnSegmentXY(x, z, a, b)) return true;
    if ((a[1] > z) !== (b[1] > z)
        && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function preparePolygonEdges(polygon) {
  return polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
    return { a, b, dx, dz, lengthSquared, length: Math.sqrt(lengthSquared) };
  });
}

function pointOnPreparedSegmentXY(x, z, edge) {
  const { a, dx, dz, lengthSquared, length } = edge;
  const t = lengthSquared > EPSILON
    ? ((x - a[0]) * dx + (z - a[1]) * dz) / lengthSquared : 0;
  return t >= -EPSILON && t <= 1 + EPSILON
    && Math.abs(dx * (z - a[1]) - dz * (x - a[0])) <= 1e-7 * Math.max(1, length);
}

function pointInPreparedPolygonXY(x, z, edges) {
  let inside = false;
  for (const edge of edges) {
    const { a, b, dx, dz } = edge;
    if (pointOnPreparedSegmentXY(x, z, edge)) return true;
    if ((a[1] > z) !== (b[1] > z)
        && x < dx * (z - a[1]) / dz + a[0]) inside = !inside;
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
  return { bucketEntries: (x, z) => buckets.get(`${x}:${z}`) ?? [] };
}

function createCompositePolygonIndex(indexes, bounds, bucketSize = 24) {
  return {
    hasPointMatchXY(x, z) {
      const bucketX = Math.floor(x / bucketSize), bucketZ = Math.floor(z / bucketSize);
      for (const index of indexes) for (const entry of index.bucketEntries(bucketX, bucketZ)) {
        const polygonBox = entry.bounds;
        if (x >= polygonBox.minX && x <= polygonBox.maxX
            && z >= polygonBox.minZ && z <= polygonBox.maxZ
            && pointInPolygonXY(x, z, entry.polygon)) return true;
      }
      return false;
    },
    hasMatchingPolygonXY(minX, minZ, maxX, maxZ) {
      const minBucketX = Math.floor(Math.max(minX, bounds.minX) / bucketSize);
      const maxBucketX = Math.floor(Math.min(maxX, bounds.maxX) / bucketSize);
      const minBucketZ = Math.floor(Math.max(minZ, bounds.minZ) / bucketSize);
      const maxBucketZ = Math.floor(Math.min(maxZ, bounds.maxZ) / bucketSize);
      for (let x = minBucketX; x <= maxBucketX; x += 1) for (let z = minBucketZ; z <= maxBucketZ; z += 1) {
        for (const index of indexes) for (const entry of index.bucketEntries(x, z)) {
          const polygonBox = entry.bounds;
          if (polygonBox.maxX >= minX && polygonBox.minX <= maxX
              && polygonBox.maxZ >= minZ && polygonBox.minZ <= maxZ
              && polygonOverlapsRectXY(entry.polygon, minX, minZ, maxX, maxZ)) return true;
        }
      }
      return false;
    },
  };
}

function segmentCrossesRectInterior(a, b, minX, minZ, maxX, maxZ, preparedEdge) {
  // Liang-Barsky clipping; boundary-only contact does not leave the polygon.
  const dx = preparedEdge?.dx ?? b[0] - a[0], dz = preparedEdge?.dz ?? b[1] - a[1];
  let t0 = 0, t1 = 1;
  const clip = (p, q) => {
    if (Math.abs(p) <= EPSILON) return q >= -EPSILON;
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1 + EPSILON) return false;
    return true;
  };
  if (!clip(-dx, a[0] - minX) || !clip(dx, maxX - a[0])
      || !clip(-dz, a[1] - minZ) || !clip(dz, maxZ - a[1])) return false;
  if ((t1 - t0) * Math.hypot(dx, dz) <= EPSILON) return false;
  const middle = (t0 + t1) / 2;
  const middleX = a[0] + dx * middle, middleZ = a[1] + dz * middle;
  return middleX > minX + EPSILON && middleX < maxX - EPSILON
    && middleZ > minZ + EPSILON && middleZ < maxZ - EPSILON;
}

function rectInsidePolygonXY(minX, minZ, maxX, maxZ, polygon, preparedEdges) {
  if (preparedEdges) {
    if (!pointInPreparedPolygonXY(minX, minZ, preparedEdges)
        || !pointInPreparedPolygonXY(maxX, minZ, preparedEdges)
        || !pointInPreparedPolygonXY(maxX, maxZ, preparedEdges)
        || !pointInPreparedPolygonXY(minX, maxZ, preparedEdges)
        || !pointInPreparedPolygonXY((minX + maxX) / 2, (minZ + maxZ) / 2, preparedEdges)) return false;
    for (const edge of preparedEdges) {
      if (segmentCrossesRectInterior(edge.a, edge.b, minX, minZ, maxX, maxZ, edge)) return false;
    }
  } else {
    if (!pointInPolygonXY(minX, minZ, polygon) || !pointInPolygonXY(maxX, minZ, polygon)
        || !pointInPolygonXY(maxX, maxZ, polygon) || !pointInPolygonXY(minX, maxZ, polygon)
        || !pointInPolygonXY((minX + maxX) / 2, (minZ + maxZ) / 2, polygon)) return false;
    for (let index = 0; index < polygon.length; index += 1) {
      if (segmentCrossesRectInterior(polygon[index], polygon[(index + 1) % polygon.length], minX, minZ, maxX, maxZ)) return false;
    }
  }
  return true;
}

function polygonOverlapsRectXY(polygon, minX, minZ, maxX, maxZ) {
  for (const point of polygon) {
    if (point[0] >= minX - EPSILON && point[0] <= maxX + EPSILON
        && point[1] >= minZ - EPSILON && point[1] <= maxZ + EPSILON) return true;
  }
  if (pointInPolygonXY(minX, minZ, polygon) || pointInPolygonXY(maxX, minZ, polygon)
      || pointInPolygonXY(maxX, maxZ, polygon) || pointInPolygonXY(minX, maxZ, polygon)) return true;
  for (let index = 0; index < polygon.length; index += 1) {
    if (segmentCrossesRectInterior(polygon[index], polygon[(index + 1) % polygon.length], minX, minZ, maxX, maxZ)) return true;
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
  const cached = parcel && (typeof parcel === 'object' || typeof parcel === 'function')
    ? parcelPolygonCache.get(parcel) : null;
  if (cached && cached.center === center && cached.centerX === center[0] && cached.centerZ === center[1]
      && cached.width === width && cached.depth === depth && cached.rotation === rotation) return cached.polygon;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const polygon = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center[0] + cosine * x + sine * z, center[1] - sine * x + cosine * z];
  });
  if (parcel && (typeof parcel === 'object' || typeof parcel === 'function')) {
    parcelPolygonCache.set(parcel, { center, centerX: center[0], centerZ: center[1], width, depth, rotation, polygon });
  }
  return polygon;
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

function roadEdgePolygons(road) {
  const points = road.points;
  const halfWidth = (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8)
    + (road.sidewalk ? (road.sidewalkWidthM ?? 2.5) : 0);
  const cached = roadEdgePolygonCache.get(road);
  if (cached && cached.points === points && cached.halfWidth === halfWidth
      && cached.snapshot.length === points.length
      && points.every((point, index) => point[0] === cached.snapshot[index][0]
        && point[1] === cached.snapshot[index][1])) return cached.polygons;
  const polygons = [];
  for (let index = 1; index < points.length; index += 1) {
    polygons.push(corridorPolygon(points[index - 1], points[index], halfWidth));
  }
  roadEdgePolygonCache.set(road, {
    points, halfWidth, snapshot: points.map(point => [point[0], point[1]]), polygons,
  });
  return polygons;
}

function boundaryRoadPolygons(segment) {
  const roads = segment.roads ?? [];
  const cached = boundaryRoadPolygonCache.get(segment);
  if (cached && cached.aX === segment.a[0] && cached.aZ === segment.a[1]
      && cached.bX === segment.b[0] && cached.bZ === segment.b[1]
      && cached.roads.length === roads.length
      && roads.every((road, index) => road.pavedWidthM === cached.roads[index].pavedWidthM
        && road.sidewalk === cached.roads[index].sidewalk)) return cached.polygons;
  const polygons = roads.map(road => {
    const pavedHalfWidth = Number.isFinite(road.pavedWidthM) && road.pavedWidthM > 0 ? road.pavedWidthM / 2 : 3.8;
    return corridorPolygon(segment.a, segment.b, pavedHalfWidth + (road.sidewalk ? 2.5 : 0));
  });
  boundaryRoadPolygonCache.set(segment, {
    aX: segment.a[0], aZ: segment.a[1], bX: segment.b[0], bZ: segment.b[1],
    roads: roads.map(road => ({ pavedWidthM: road.pavedWidthM, sidewalk: road.sidewalk })), polygons,
  });
  return polygons;
}

function samePolygonList(first, second) {
  return first.length === second.length && first.every((polygon, index) => polygon === second[index]);
}

function parcelPolygonSnapshot(polygons) {
  return polygons.map(polygon => polygon.map(([x, z]) => [x, z]));
}

function matchesParcelPolygonSnapshot(polygons, snapshot) {
  return polygons.length === snapshot.length && polygons.every((polygon, polygonIndex) => {
    const points = snapshot[polygonIndex];
    return polygon.length === points.length && polygon.every((point, pointIndex) =>
      point[0] === points[pointIndex][0] && point[1] === points[pointIndex][1]);
  });
}

function staticObstacleIndexes(face, parcels, roadEdges, faceBounds, parcelPolygons, roadPolygons) {
  const cached = staticObstacleIndexCache.get(face);
  if (cached && cached.parcelsInput === parcels && cached.roadEdgesInput === roadEdges
      && cached.boundarySegments === face.boundarySegments && cached.regionId === face.regionId
      && cached.minX === faceBounds.minX && cached.minZ === faceBounds.minZ
      && cached.maxX === faceBounds.maxX && cached.maxZ === faceBounds.maxZ
      && samePolygonList(cached.roadPolygons, roadPolygons)
      && matchesParcelPolygonSnapshot(parcelPolygons, cached.parcelSnapshot)) return cached;

  const indexes = {
    parcelIndex: createPolygonIndex(parcelPolygons, faceBounds),
    roadIndex: createPolygonIndex(roadPolygons, faceBounds),
    parcelSnapshot: parcelPolygonSnapshot(parcelPolygons),
    roadPolygons: [...roadPolygons],
    parcelsInput: parcels,
    roadEdgesInput: roadEdges,
    boundarySegments: face.boundarySegments,
    regionId: face.regionId,
    minX: faceBounds.minX, minZ: faceBounds.minZ, maxX: faceBounds.maxX, maxZ: faceBounds.maxZ,
  };
  staticObstacleIndexCache.set(face, indexes);
  return indexes;
}

function validateStaticInputs(face, parcels, roadEdges) {
  const roadSegmentCount = Array.isArray(roadEdges)
    ? roadEdges.reduce((sum, edge) => sum + Math.max(0, (edge?.points?.length ?? 0) - 1), 0) : Infinity;
  if (!face || !validPolygon(face.polygon) || face.polygon.length > MAX_FACE_VERTICES
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length > MAX_BOUNDARY_SEGMENTS
      || !Array.isArray(parcels) || !Array.isArray(roadEdges) || roadEdges.length > MAX_ROAD_EDGES
      || roadSegmentCount > MAX_ROAD_SEGMENTS
      || parcels.length > MAX_POLYGONS
      || roadEdges.some(edge => !Array.isArray(edge?.points) || edge.points.length < 2 || edge.points.length > MAX_ROAD_POINTS
        || edge.points.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))
        || (Object.hasOwn(edge, 'pavedWidthM') && (!Number.isFinite(edge.pavedWidthM) || edge.pavedWidthM <= 0))
        || (edge.sidewalkWidthM !== undefined && (!Number.isFinite(edge.sidewalkWidthM) || edge.sidewalkWidthM < 0)))
      || face.boundarySegments.some(segment => !Array.isArray(segment.a) || segment.a.length !== 2
        || !segment.a.every(Number.isFinite) || !Array.isArray(segment.b) || segment.b.length !== 2
        || !segment.b.every(Number.isFinite))) {
    throw new TypeError('A13 meadow cover needs bounded face, parcel, path, and planting inputs');
  }
}

/**
 * Prepare a snapshot of the static parcel and road obstacles for repeated
 * meadow-cover passes on the same face. The returned opaque handle owns copied
 * polygon data; rebuild it if the source parcels, roads, or face are changed.
 * Dynamic paths and planted surfaces remain per-call inputs to the planner.
 */
export function prepareUrbanA13MeadowCoverStaticQuery(face, {
  parcels = [], roadEdges = [],
} = {}) {
  validateStaticInputs(face, parcels, roadEdges);
  const faceBounds = polygonBounds(face.polygon);
  const parcelPolygons = parcels
    .filter(parcel => parcel?.hub === undefined || parcel.hub === face.regionId)
    .map(parcelPolygon).filter(Boolean)
    .map(polygon => polygon.map(([x, z]) => [x, z]));
  const roadPolygons = face.boundarySegments.flatMap(boundaryRoadPolygons)
    .concat(roadEdges.flatMap(roadEdgePolygons))
    .map(polygon => polygon.map(([x, z]) => [x, z]));
  const query = Object.freeze({
    face,
    parcels,
    roadEdges,
    regionId: face.regionId,
    faceBounds: Object.freeze({ ...faceBounds }),
    parcelIndex: createPolygonIndex(parcelPolygons, faceBounds),
    roadIndex: createPolygonIndex(roadPolygons, faceBounds),
  });
  const handle = Object.freeze({});
  preparedStaticQueryData.set(handle, query);
  return handle;
}

/**
 * Rasterizes the A13 residual-ground mask and compresses safe cells to
 * world-space rectangles. The default requires a whole cell clear of all
 * boundaries; center-sampled mode matches the A13 audit mask while downstream
 * planting placement still validates full footprints against those obstacles.
 */
export function planUrbanA13MeadowCover(face, {
  parcels, pathQuads = [], plantedSurfaces = [], roadEdges, cellSize = 2, maxCells = 50000,
  safetyMode = 'full-footprint', preparedStaticQuery,
} = {}) {
  const prepared = preparedStaticQuery ? preparedStaticQueryData.get(preparedStaticQuery) : null;
  const effectiveParcels = parcels ?? prepared?.parcels ?? [];
  const effectiveRoadEdges = roadEdges ?? prepared?.roadEdges ?? [];
  const faceBounds = face && validPolygon(face.polygon) ? polygonBounds(face.polygon) : null;
  if (!face || !validPolygon(face.polygon) || face.polygon.length > MAX_FACE_VERTICES
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length > MAX_BOUNDARY_SEGMENTS
      || !Array.isArray(pathQuads) || !Array.isArray(plantedSurfaces)
      || !['full-footprint', 'center-sampled'].includes(safetyMode)
      || effectiveParcels.length + pathQuads.length + plantedSurfaces.length > MAX_POLYGONS
      || !Number.isFinite(cellSize) || cellSize <= 0
      || cellSize > MAX_RECT_SIDE_M
      || !Number.isInteger(maxCells) || maxCells < 1 || maxCells > 1_000_000
      || pathQuads.some(polygon => !validPolygon(polygon))
      || (preparedStaticQuery !== undefined && !prepared)
      || (prepared && (prepared.face !== face || prepared.parcels !== effectiveParcels
        || prepared.roadEdges !== effectiveRoadEdges || prepared.regionId !== face.regionId
        || prepared.faceBounds.minX !== faceBounds.minX
        || prepared.faceBounds.minZ !== faceBounds.minZ
        || prepared.faceBounds.maxX !== faceBounds.maxX
        || prepared.faceBounds.maxZ !== faceBounds.maxZ))) {
    throw new TypeError('A13 meadow cover needs bounded face, parcel, path, and planting inputs');
  }

  if (!prepared) validateStaticInputs(face, effectiveParcels, effectiveRoadEdges);

  const columns = Math.ceil((faceBounds.maxX - faceBounds.minX) / cellSize);
  const rows = Math.ceil((faceBounds.maxZ - faceBounds.minZ) / cellSize);
  if (!Number.isSafeInteger(columns * rows) || columns * rows > maxCells) {
    throw new RangeError(`A13 meadow cover mask exceeds maxCells (${maxCells})`);
  }

  const parcelPolygons = prepared ? null : effectiveParcels
    .filter(parcel => parcel?.hub === undefined || parcel.hub === face.regionId)
    .map(parcelPolygon).filter(Boolean);
  const plantPolygons = plantedSurfaces.map(surfacePolygon).filter(validPolygon);
  const roadPolygons = prepared ? null : face.boundarySegments.flatMap(boundaryRoadPolygons)
    .concat(effectiveRoadEdges.flatMap(roadEdgePolygons));
  const staticIndexes = prepared ?? staticObstacleIndexes(face, effectiveParcels, effectiveRoadEdges,
    faceBounds, parcelPolygons, roadPolygons);
  const dynamicIndex = createPolygonIndex([...pathQuads, ...plantPolygons], faceBounds);
  // Preserve obstacle order without allocating candidate arrays per raster
  // cell. Static parcel and road buckets are reused for repeated face calls.
  const obstacleIndex = createCompositePolygonIndex([
    staticIndexes.parcelIndex, dynamicIndex, staticIndexes.roadIndex,
  ], faceBounds);
  const faceEdges = preparePolygonEdges(face.polygon);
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
      const x1 = x0 + cellSize, z1 = z0 + cellSize;
      const centerX = (x0 + x1) / 2, centerZ = (z0 + z1) / 2;
      let safe;
      if (safetyMode === 'center-sampled') {
        const blocked = obstacleIndex.hasPointMatchXY(centerX, centerZ);
        safe = pointInPreparedPolygonXY(centerX, centerZ, faceEdges) && !blocked;
      } else {
        safe = rectInsidePolygonXY(x0, z0, x1, z1, face.polygon, faceEdges)
          && !obstacleIndex.hasMatchingPolygonXY(x0, z0, x1, z1);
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
