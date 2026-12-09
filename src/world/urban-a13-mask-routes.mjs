const MAX_MASK_CELLS = 1_000_000;
const MAX_ENDPOINTS = 4_096;
const MAX_CANDIDATES = 256;
const MAX_EXPANDED_CELLS = 1_000_000;
const MAX_ROUTE_CELLS = 20_000;
const MAX_ROUTE_PAIR_PROBES = 2_048;
const MAX_ROUTE_PAIRS_PER_START = 64;
const MAX_CANDIDATE_ROUTE_CELLS = 200_000;

function validateMask(mask, columns, rows) {
  const isArray = Array.isArray(mask);
  const isTypedArray = ArrayBuffer.isView(mask) && !(mask instanceof DataView);
  if ((!isArray && !isTypedArray) || !Number.isInteger(columns) || columns < 1
      || !Number.isInteger(rows) || rows < 1 || !Number.isSafeInteger(columns * rows)
      || columns * rows > MAX_MASK_CELLS || mask.length !== columns * rows) {
    throw new TypeError('A13 mask routes need a bounded binary mask and matching dimensions');
  }
  for (let index = 0; index < mask.length; index += 1) {
    const value = mask[index];
    if (!(value === 0 || value === 1 || value === false || value === true)) {
      throw new TypeError('A13 mask route cells must be boolean or binary');
    }
  }
  return columns * rows;
}

function validateEndpoints(cells, name, mask, cellCount) {
  if (!Array.isArray(cells) || cells.length > MAX_ENDPOINTS) {
    throw new TypeError(`${name} must be an array of at most ${MAX_ENDPOINTS} cell indices`);
  }
  const unique = new Set();
  for (const cell of cells) {
    if (!Number.isInteger(cell)) throw new TypeError(`${name} must contain integer cell indices`);
    if (cell < 0 || cell >= cellCount) throw new RangeError(`${name} contains an out-of-range cell index`);
    if (!mask[cell]) throw new RangeError(`${name} contains a blocked cell`);
    unique.add(cell);
  }
  return [...unique].sort((a, b) => a - b);
}

/**
 * Find deterministic shortest 4-neighbor routes between open mask cells.
 * Cell indices use `row * columns + column`; every returned route contains
 * both endpoints. `maxExpandedCells` is shared across all start searches.
 * Pair probes and the combined stored route cells are separately bounded.
 * This helper checks only binary-mask occupancy. The caller must validate
 * the eventual world-space corridor width and its geometry clearances.
 */
