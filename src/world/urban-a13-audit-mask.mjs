/**
 * Pure cell-center rasterization helpers shared by the A13 gap audit and planner.
 * Polygons are X/Z coordinate arrays. A blocking layer is an array of polygons.
 */

const MAX_AUDIT_MASK_CELLS = 1_000_000;

function validPolygon(polygon) {
  return Array.isArray(polygon) && polygon.length >= 3 && polygon.length <= 20_000
    && polygon.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite));
}

function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function scanlineCrossings(polygon, z, output) {
  output.length = 0;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z)) {
      output.push((b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]);
    }
  }
  output.sort((a, b) => a - b);
  return output;
}

function polygonBounds(polygon) {
  if (!polygon.length) return null;
  const xs = polygon.map(point => point[0]), zs = polygon.map(point => point[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

function boundsOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

/**
 * Rasterize a face and ordered blocking polygon layers at cell centers.
 * The output's `open` bit is 1 for face-interior cells with no blocker.
 * The face bounds are intentionally not snapped to the raster grid, matching
 * audit-urban-a13-gaps.mjs: column/row counts ceil the face extent and samples
 * start at minX/minZ plus half a cell.
 *
 * `blockingLayers` order is significant only for diagnostic labels; occupancy
 * is the union of all layers. Keep the caller's order stable for audit parity.
 */
export function buildUrbanA13AuditMask(face, { cellSizeM = 1, blockingLayers = [] } = {}) {
  if (!validPolygon(face?.polygon)) throw new TypeError('face.polygon must contain a finite polygon');
  if (!Number.isFinite(cellSizeM) || cellSizeM <= 0) throw new RangeError('cellSizeM must be finite and positive');
  if (!Array.isArray(blockingLayers)) throw new TypeError('blockingLayers must be an array');
  const bounds = polygonBounds(face.polygon);
  const columns = Math.ceil((bounds.maxX - bounds.minX) / cellSizeM);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSizeM);
  if (!Number.isSafeInteger(columns * rows) || columns < 1 || rows < 1
      || columns * rows > MAX_AUDIT_MASK_CELLS) {
    throw new RangeError('A13 audit mask exceeds its bounded cell count');
  }
  const open = new Uint8Array(columns * rows);
  const labels = new Uint8Array(columns * rows);
  let faceCellCount = 0;
  const indexAt = (column, row) => row * columns + column;
  const pointAt = (column, row) => [bounds.minX + (column + .5) * cellSizeM,
    bounds.minZ + (row + .5) * cellSizeM];

  const crossings = [];
  for (let row = 0; row < rows; row += 1) {
    const sampleZ = bounds.minZ + (row + .5) * cellSizeM;
    const rowCrossings = scanlineCrossings(face.polygon, sampleZ, crossings);
    let crossingIndex = 0, inside = rowCrossings.length % 2 === 1;
    for (let column = 0; column < columns; column += 1) {
      const sampleX = bounds.minX + (column + .5) * cellSizeM;
      while (crossingIndex < rowCrossings.length && sampleX >= rowCrossings[crossingIndex]) {
        inside = !inside;
        crossingIndex += 1;
      }
      if (!inside) continue;
      const index = indexAt(column, row);
      open[index] = 1;
      labels[index] = 1;
      faceCellCount += 1;
    }
  }

  for (let layerIndex = 0; layerIndex < blockingLayers.length; layerIndex += 1) {
    const layer = blockingLayers[layerIndex];
    const polygons = Array.isArray(layer) ? layer : layer?.polygons;
    if (!Array.isArray(polygons) || polygons.length > 100_000)
      throw new TypeError(`blockingLayers[${layerIndex}] must be a bounded polygon array or { polygons }`);
    for (const polygon of polygons) {
      if (!validPolygon(polygon)) continue;
      const polygonBox = polygonBounds(polygon);
      if (!boundsOverlap(bounds, polygonBox)) continue;
      const minColumn = Math.max(0, Math.floor((polygonBox.minX - bounds.minX) / cellSizeM));
      const maxColumn = Math.min(columns - 1, Math.floor((polygonBox.maxX - bounds.minX) / cellSizeM));
      const minRow = Math.max(0, Math.floor((polygonBox.minZ - bounds.minZ) / cellSizeM));
      const maxRow = Math.min(rows - 1, Math.floor((polygonBox.maxZ - bounds.minZ) / cellSizeM));
      for (let row = minRow; row <= maxRow; row += 1) {
        const sampleZ = bounds.minZ + (row + .5) * cellSizeM;
        const rowCrossings = scanlineCrossings(polygon, sampleZ, crossings);
        let crossingIndex = 0, inside = rowCrossings.length % 2 === 1;
        for (let column = minColumn; column <= maxColumn; column += 1) {
          const sampleX = bounds.minX + (column + .5) * cellSizeM;
          while (crossingIndex < rowCrossings.length && sampleX >= rowCrossings[crossingIndex]) {
            inside = !inside;
            crossingIndex += 1;
          }
          const index = indexAt(column, row);
          if (open[index] && inside) {
            open[index] = 0;
            labels[index] = blockingLayers.length === 1 ? 2 : layerIndex === 0 ? 0 : layerIndex + 1;
          }
        }
      }
    }
  }
  return {
    bounds,
    columns,
    rows,
    cellSizeM,
    cellAreaM2: cellSizeM ** 2,
    open,
    labels,
    pointAt,
    indexAt,
    faceCellCount,
    blockingLayerCount: blockingLayers.length,
  };
}

/** Remove polygon-covered cell centers using the same point test as the audit. */
export function blockUrbanA13AuditMaskPolygon(raster, polygon) {
  const { open, labels, columns, rows, bounds, cellSizeM, blockingLayerCount = 0 } = raster ?? {};
  if (!(open instanceof Uint8Array) || !Number.isInteger(columns) || !Number.isInteger(rows)
      || open.length !== columns * rows || !bounds || !Number.isFinite(cellSizeM) || cellSizeM <= 0
      || !validPolygon(polygon)) {
    throw new TypeError('A13 mask polygon blocking needs a valid raster and finite polygon');
  }
  const polygonBox = polygonBounds(polygon);
  if (!boundsOverlap(bounds, polygonBox)) return 0;
  const minColumn = Math.max(0, Math.floor((polygonBox.minX - bounds.minX) / cellSizeM));
  const maxColumn = Math.min(columns - 1, Math.floor((polygonBox.maxX - bounds.minX) / cellSizeM));
  const minRow = Math.max(0, Math.floor((polygonBox.minZ - bounds.minZ) / cellSizeM));
  const maxRow = Math.min(rows - 1, Math.floor((polygonBox.maxZ - bounds.minZ) / cellSizeM));
  let blocked = 0;
  for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
    const index = row * columns + column;
    const sampleX = bounds.minX + (column + .5) * cellSizeM;
    const sampleZ = bounds.minZ + (row + .5) * cellSizeM;
    if (open[index] && pointInPolygon(sampleX, sampleZ, polygon)) {
      open[index] = 0;
      if (labels instanceof Uint8Array && labels.length === open.length)
        labels[index] = blockingLayerCount === 1 ? 2 : blockingLayerCount > 1 ? 3 : 1;
      blocked += 1;
    }
  }
  return blocked;
}

/** Count four-neighbor connected components in a raster's open cells. */
export function measureUrbanA13OpenComponents(raster, { minimumAreaM2 = 0, maxComponents = Infinity } = {}) {
  const { open, columns, rows, bounds, cellSizeM } = raster ?? {};
  if (!(open instanceof Uint8Array) || !Number.isInteger(columns) || !Number.isInteger(rows)
    || open.length !== columns * rows || !bounds || !Number.isFinite(cellSizeM) || cellSizeM <= 0)
    throw new TypeError('raster must be the result of buildUrbanA13AuditMask');
  if (!Number.isFinite(minimumAreaM2) || minimumAreaM2 < 0) throw new RangeError('minimumAreaM2 must be non-negative');
  if (!(maxComponents === Infinity || (Number.isInteger(maxComponents) && maxComponents >= 0)))
    throw new RangeError('maxComponents must be a non-negative integer or Infinity');

  const visited = new Uint8Array(open.length);
  const queue = new Int32Array(open.length);
  const neighbors = [-columns, -1, 1, columns];
  const components = [];
  let componentCount = 0, qualifyingComponentCount = 0, largest = null;
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start] || visited[start]) continue;
    componentCount += 1;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    let minColumn = columns, maxColumn = 0, minRow = rows, maxRow = 0;
    while (head < tail) {
      const current = queue[head++];
      const row = Math.floor(current / columns), column = current - row * columns;
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      for (const offset of neighbors) {
        const next = current + offset;
        if (next < 0 || next >= open.length || !open[next] || visited[next]) continue;
        const nextRow = Math.floor(next / columns), nextColumn = next - nextRow * columns;
        if (Math.abs(nextRow - row) + Math.abs(nextColumn - column) !== 1) continue;
        visited[next] = 1;
        queue[tail++] = next;
      }
    }
    const areaM2 = tail * cellSizeM ** 2;
    const component = {
      cellCount: tail,
      areaM2,
      bounds: {
        minX: +(bounds.minX + minColumn * cellSizeM).toFixed(1),
        maxX: +(bounds.minX + (maxColumn + 1) * cellSizeM).toFixed(1),
        minZ: +(bounds.minZ + minRow * cellSizeM).toFixed(1),
        maxZ: +(bounds.minZ + (maxRow + 1) * cellSizeM).toFixed(1),
      },
    };
    if (!largest || component.cellCount > largest.cellCount) largest = component;
    if (areaM2 > minimumAreaM2) {
      qualifyingComponentCount += 1;
      if (maxComponents === Infinity || components.length < maxComponents) components.push(component);
      else if (maxComponents > 0) {
        let smallestIndex = 0;
        for (let index = 1; index < components.length; index += 1) {
          if (components[index].areaM2 < components[smallestIndex].areaM2) smallestIndex = index;
        }
        if (component.areaM2 > components[smallestIndex].areaM2) components[smallestIndex] = component;
      }
    }
  }
  components.sort((a, b) => b.areaM2 - a.areaM2);
  return { componentCount, qualifyingComponentCount, largest, components };
}

