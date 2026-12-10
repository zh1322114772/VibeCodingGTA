import { rotatedFootprintCorners } from './map-geometry.mjs';

const AMENITY_KINDS = new Set(['bench', 'lamp', 'sculpture', 'fountain']);
const BENCH = Object.freeze({ width: 2.1, depth: .85, height: .58 });
const MAX_RASTER_CELLS = 1_000_000;
const MAX_COMPONENTS = 256;
const MAX_TOTAL_PATH_CANDIDATES = 16_384;
const MAX_COMPONENT_PATH_CANDIDATES = 4_096;
const MAX_NEARBY_PATHS = 128;
const EPSILON = 1e-7;

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function pointToBoundsDistance(point, bounds) {
  return Math.hypot(Math.max(bounds.minX - point[0], 0, point[0] - bounds.maxX),
    Math.max(bounds.minZ - point[1], 0, point[1] - bounds.maxZ));
}

function boundsDistance(first, second) {
  return Math.hypot(Math.max(first.minX - second.maxX, second.minX - first.maxX, 0),
    Math.max(first.minZ - second.maxZ, second.minZ - first.maxZ, 0));
}

function polygonBounds(polygon) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of polygon) {
    minX = Math.min(minX, x); minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x); maxZ = Math.max(maxZ, z);
  }
  return { minX, minZ, maxX, maxZ };
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function pointToPolygonDistance(point, polygon) {
  if (pointInPolygon(point, polygon)) return 0;
  let distance = Infinity;
  for (let index = 0; index < polygon.length; index += 1) {
    distance = Math.min(distance, pointSegmentDistance(point, polygon[index], polygon[(index + 1) % polygon.length]));
  }
  return distance;
}

function polygonsOverlap(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
      let firstMin = Infinity, firstMax = -Infinity, secondMin = Infinity, secondMax = -Infinity;
      for (const [x, z] of first) {
        const projection = x * axisX + z * axisZ;
        firstMin = Math.min(firstMin, projection); firstMax = Math.max(firstMax, projection);
      }
      for (const [x, z] of second) {
        const projection = x * axisX + z * axisZ;
        secondMin = Math.min(secondMin, projection); secondMax = Math.max(secondMax, projection);
      }
      if (firstMax < secondMin - EPSILON || secondMax < firstMin - EPSILON) return false;
    }
  }
  return true;
}

function polygonIntersectsCell(polygon, minX, minZ, maxX, maxZ) {
  const cell = [[minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ]];
  for (const points of [polygon, cell]) for (let edge = 0; edge < points.length; edge += 1) {
    const a = points[edge], b = points[(edge + 1) % points.length];
    const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
    let polygonMin = Infinity, polygonMax = -Infinity, cellMin = Infinity, cellMax = -Infinity;
    for (const [x, z] of polygon) {
      const value = x * axisX + z * axisZ;
      polygonMin = Math.min(polygonMin, value); polygonMax = Math.max(polygonMax, value);
    }
    for (const [x, z] of cell) {
      const value = x * axisX + z * axisZ;
      cellMin = Math.min(cellMin, value); cellMax = Math.max(cellMax, value);
    }
    if (polygonMax <= cellMin + EPSILON || cellMax <= polygonMin + EPSILON) return false;
  }
  return true;
}

function footprintIsClearOfPaths(footprint, pathSegments, clearanceM) {
  const footprintBox = polygonBounds(footprint);
  for (const segment of pathSegments) {
    const width = segment.width ?? 1.8;
    const radius = width / 2 + clearanceM;
    const segmentBox = {
      minX: Math.min(segment.a[0], segment.b[0]), maxX: Math.max(segment.a[0], segment.b[0]),
      minZ: Math.min(segment.a[1], segment.b[1]), maxZ: Math.max(segment.a[1], segment.b[1]),
    };
    if (boundsDistance(footprintBox, segmentBox) > radius) continue;
    const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
    const length = Math.hypot(dx, dz);
    if (length <= EPSILON) continue;
    const halfWidth = (width + 2 * clearanceM) / 2;
    const nx = -dz / length * halfWidth, nz = dx / length * halfWidth;
    const corridor = [[segment.a[0] + nx, segment.a[1] + nz], [segment.b[0] + nx, segment.b[1] + nz],
      [segment.b[0] - nx, segment.b[1] - nz], [segment.a[0] - nx, segment.a[1] - nz]];
    if (polygonsOverlap(footprint, corridor)) return false;
    // End caps receive the same clearance as the sides of the rendered path.
    for (const end of [segment.a, segment.b]) {
      if (pointInPolygon(end, footprint)) return false;
      const closest = footprint.reduce((minimum, point, index) => Math.min(minimum,
        pointSegmentDistance(end, point, footprint[(index + 1) % footprint.length])), Infinity);
      if (closest < radius - EPSILON) return false;
    }
  }
  return true;
}

