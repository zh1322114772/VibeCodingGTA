const MAX_RASTER_CELLS = 1_000_000;
const MAX_PATH_SEGMENTS = 4_096;
const MAX_OBSTACLES = 4_096;
const MAX_COMPONENT_CELLS = 2_000;
const MAX_COMPONENTS = 64;
const MAX_CONNECTORS = 4;
const MAX_ANCHORS_PER_COMPONENT = 8;
const MAX_ENDPOINTS_PER_ANCHOR = 128;
const MAX_GEOMETRY_CELLS_CHECKED = 200_000;
const EPSILON = 1e-7;

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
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

function pointPolygonDistance(point, polygon) {
  if (pointInPolygon(point, polygon)) return 0;
  let minimum = Infinity;
  for (let index = 0; index < polygon.length; index += 1) {
    minimum = Math.min(minimum,
      pointSegmentDistance(point, polygon[index], polygon[(index + 1) % polygon.length]));
  }
  return minimum;
}

function polygonBounds(polygon) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of polygon) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minZ, maxZ };
}

function boundsDistanceSquared(first, second) {
  const dx = first.maxX < second.minX ? second.minX - first.maxX
    : second.maxX < first.minX ? first.minX - second.maxX : 0;
  const dz = first.maxZ < second.minZ ? second.minZ - first.maxZ
    : second.maxZ < first.minZ ? first.minZ - second.maxZ : 0;
  return dx * dx + dz * dz;
}

function paddedBounds(bounds, padding) {
  return { minX: bounds.minX - padding, maxX: bounds.maxX + padding,
    minZ: bounds.minZ - padding, maxZ: bounds.maxZ + padding };
}

function polygonsOverlap(first, second) {
  for (const polygon of [first, second]) for (let edge = 0; edge < polygon.length; edge += 1) {
    const a = polygon[edge], b = polygon[(edge + 1) % polygon.length];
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
    if (firstMax <= secondMin + EPSILON || secondMax <= firstMin + EPSILON) return false;
  }
  return true;
}

function polygonDistance(first, second) {
  if (polygonsOverlap(first, second)) return 0;
  let minimum = Infinity;
  for (let index = 0; index < first.length; index += 1) {
    for (let other = 0; other < second.length; other += 1) {
      minimum = Math.min(minimum,
        pointSegmentDistance(first[index], second[other], second[(other + 1) % second.length]),
        pointSegmentDistance(second[other], first[index], first[(index + 1) % first.length]));
    }
  }
  return minimum;
}

function freezePolygon(polygon) {
  return Object.freeze(polygon.map(point => Object.freeze([...point])));
}

function corridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= EPSILON) {
    const half = width / 2;
    return [[a[0] - half, a[1] - half], [a[0] + half, a[1] - half],
      [a[0] + half, a[1] + half], [a[0] - half, a[1] + half]];
  }
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  const quad = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
  let area = 0;
  for (let index = 0; index < quad.length; index += 1) {
    area += quad[index][0] * quad[(index + 1) % quad.length][1]
      - quad[(index + 1) % quad.length][0] * quad[index][1];
  }
  return area >= 0 ? quad : quad.reverse();
}

function cap(point, width) {
  const half = width / 2;
  return [[point[0] - half, point[1] - half], [point[0] + half, point[1] - half],
    [point[0] + half, point[1] + half], [point[0] - half, point[1] + half]];
}

function compressCollinear(points) {
  if (points.length < 3) return points;
  const output = [points[0]];
  for (let index = 1; index < points.length - 1; index += 1) {
    const before = output.at(-1), current = points[index], after = points[index + 1];
    const dx1 = current[0] - before[0], dz1 = current[1] - before[1];
    const dx2 = after[0] - current[0], dz2 = after[1] - current[1];
    if (Math.abs(dx1 * dz2 - dz1 * dx2) > EPSILON) output.push(current);
  }
  output.push(points.at(-1));
  return output;
}