export function planUrbanA13MaskRouteCandidates(mask, {
  columns,
  rows,
  startCells,
  endCells,
  maxCandidates = 24,
  maxExpandedCells = 200_000,
  maxRouteCells = MAX_ROUTE_CELLS,
  maxRoutePairProbes = MAX_ROUTE_PAIR_PROBES,
  maxCandidateRouteCells = MAX_CANDIDATE_ROUTE_CELLS,
} = {}) {
  const cellCount = validateMask(mask, columns, rows);
  const starts = validateEndpoints(startCells, 'startCells', mask, cellCount);
  const ends = validateEndpoints(endCells, 'endCells', mask, cellCount);
  if (!Number.isInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > MAX_CANDIDATES
      || !Number.isInteger(maxExpandedCells) || maxExpandedCells < 0
      || maxExpandedCells > MAX_EXPANDED_CELLS
      || !Number.isInteger(maxRouteCells) || maxRouteCells < 1
      || maxRouteCells > MAX_ROUTE_CELLS
      || !Number.isInteger(maxRoutePairProbes) || maxRoutePairProbes < 0
      || maxRoutePairProbes > MAX_ROUTE_PAIR_PROBES
      || !Number.isInteger(maxCandidateRouteCells) || maxCandidateRouteCells < 0
      || maxCandidateRouteCells > MAX_CANDIDATE_ROUTE_CELLS) {
    throw new RangeError('A13 mask route budgets exceed their bounded limits');
  }
  if (!starts.length || !ends.length) return Object.freeze([]);

  const endFlags = new Uint8Array(cellCount);
  for (const cell of ends) endFlags[cell] = 1;
  const visitStamp = new Uint32Array(cellCount);
  const distance = new Int32Array(cellCount);
  const parent = new Int32Array(cellCount);
  const queue = new Int32Array(cellCount);
  let candidates = [];
  let stamp = 0;
  let expandedCells = 0;
  let routePairProbes = 0;

  const tryStoreRoute = (startCell, endCell, routeLength) => {
    if (routeLength > maxCandidateRouteCells) return;
    const descriptor = { startCell, endCell, routeLength, cells: null };
    let insertionIndex = 0;
    while (insertionIndex < candidates.length) {
      const existing = candidates[insertionIndex];
      if (routeLength < existing.routeLength
          || (routeLength === existing.routeLength && (startCell < existing.startCell
            || (startCell === existing.startCell && endCell < existing.endCell)))) break;
      insertionIndex += 1;
    }
    if (insertionIndex >= maxCandidates) return;

    const retained = candidates.slice();
    retained.splice(insertionIndex, 0, descriptor);
    if (retained.length > maxCandidates) retained.pop();
    let retainedCells = retained.reduce((sum, candidate) => sum + candidate.routeLength, 0);
    while (retainedCells > maxCandidateRouteCells && retained.length) {
      retainedCells -= retained.pop().routeLength;
    }
    if (!retained.includes(descriptor)) return;

    const cells = endCell === startCell ? [startCell] : [];
    if (endCell !== startCell) {
      for (let cell = endCell; cell !== -1; cell = parent[cell]) cells.push(cell);
      cells.reverse();
    }
    descriptor.cells = cells;
    candidates = retained;
  };

  for (const startCell of starts) {
    if (routePairProbes >= maxRoutePairProbes) break;
    const discoveredEnds = new Set();
    if (endFlags[startCell]) discoveredEnds.add(startCell);
    if (discoveredEnds.size < ends.length && expandedCells < maxExpandedCells
        && routePairProbes < maxRoutePairProbes) {
      stamp += 1;
      let head = 0, tail = 0;
      queue[tail++] = startCell;
      visitStamp[startCell] = stamp;
      distance[startCell] = 0;
      parent[startCell] = -1;
      const enqueue = (next, current, currentDistance) => {
        if (next < 0 || !mask[next] || visitStamp[next] === stamp) return;
        visitStamp[next] = stamp;
        distance[next] = currentDistance + 1;
        parent[next] = current;
        queue[tail++] = next;
        if (endFlags[next]) discoveredEnds.add(next);
      };
      while (head < tail && expandedCells < maxExpandedCells && discoveredEnds.size < ends.length) {
        const current = queue[head++];
        expandedCells += 1;
        const currentDistance = distance[current];
        if (currentDistance + 2 > maxRouteCells) continue;
        const row = Math.floor(current / columns);
        const column = current - row * columns;
        // Flat indices make this order up, left, right, down and therefore
        // give equal-length paths a stable tie break.
        if (row > 0) enqueue(current - columns, current, currentDistance);
        if (column > 0) enqueue(current - 1, current, currentDistance);
        if (column + 1 < columns) enqueue(current + 1, current, currentDistance);
        if (row + 1 < rows) enqueue(current + columns, current, currentDistance);
      }
    }

    const orderedEnds = [...discoveredEnds].sort((a, b) => distance[a] - distance[b] || a - b);
    const perStartProbeLimit = Math.min(MAX_ROUTE_PAIRS_PER_START, maxRoutePairProbes);
    let startPairProbes = 0;
    for (const endCell of orderedEnds) {
      if (routePairProbes >= maxRoutePairProbes || startPairProbes >= perStartProbeLimit) break;
      routePairProbes += 1;
      startPairProbes += 1;
      const routeLength = endCell === startCell ? 1 : distance[endCell] + 1;
      tryStoreRoute(startCell, endCell, routeLength);
    }
    if (expandedCells >= maxExpandedCells || routePairProbes >= maxRoutePairProbes) break;
  }

  candidates.sort((a, b) => a.routeLength - b.routeLength
    || a.startCell - b.startCell || a.endCell - b.endCell);
  return Object.freeze(candidates.map(candidate => Object.freeze({
    startCell: candidate.startCell,
    endCell: candidate.endCell,
    cells: Object.freeze(candidate.cells),
  })));
}