function footprintIsOpen(footprint, raster, labels, componentId) {
  const { columns, rows, bounds, cellSizeM } = raster;
  const footprintBounds = polygonBounds(footprint);
  if (footprintBounds.minX < bounds.minX - EPSILON || footprintBounds.maxX > bounds.maxX + EPSILON
      || footprintBounds.minZ < bounds.minZ - EPSILON || footprintBounds.maxZ > bounds.maxZ + EPSILON) return false;
  const minColumn = Math.max(0, Math.floor((footprintBounds.minX - bounds.minX) / cellSizeM));
  const maxColumn = Math.min(columns - 1, Math.floor((footprintBounds.maxX - bounds.minX - EPSILON) / cellSizeM));
  const minRow = Math.max(0, Math.floor((footprintBounds.minZ - bounds.minZ) / cellSizeM));
  const maxRow = Math.min(rows - 1, Math.floor((footprintBounds.maxZ - bounds.minZ - EPSILON) / cellSizeM));
  if (minColumn > maxColumn || minRow > maxRow) return false;
  for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
    const x = bounds.minX + column * cellSizeM, z = bounds.minZ + row * cellSizeM;
    if (polygonIntersectsCell(footprint, x, z, Math.min(x + cellSizeM, bounds.maxX),
      Math.min(z + cellSizeM, bounds.maxZ)) && labels[row * columns + column] !== componentId) return false;
  }
  return true;
}

function featurePolygon(feature) {
  if (Array.isArray(feature?.footprint) && feature.footprint.length >= 3
      && feature.footprint.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))) {
    return feature.footprint;
  }
  const x = feature?.position?.x, z = feature?.position?.z;
  if (![x, z, feature?.width, feature?.depth, feature?.rotation ?? 0].every(Number.isFinite)
      || feature.width <= 0 || feature.depth <= 0) return null;
  return rotatedFootprintCorners(x, z, feature.width, feature.depth, feature.rotation ?? 0)
    .map(point => [point.x, point.z]);
}

function validateRaster(raster) {
  const { open, columns, rows, bounds, cellSizeM } = raster ?? {};
  const extentFitsGrid = (min, max, cellCount) => {
    const extent = max - min, gridExtent = cellCount * cellSizeM;
    return extent > 0 && extent <= gridExtent + EPSILON
      && extent > (cellCount - 1) * cellSizeM - EPSILON;
  };
  if (!(open instanceof Uint8Array) || !Number.isInteger(columns) || columns < 1
      || !Number.isInteger(rows) || rows < 1 || open.length !== columns * rows
      || open.length > MAX_RASTER_CELLS || !bounds
      || ![bounds.minX, bounds.minZ, bounds.maxX, bounds.maxZ, cellSizeM].every(Number.isFinite)
      || cellSizeM <= 0 || bounds.maxX <= bounds.minX || bounds.maxZ <= bounds.minZ
      || !extentFitsGrid(bounds.minX, bounds.maxX, columns)
      || !extentFitsGrid(bounds.minZ, bounds.maxZ, rows)
      || open.some(value => value !== 0 && value !== 1)) {
    throw new TypeError('A13 gap amenities need a bounded binary open-cell raster');
  }
  return { open, columns, rows, bounds, cellSizeM };
}