function routeGeometry(pathCells, startPoint, raster, width) {
  const { columns, bounds, cellSizeM } = raster;
  const centers = pathCells.map(index => {
    const row = Math.floor(index / columns), column = index - row * columns;
    return [bounds.minX + (column + .5) * cellSizeM, bounds.minZ + (row + .5) * cellSizeM];
  });
  const points = compressCollinear([startPoint, ...centers]);
  const quads = points.map(point => cap(point, width));
  const networkSegments = [];
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1], b = points[index];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) <= EPSILON) continue;
    quads.push(corridor(a, b, width));
    networkSegments.push({ a: [...a], b: [...b], width });
  }
  return { points, quads, networkSegments };
}

function labelComponents(open, columns, rows, cellSizeM, minimumAreaM2) {
  const labels = new Int32Array(open.length);
  labels.fill(-1);
  const queue = new Int32Array(open.length), components = [];
  let nextComponentId = 0;
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start] || labels[start] >= 0) continue;
    const id = nextComponentId++;
    let head = 0, tail = 0, minColumn = columns, maxColumn = -1, minRow = rows, maxRow = -1;
    queue[tail++] = start;
    labels[start] = id;
    const cells = [];
    while (head < tail) {
      const index = queue[head++], row = Math.floor(index / columns), column = index - row * columns;
      cells.push(index);
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      const neighbors = [column ? index - 1 : -1, column + 1 < columns ? index + 1 : -1,
        row ? index - columns : -1, row + 1 < rows ? index + columns : -1];
      for (const next of neighbors) if (next >= 0 && open[next] && labels[next] < 0) {
        labels[next] = id; queue[tail++] = next;
      }
    }
    const areaM2 = cells.length * cellSizeM ** 2;
    if (areaM2 <= minimumAreaM2) continue;
    components.push({ id, cells, areaM2, cellBounds: { minColumn, maxColumn, minRow, maxRow } });
  }
  return { labels, components: components.sort((a, b) => b.areaM2 - a.areaM2 || a.id - b.id) };
}

function componentBounds(component, raster) {
  const { bounds, cellSizeM } = raster;
  const { minColumn, maxColumn, minRow, maxRow } = component.cellBounds;
  return { minX: bounds.minX + minColumn * cellSizeM, maxX: bounds.minX + (maxColumn + 1) * cellSizeM,
    minZ: bounds.minZ + minRow * cellSizeM, maxZ: bounds.minZ + (maxRow + 1) * cellSizeM };
}

function componentBoundsKey(bounds) {
  return [bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ].map(value => value.toFixed(3)).join(':');
}

function closestOnSegment(point, segment) {
  const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - segment.a[0]) * dx + (point[1] - segment.a[1]) * dz) / lengthSquared)) : 0;
  const projection = [segment.a[0] + dx * t, segment.a[1] + dz * t];
  return { projection, distance: Math.hypot(point[0] - projection[0], point[1] - projection[1]) };
}

function boundsContainsPoint(bounds, point, epsilon = EPSILON) {
  return point[0] >= bounds.minX - epsilon && point[0] <= bounds.maxX + epsilon
    && point[1] >= bounds.minZ - epsilon && point[1] <= bounds.maxZ + epsilon;
}

function buildCellPath(anchor, labels, componentId, raster, maxLengthM) {
  const { columns, rows, cellSizeM } = raster;
  const queue = new Int32Array(Math.min(labels.length, MAX_COMPONENT_CELLS));
  const parent = new Map([[anchor, -1]]), distance = new Map([[anchor, 0]]);
  let head = 0, tail = 0;
  queue[tail++] = anchor;
  while (head < tail) {
    const current = queue[head++], row = Math.floor(current / columns), column = current - row * columns;
    const nextCells = [column ? current - 1 : -1, column + 1 < columns ? current + 1 : -1,
      row ? current - columns : -1, row + 1 < rows ? current + columns : -1];
    for (const next of nextCells) {
      if (next < 0 || labels[next] !== componentId || parent.has(next)) continue;
      const nextDistance = distance.get(current) + cellSizeM;
      if (nextDistance > maxLengthM + EPSILON) continue;
      parent.set(next, current); distance.set(next, nextDistance);
      if (tail < queue.length) queue[tail++] = next;
    }
  }
  return { parent, distance };
}

