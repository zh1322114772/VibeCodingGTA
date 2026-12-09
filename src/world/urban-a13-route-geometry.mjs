const MAX_GRID_CELLS = 1_000_000;
const MAX_ROUTE_CELLS = 20_000;
const MAX_WIDTH_M = 1_000;
const MAX_CELL_SIZE_M = 10_000;

function invalid(message) {
  throw new TypeError(`A13 route geometry ${message}`);
}

function freezePoint(point) {
  return Object.freeze(point);
}

function upwardWound(quad) {
  let twiceArea = 0;
  for (let index = 0; index < quad.length; index += 1) {
    const [x, z] = quad[index];
    const [nextX, nextZ] = quad[(index + 1) % quad.length];
    twiceArea += x * nextZ - nextX * z;
  }
  return twiceArea > 0 ? quad : [...quad].reverse();
}

function corridorQuad(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  if (!(length > 0)) return squareQuad(a, width);
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return upwardWound([
    [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz],
  ]);
}

function squareQuad(point, width) {
  const half = width / 2;
  return [[point[0] - half, point[1] - half], [point[0] + half, point[1] - half],
    [point[0] + half, point[1] + half], [point[0] - half, point[1] + half]];
}

function freezeQuad(quad) {
  return Object.freeze(quad.map(point => freezePoint(point)));
}

/**
 * Convert a bounded 4-neighbor mask route to world-space path geometry.
 * Cell indices use row * columns + column, and origin is the world-space
 * lower-left corner of cell zero. The returned quads are CCW in [x,z] space,
 * matching the public-surface path renderer's world-space winding convention.
 */
export function buildUrbanA13RouteGeometry(route, {
  columns,
  rows,
  origin,
  cellSizeM = 1,
  width = 2.4,
} = {}) {
  if (!route || typeof route !== 'object' || Array.isArray(route)) invalid('needs a route object');
  if (!Number.isInteger(columns) || columns < 1 || !Number.isInteger(rows) || rows < 1
      || !Number.isSafeInteger(columns * rows) || columns * rows > MAX_GRID_CELLS) {
    invalid('needs positive bounded grid dimensions');
  }
  if (!Array.isArray(origin) || origin.length !== 2 || !origin.every(Number.isFinite)) {
    invalid('needs a finite [x,z] origin');
  }
  if (!Number.isFinite(cellSizeM) || cellSizeM <= 0 || cellSizeM > MAX_CELL_SIZE_M
      || !Number.isFinite(width) || width <= 0 || width > MAX_WIDTH_M) {
    invalid('needs positive bounded cellSizeM and width values');
  }
  if (!Array.isArray(route.cells) || route.cells.length < 1 || route.cells.length > MAX_ROUTE_CELLS) {
    throw new RangeError(`A13 route geometry route.cells must contain 1 to ${MAX_ROUTE_CELLS} cells`);
  }
  const cellCount = columns * rows;
  if (!Number.isInteger(route.startCell) || !Number.isInteger(route.endCell)) {
    invalid('needs integer startCell and endCell indices');
  }
  if (route.startCell < 0 || route.startCell >= cellCount || route.endCell < 0 || route.endCell >= cellCount) {
    throw new RangeError('A13 route geometry endpoint index is outside the grid');
  }
  if (route.cells[0] !== route.startCell || route.cells.at(-1) !== route.endCell) {
    invalid('cells must preserve startCell and endCell');
  }

  const cellPoints = new Array(route.cells.length);
  let previous = -1;
  for (let index = 0; index < route.cells.length; index += 1) {
    const cell = route.cells[index];
    if (!Number.isInteger(cell)) invalid('cell indices must be integers');
    if (cell < 0 || cell >= cellCount) throw new RangeError('A13 route geometry cell index is outside the grid');
    if (index > 0) {
      const previousRow = Math.floor(previous / columns), previousColumn = previous % columns;
      const row = Math.floor(cell / columns), column = cell % columns;
      if (Math.abs(row - previousRow) + Math.abs(column - previousColumn) !== 1) {
        invalid('cells must be a 4-neighbor route without repeated consecutive cells');
      }
    }
    const row = Math.floor(cell / columns), column = cell % columns;
    const point = [origin[0] + (column + 0.5) * cellSizeM, origin[1] + (row + 0.5) * cellSizeM];
    if (!point.every(Number.isFinite)) invalid('world coordinates must remain finite');
    cellPoints[index] = point;
    previous = cell;
  }

  const points = [];
  if (cellPoints.length === 1) {
    points.push(cellPoints[0]);
  } else {
    points.push(cellPoints[0]);
    for (let index = 1; index < cellPoints.length - 1; index += 1) {
      const before = route.cells[index - 1], current = route.cells[index], after = route.cells[index + 1];
      const beforeRow = Math.floor(before / columns), beforeColumn = before % columns;
      const currentRow = Math.floor(current / columns), currentColumn = current % columns;
      const afterRow = Math.floor(after / columns), afterColumn = after % columns;
      if (currentRow - beforeRow !== afterRow - currentRow
          || currentColumn - beforeColumn !== afterColumn - currentColumn) points.push(cellPoints[index]);
    }
    points.push(cellPoints.at(-1));
  }

  const quads = [];
  if (points.length === 1) quads.push(freezeQuad(squareQuad(points[0], width)));
  else {
    for (let index = 1; index < points.length; index += 1) {
      quads.push(freezeQuad(corridorQuad(points[index - 1], points[index], width)));
    }
    for (const point of points) quads.push(freezeQuad(squareQuad(point, width)));
  }
  const networkSegments = [];
  for (let index = 1; index < points.length; index += 1) {
    networkSegments.push(Object.freeze({
      a: freezePoint([...points[index - 1]]),
      b: freezePoint([...points[index]]),
      width,
    }));
  }
  return Object.freeze({
    points: Object.freeze(points.map(point => freezePoint([...point]))),
    quads: Object.freeze(quads),
    networkSegments: Object.freeze(networkSegments),
  });
}