function openComponents(raster, minimumAreaM2) {
  const { open, columns, rows, bounds, cellSizeM } = raster;
  const visited = new Uint8Array(open.length), labels = new Int32Array(open.length);
  labels.fill(-1);
  const queue = new Int32Array(open.length), components = [];
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start] || visited[start]) continue;
    const id = components.length;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    labels[start] = id;
    const cells = [];
    let minColumn = columns, maxColumn = 0, minRow = rows, maxRow = 0;
    while (head < tail) {
      const index = queue[head++], row = Math.floor(index / columns), column = index - row * columns;
      cells.push(index);
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      if (column > 0 && open[index - 1] && !visited[index - 1]) {
        visited[index - 1] = 1; labels[index - 1] = id; queue[tail++] = index - 1;
      }
      if (column + 1 < columns && open[index + 1] && !visited[index + 1]) {
        visited[index + 1] = 1; labels[index + 1] = id; queue[tail++] = index + 1;
      }
      if (row > 0 && open[index - columns] && !visited[index - columns]) {
        visited[index - columns] = 1; labels[index - columns] = id; queue[tail++] = index - columns;
      }
      if (row + 1 < rows && open[index + columns] && !visited[index + columns]) {
        visited[index + columns] = 1; labels[index + columns] = id; queue[tail++] = index + columns;
      }
    }
    const areaM2 = tail * cellSizeM ** 2;
    if (areaM2 <= minimumAreaM2) continue;
    components.push({ id, areaM2, cells,
      bounds: {
        minX: bounds.minX + minColumn * cellSizeM, maxX: bounds.minX + (maxColumn + 1) * cellSizeM,
        minZ: bounds.minZ + minRow * cellSizeM, maxZ: bounds.minZ + (maxRow + 1) * cellSizeM,
      } });
  }
  components.sort((a, b) => b.areaM2 - a.areaM2 || a.bounds.minZ - b.bounds.minZ || a.bounds.minX - b.bounds.minX);
  return { components, labels };
}

function componentHasAmenity(component, amenityPositions, columns, bounds, cellSizeM, maximumDistanceM) {
  if (amenityPositions.some(point => pointToBoundsDistance(point, component.bounds) <= maximumDistanceM)) {
    for (const index of component.cells) {
      const row = Math.floor(index / columns), column = index - row * columns;
      const point = [bounds.minX + (column + .5) * cellSizeM, bounds.minZ + (row + .5) * cellSizeM];
      if (amenityPositions.some(amenity => Math.hypot(point[0] - amenity[0], point[1] - amenity[1]) <= maximumDistanceM)) return true;
    }
  }
  return false;
}

function candidateForComponent(component, raster, labels, pathSegments, obstacles, candidateBudget) {
  const { columns, bounds, cellSizeM } = raster;
  const nearbyPaths = pathSegments.map(segment => {
    const segmentBounds = {
      minX: Math.min(segment.a[0], segment.b[0]), maxX: Math.max(segment.a[0], segment.b[0]),
      minZ: Math.min(segment.a[1], segment.b[1]), maxZ: Math.max(segment.a[1], segment.b[1]),
    };
    return { segment, distance: boundsDistance(segmentBounds, component.bounds) };
  }).filter(item => item.distance <= 10)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_NEARBY_PATHS).map(item => item.segment);
  if (!nearbyPaths.length) return null;
  const candidates = [];
  const clearanceM = .4;
  let componentChecks = 0;
  for (const segment of nearbyPaths) {
    const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1], length = Math.hypot(dx, dz);
    if (length <= EPSILON) continue;
    const tangentX = dx / length, tangentZ = dz / length;
    const normalX = -tangentZ, normalZ = tangentX;
    const rotation = Math.atan2(-dz, dx);
    const minimumOffset = (segment.width ?? 1.8) / 2 + BENCH.depth / 2 + clearanceM;
    const maximumOffset = Math.min(10, minimumOffset + 7);
    // Walk both sides of each rendered path at sub-metre intervals. This
    // samples narrow residual strips far more reliably than BFS cell order.
    const alongSteps = Math.max(1, Math.min(256, Math.ceil(length / .75)));
    const offsetSteps = Math.max(0, Math.floor((maximumOffset - minimumOffset) / .5));
    for (let along = 0; along <= alongSteps; along += 1) {
      const t = along / alongSteps;
      const pathX = segment.a[0] + dx * t, pathZ = segment.a[1] + dz * t;
      for (let side of [-1, 1]) for (let offsetIndex = 0; offsetIndex <= offsetSteps; offsetIndex += 1) {
        if (candidateBudget.remaining <= 0 || componentChecks >= MAX_COMPONENT_PATH_CANDIDATES) break;
        candidateBudget.remaining -= 1;
        componentChecks += 1;
        const offset = minimumOffset + offsetIndex * .5;
        const point = [pathX + side * normalX * offset, pathZ + side * normalZ * offset];
        const footprint = rotatedFootprintCorners(point[0], point[1], BENCH.width, BENCH.depth, rotation)
          .map(corner => [corner.x, corner.z]);
        if (!footprintIsOpen(footprint, raster, labels, component.id)
            || !footprintIsClearOfPaths(footprint, nearbyPaths, clearanceM)) continue;
        if (obstacles.some(polygon => polygonsOverlap(footprint, polygon)
            || Math.min(...footprint.map(corner => pointToPolygonDistance(corner, polygon))) < .35
            || Math.min(...polygon.map(corner => pointToPolygonDistance(corner, footprint))) < .35)) continue;
        const pathDistance = pointSegmentDistance(point, segment.a, segment.b);
        candidates.push({ point, rotation, footprint, pathDistance });
      }
      if (candidateBudget.remaining <= 0 || componentChecks >= MAX_COMPONENT_PATH_CANDIDATES) break;
    }
    if (candidateBudget.remaining <= 0 || componentChecks >= MAX_COMPONENT_PATH_CANDIDATES) break;
  }
  candidates.sort((a, b) => Math.abs(a.pathDistance - 3.4) - Math.abs(b.pathDistance - 3.4)
    || a.point[1] - b.point[1] || a.point[0] - b.point[0]);
  return candidates[0] ?? null;
}