function cellsToAnchor(end, parent) {
  const cells = [];
  for (let current = end; current >= 0; current = parent.get(current)) cells.push(current);
  return cells.reverse();
}

function renderedCellsAreSafe(geometry, raster, labels, componentId, pathSegments, obstacles, clearanceM) {
  let checked = 0;
  const { bounds, columns, rows, cellSizeM } = raster;
  for (const quad of geometry.quads) {
    if (quad.some(point => !boundsContainsPoint(bounds, point))) return false;
    const quadBounds = polygonBounds(quad);
    if (obstacles.some(obstacle => boundsDistanceSquared(quadBounds, obstacle.bounds) < clearanceM ** 2
        && polygonDistance(quad, obstacle.polygon) < clearanceM - EPSILON)) return false;
    const minColumn = Math.max(0, Math.floor((quadBounds.minX - bounds.minX) / cellSizeM));
    const maxColumn = Math.min(columns - 1, Math.floor((quadBounds.maxX - bounds.minX) / cellSizeM));
    const minRow = Math.max(0, Math.floor((quadBounds.minZ - bounds.minZ) / cellSizeM));
    const maxRow = Math.min(rows - 1, Math.floor((quadBounds.maxZ - bounds.minZ) / cellSizeM));
    for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
      checked += 1;
      if (checked > MAX_GEOMETRY_CELLS_CHECKED) return false;
      const index = row * columns + column;
      const center = [bounds.minX + (column + .5) * cellSizeM, bounds.minZ + (row + .5) * cellSizeM];
      if (!pointInPolygon(center, quad)) continue;
      if (raster.open[index]) {
        if (labels[index] !== componentId) return false;
        continue;
      }
      // The only blocked cells a new corridor may overlap are cells already
      // occupied by a connected path at its join.
      const joinsExistingPath = pathSegments.some(segment => pointSegmentDistance(center, segment.a, segment.b)
        <= (segment.width ?? 1.8) / 2 + .15);
      if (!joinsExistingPath) return false;
    }
  }
  return true;
}

function connectedComponentsAfterRoute(component, geometry, raster, maxGapAreaM2) {
  const remaining = new Uint8Array(raster.open.length);
  const componentCells = new Set(component.cells);
  for (const index of component.cells) {
    const row = Math.floor(index / raster.columns), column = index - row * raster.columns;
    const center = [raster.bounds.minX + (column + .5) * raster.cellSizeM,
      raster.bounds.minZ + (row + .5) * raster.cellSizeM];
    remaining[index] = geometry.quads.some(quad => pointInPolygon(center, quad)) ? 0 : 1;
  }
  const visited = new Uint8Array(remaining.length), queue = new Int32Array(component.cells.length);
  const areas = [];
  for (const start of component.cells) {
    if (!remaining[start] || visited[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start; visited[start] = 1;
    while (head < tail) {
      const current = queue[head++], row = Math.floor(current / raster.columns), column = current - row * raster.columns;
      const neighbors = [column ? current - 1 : -1, column + 1 < raster.columns ? current + 1 : -1,
        row ? current - raster.columns : -1, row + 1 < raster.rows ? current + raster.columns : -1];
      for (const next of neighbors) if (next >= 0 && componentCells.has(next) && remaining[next] && !visited[next]) {
        visited[next] = 1; queue[tail++] = next;
      }
    }
    areas.push(tail * raster.cellSizeM ** 2);
  }
  return { areas, largestAreaM2: Math.max(0, ...areas), removedAreaM2: component.areaM2 - areas.reduce((sum, area) => sum + area, 0),
    meetsGapLimit: areas.every(area => area <= maxGapAreaM2 + EPSILON) };
}

/**
 * Plan short, rendered 1.8 m pedestrian spurs into exact open-mask pockets.
 * Every accepted route is attached to an existing reachable path segment,
 * stays inside the selected 4-neighbor open component except for its join to
 * that path, and is accepted only when raster remeasurement puts every piece
 * of that component at or below maxGapAreaM2. Hard-obstacle polygons are
 * checked with clearanceM; work is capped for small residuals.
 */
export function planUrbanA13GapConnectors(raster, {
  pathSegments = [],
  hardObstacles = [],
  targetComponentBounds = null,
  maxGapAreaM2 = 100,
  minimumComponentAreaM2 = 100,
  maximumTargetComponentAreaM2 = 150,
  maxConnectors = MAX_CONNECTORS,
  pathWidthM = 1.8,
  maxJoinDistanceM = 8,
  maxRouteLengthM = 40,
  clearanceM = .2,
} = {}) {
  const { open, columns, rows, bounds, cellSizeM } = raster ?? {};
  if (!(open instanceof Uint8Array) || !Number.isInteger(columns) || columns < 1
      || !Number.isInteger(rows) || rows < 1 || open.length !== columns * rows || open.length > MAX_RASTER_CELLS
      || !bounds || ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ, cellSizeM].every(Number.isFinite)
      || cellSizeM <= 0 || bounds.maxX <= bounds.minX || bounds.maxZ <= bounds.minZ
      || !open.every(value => value === 0 || value === 1)
      || !Array.isArray(pathSegments) || pathSegments.length > MAX_PATH_SEGMENTS
      || pathSegments.some(segment => !Array.isArray(segment?.a) || !Array.isArray(segment?.b)
        || segment.a.length !== 2 || segment.b.length !== 2
        || !segment.a.every(Number.isFinite) || !segment.b.every(Number.isFinite)
        || (segment.width !== undefined && (!Number.isFinite(segment.width) || segment.width <= 0)))
      || !Array.isArray(hardObstacles) || hardObstacles.length > MAX_OBSTACLES
      || hardObstacles.some(polygon => !Array.isArray(polygon) || polygon.length < 3 || polygon.length > 20_000
        || polygon.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)))
      || !(targetComponentBounds === null || (Array.isArray(targetComponentBounds)
        && targetComponentBounds.length <= MAX_COMPONENTS && targetComponentBounds.every(component => component
          && [component.minX, component.maxX, component.minZ, component.maxZ].every(Number.isFinite)
          && component.maxX > component.minX && component.maxZ > component.minZ)))
      || !Number.isFinite(maxGapAreaM2) || maxGapAreaM2 < 0
      || !Number.isFinite(minimumComponentAreaM2) || minimumComponentAreaM2 < 0
      || !Number.isFinite(maximumTargetComponentAreaM2) || maximumTargetComponentAreaM2 <= minimumComponentAreaM2
      || !Number.isInteger(maxConnectors) || maxConnectors < 0 || maxConnectors > MAX_CONNECTORS
      || !Number.isFinite(pathWidthM) || pathWidthM < 1.8 || pathWidthM > 4
      || !Number.isFinite(maxJoinDistanceM) || maxJoinDistanceM < 0 || maxJoinDistanceM > 20
      || !Number.isFinite(maxRouteLengthM) || maxRouteLengthM < cellSizeM || maxRouteLengthM > 100
      || !Number.isFinite(clearanceM) || clearanceM < 0 || clearanceM > 2) {
    throw new TypeError('A13 gap connectors need a bounded binary open raster, connected paths, and safe limits');
  }
  const empty = () => Object.freeze({ routes: Object.freeze([]), quads: Object.freeze([]),
    networkSegments: Object.freeze([]), diagnostics: Object.freeze({ candidates: 0, accepted: 0,
      targetComponents: 0, noReachableAnchors: 0, rejectedSafety: 0, rejectedGapLimit: 0,
      skippedLargeComponents: 0, maxOpenComponentBeforeM2: 0, maxOpenComponentAfterM2: 0 }) });
  if (!maxConnectors || !pathSegments.length) return empty();

  const workingOpen = open.slice();
  const routes = [], allQuads = [], allSegments = [];
  const obstacleRecords = hardObstacles.map(polygon => ({ polygon, bounds: polygonBounds(polygon) }));
  const diagnostics = { candidates: 0, accepted: 0, targetComponents: 0, noReachableAnchors: 0,
    rejectedSafety: 0, rejectedGapLimit: 0, skippedLargeComponents: 0,
    maxOpenComponentBeforeM2: 0, maxOpenComponentAfterM2: 0 };
  let reachableSegments = [...pathSegments];
  const failedTargetKeys = new Set();
  const completedTargetKeys = new Set();
  const attemptedTargetIndexes = new Set();
  while (routes.length < maxConnectors) {
    const { labels, components: allComponents } = labelComponents(workingOpen, columns, rows, cellSizeM, minimumComponentAreaM2);
    const components = allComponents.slice(0, MAX_COMPONENTS);
    diagnostics.maxOpenComponentBeforeM2 = Math.max(0, ...components.map(component => component.areaM2));
    const requestedTargetIndex = targetComponentBounds === null ? -1
      : targetComponentBounds.findIndex((_, index) => !attemptedTargetIndexes.has(index));
    if (targetComponentBounds !== null && requestedTargetIndex < 0) break;
    const requestedBounds = requestedTargetIndex >= 0 ? targetComponentBounds[requestedTargetIndex] : null;
    const target = components.find(component => {
      if (component.areaM2 > maximumTargetComponentAreaM2) return false;
      const bounds = componentBounds(component, raster), key = componentBoundsKey(bounds);
      if (targetComponentBounds === null && (failedTargetKeys.has(key) || completedTargetKeys.has(key))) return false;
      if (!requestedBounds) return targetComponentBounds === null;
      const tolerance = cellSizeM * .51;
      return Math.abs(bounds.minX - requestedBounds.minX) <= tolerance
        && Math.abs(bounds.maxX - requestedBounds.maxX) <= tolerance
        && Math.abs(bounds.minZ - requestedBounds.minZ) <= tolerance
        && Math.abs(bounds.maxZ - requestedBounds.maxZ) <= tolerance;
    });
    if (!target) {
      diagnostics.skippedLargeComponents += components.filter(component => component.areaM2 > maximumTargetComponentAreaM2).length;
      if (requestedTargetIndex >= 0) {
        attemptedTargetIndexes.add(requestedTargetIndex);
        continue;
      }
      break;
    }
    const targetBounds = componentBounds(target, raster), targetKey = componentBoundsKey(targetBounds);
    diagnostics.targetComponents += 1;
    if (target.cells.length > MAX_COMPONENT_CELLS) {
      if (requestedTargetIndex >= 0) attemptedTargetIndexes.add(requestedTargetIndex);
      else failedTargetKeys.add(targetKey);
      continue;
    }
    const nearbyPathSegments = reachableSegments.filter(segment => {
      const segmentBounds = polygonBounds([segment.a, segment.b]);
      return boundsDistanceSquared(segmentBounds, targetBounds) <= maxJoinDistanceM ** 2;
    });
    const localObstacles = obstacleRecords.filter(obstacle => boundsDistanceSquared(obstacle.bounds,
      paddedBounds(targetBounds, maxJoinDistanceM + pathWidthM / 2 + clearanceM)) <= 0);

    const anchorCandidates = [];
    for (const cell of target.cells) {
      const row = Math.floor(cell / columns), column = cell - row * columns;
      const center = [bounds.minX + (column + .5) * cellSizeM, bounds.minZ + (row + .5) * cellSizeM];
      let closest = null;
      for (const segment of nearbyPathSegments) {
        const result = closestOnSegment(center, segment);
        if (!closest || result.distance < closest.distance) closest = { ...result, segment };
      }
      if (closest?.distance <= maxJoinDistanceM) anchorCandidates.push({ cell, center, ...closest });
    }
    anchorCandidates.sort((a, b) => a.distance - b.distance || a.cell - b.cell);
    const anchors = anchorCandidates.filter((candidate, index) => index === 0
      || anchorCandidates.slice(0, index).every(previous => Math.hypot(
        candidate.center[0] - previous.center[0], candidate.center[1] - previous.center[1]) >= cellSizeM * 2))
      .slice(0, MAX_ANCHORS_PER_COMPONENT);
    if (!anchors.length) diagnostics.noReachableAnchors += 1;
    let accepted = null;
    let componentCandidateCount = 0;
    for (const anchor of anchors) {
      const search = buildCellPath(anchor.cell, labels, target.id, raster, maxRouteLengthM);
      const endpoints = [...search.distance.entries()].filter(([cell, distance]) => cell !== anchor.cell && distance > 0)
        .sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, MAX_ENDPOINTS_PER_ANCHOR);
      for (const [endCell] of endpoints) {
        if (componentCandidateCount >= 1_024 || diagnostics.candidates >= 4_096) {
          break;
        }
        componentCandidateCount += 1;
        diagnostics.candidates += 1;
        const pathCells = cellsToAnchor(endCell, search.parent);
        const geometry = routeGeometry(pathCells, anchor.projection, raster, pathWidthM);
        if (!renderedCellsAreSafe(geometry, raster, labels, target.id, nearbyPathSegments, localObstacles, clearanceM)) {
          diagnostics.rejectedSafety += 1;
          continue;
        }
        const result = connectedComponentsAfterRoute(target, geometry, raster, maxGapAreaM2);
        if (!result.meetsGapLimit || result.removedAreaM2 <= 0) {
          diagnostics.rejectedGapLimit += 1;
          continue;
        }
        const lengthM = geometry.networkSegments.reduce((sum, segment) => sum
          + Math.hypot(segment.b[0] - segment.a[0], segment.b[1] - segment.a[1]), 0);
        if (!accepted || lengthM < accepted.lengthM) accepted = { geometry, pathCells, result,
          anchor, lengthM, startSegment: anchor.segment };
      }
      if (componentCandidateCount >= 1_024 || diagnostics.candidates >= 4_096) break;
    }
    if (!accepted) {
      if (requestedTargetIndex >= 0) attemptedTargetIndexes.add(requestedTargetIndex);
      else failedTargetKeys.add(targetKey);
      continue;
    }

    const routeIndex = routes.length;
    const route = Object.freeze({
      id: `a13-gap-connector:${routeIndex}`,
      width: pathWidthM,
      startCell: accepted.pathCells[0],
      endCell: accepted.pathCells.at(-1),
      cells: Object.freeze([...accepted.pathCells]),
      points: Object.freeze(accepted.geometry.points.map(point => Object.freeze([...point]))),
      quads: Object.freeze(accepted.geometry.quads.map(freezePolygon)),
      networkSegments: Object.freeze(accepted.geometry.networkSegments.map(segment => Object.freeze({
        a: Object.freeze([...segment.a]), b: Object.freeze([...segment.b]), width: pathWidthM,
      }))),
      joinedPathSegment: Object.freeze({ a: Object.freeze([...accepted.startSegment.a]),
        b: Object.freeze([...accepted.startSegment.b]), width: accepted.startSegment.width ?? 1.8 }),
      sourceComponentAreaM2: target.areaM2,
      sourceComponentBounds: Object.freeze({ ...targetBounds }),
      maxComponentAreaAfterM2: accepted.result.largestAreaM2,
      removedAreaM2: accepted.result.removedAreaM2,
      lengthM: +accepted.lengthM.toFixed(2),
    });
    routes.push(route);
    if (requestedTargetIndex >= 0) attemptedTargetIndexes.add(requestedTargetIndex);
    else completedTargetKeys.add(targetKey);
    allQuads.push(...route.quads);
    allSegments.push(...route.networkSegments);
    reachableSegments.push(...route.networkSegments);
    for (const index of target.cells) {
      const row = Math.floor(index / columns), column = index - row * columns;
      const center = [bounds.minX + (column + .5) * cellSizeM, bounds.minZ + (row + .5) * cellSizeM];
      if (route.quads.some(quad => pointInPolygon(center, quad))) workingOpen[index] = 0;
    }
    diagnostics.accepted += 1;
  }

  const remaining = labelComponents(workingOpen, columns, rows, cellSizeM, 0).components;
  diagnostics.maxOpenComponentAfterM2 = Math.max(0, ...remaining.map(component => component.areaM2));
  return Object.freeze({ routes: Object.freeze(routes), quads: Object.freeze(allQuads),
    networkSegments: Object.freeze(allSegments), diagnostics: Object.freeze(diagnostics) });
}