/** Adds a safe bench to each large residual public-space gap lacking an amenity. */
export function planUrbanA13GapAmenities(faceId, inputRaster, {
  pathSegments = [],
  existingFeatures = [],
  minimumAreaM2 = 100,
  maximumAmenityDistanceM = 15,
  maxAmenities = 16,
  groundHeightAt = () => 0,
} = {}) {
  if (inputRaster == null) return Object.freeze([]);
  const raster = validateRaster(inputRaster);
  if (typeof faceId !== 'string' || !faceId
      || !Array.isArray(pathSegments) || pathSegments.some(segment => !Array.isArray(segment?.a) || segment.a.length !== 2
        || !segment.a.every(Number.isFinite) || !Array.isArray(segment?.b) || segment.b.length !== 2
        || !segment.b.every(Number.isFinite) || (segment.width !== undefined && (!Number.isFinite(segment.width) || segment.width <= 0)))
      || !Array.isArray(existingFeatures) || existingFeatures.some(feature => !feature || typeof feature.kind !== 'string')
      || !Number.isFinite(minimumAreaM2) || minimumAreaM2 < 0
      || !Number.isFinite(maximumAmenityDistanceM) || maximumAmenityDistanceM < 0
      || !Number.isInteger(maxAmenities) || maxAmenities < 0 || maxAmenities > 64
      || typeof groundHeightAt !== 'function') {
    throw new TypeError('A13 amenity placement needs bounded paths, features, and raster limits');
  }
  if (maxAmenities === 0 || pathSegments.length === 0) return Object.freeze([]);
  const { components, labels } = openComponents(raster, minimumAreaM2);
  const positions = existingFeatures.filter(feature => AMENITY_KINDS.has(feature.kind)
    && Number.isFinite(feature.position?.x) && Number.isFinite(feature.position?.z))
    .map(feature => [feature.position.x, feature.position.z]);
  const obstacles = existingFeatures.filter(feature => feature.blocksMovement !== false)
    .map(featurePolygon).filter(Boolean);
  const planned = [];
  const candidateBudget = { remaining: MAX_TOTAL_PATH_CANDIDATES };
  for (const [componentIndex, component] of components.slice(0, MAX_COMPONENTS).entries()) {
    if (planned.length >= maxAmenities) break;
    if (componentHasAmenity(component, positions, raster.columns, raster.bounds, raster.cellSizeM,
      maximumAmenityDistanceM)) continue;
    const candidate = candidateForComponent(component, raster, labels, pathSegments, obstacles, candidateBudget);
    if (!candidate) continue;
    const [x, z] = candidate.point;
    const y = groundHeightAt(x, z);
    if (!Number.isFinite(y)) throw new TypeError('A13 amenity placement needs finite ground height');
    const id = `${faceId}:furnishing:a13-gap-amenity:${componentIndex}:bench`;
    const feature = Object.freeze({
      id,
      kind: 'bench',
      blocksMovement: true,
      district: 'a13-public-space',
      material: 'a13-public-space-bench',
      position: Object.freeze({ x, y, z }),
      rotation: candidate.rotation,
      width: BENCH.width,
      depth: BENCH.depth,
      height: BENCH.height,
      footprint: Object.freeze(candidate.footprint.map(point => Object.freeze(point))),
    });
    planned.push(feature);
    positions.push([x, z]);
    obstacles.push(candidate.footprint);
  }
  return Object.freeze(planned);
}
