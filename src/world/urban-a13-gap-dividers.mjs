const EPSILON = 1e-9;
const MAX_MASK_CELLS = 1_000_000;
const MAX_CANDIDATE_CUTS = 128;
const MAX_SEGMENTS_PER_CHAIN = 4_096;

function validateMask(mask, options) {
  const { columns, rows, origin = [0, 0], cellSize = 1 } = options;
  if (!mask || !Number.isInteger(columns) || columns < 1 || !Number.isInteger(rows) || rows < 1
      || !Array.isArray(origin) || origin.length !== 2 || !origin.every(Number.isFinite)
      || cellSize !== 1 || !mask.length || mask.length !== columns * rows
      || mask.length > MAX_MASK_CELLS
      || (!ArrayBuffer.isView(mask) && !Array.isArray(mask))) {
    throw new TypeError('A13 gap divider needs a bounded 1 m cell mask, dimensions, and finite origin');
  }
  for (let index = 0; index < mask.length; index += 1) {
    const value = mask[index];
    if (!(value === 0 || value === 1 || value === false || value === true)) {
      throw new TypeError('A13 gap mask cells must be boolean or binary');
    }
  }
  return { columns, rows, origin, cellSize };
}

function componentsOf(mask, columns, rows) {
  const visited = new Uint8Array(mask.length);
  const queue = new Int32Array(mask.length);
  const components = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || visited[start]) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    const cells = [];
    let minColumn = columns, maxColumn = -1, minRow = rows, maxRow = -1;
    while (head < tail) {
      const index = queue[head++];
      cells.push(index);
      const row = Math.floor(index / columns), column = index - row * columns;
      minColumn = Math.min(minColumn, column); maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row);
      if (column > 0) {
        const next = index - 1;
        if (mask[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      }
      if (column + 1 < columns) {
        const next = index + 1;
        if (mask[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      }
      if (row > 0) {
        const next = index - columns;
        if (mask[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      }
      if (row + 1 < rows) {
        const next = index + columns;
        if (mask[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      }
    }
    components.push({ cellCount: tail, cells, minColumn, maxColumn, minRow, maxRow });
  }
  components.sort((a, b) => b.cellCount - a.cellCount
    || a.minRow - b.minRow || a.minColumn - b.minColumn);
  return components;
}

function runsInLine(membership, columns, rows, axis, fixedIndex) {
  const runs = [];
  const lineLength = axis === 'horizontal' ? columns : rows;
  const pairedInBounds = axis === 'horizontal' ? fixedIndex + 1 < rows : fixedIndex + 1 < columns;
  let runStart = -1;
  for (let coordinate = 0; coordinate < lineLength; coordinate += 1) {
    const index = axis === 'horizontal'
      ? fixedIndex * columns + coordinate
      : coordinate * columns + fixedIndex;
    const pairedIndex = axis === 'horizontal' ? index + columns : index + 1;
    const isOpen = pairedInBounds && membership[index] && membership[pairedIndex];
    if (isOpen && runStart < 0) runStart = coordinate;
    else if (!isOpen && runStart >= 0) {
      runs.push([runStart, coordinate - 1]);
      runStart = -1;
    }
  }
  if (runStart >= 0) runs.push([runStart, lineLength - 1]);
  return runs;
}

function rectanglesForCut(runs, axis, fixedIndex, origin, segmentLimit, width) {
  const polygons = [];
  for (const [runStart, runEnd] of runs) {
    const runLength = runEnd - runStart + 1;
    if (runLength < 2.5 - EPSILON) continue;
    const segmentCount = Math.ceil(runLength / segmentLimit);
    const segmentLength = runLength / segmentCount;
    if (segmentLength < 2.5 - EPSILON || segmentLength > 12 + EPSILON) return null;
    for (let segment = 0; segment < segmentCount; segment += 1) {
      const startWorld = runStart + segment * segmentLength;
      const endWorld = segment === segmentCount - 1 ? runEnd + 1 : runStart + (segment + 1) * segmentLength;
      if (axis === 'horizontal') {
        const x0 = origin[0] + startWorld;
        const x1 = origin[0] + endWorld;
        const z = origin[1] + fixedIndex + 1;
        polygons.push([[x0, z - width / 2], [x1, z - width / 2], [x1, z + width / 2], [x0, z + width / 2]]);
      } else {
        const z0 = origin[1] + startWorld;
        const z1 = origin[1] + endWorld;
        const x = origin[0] + fixedIndex + 1;
        polygons.push([[x - width / 2, z0], [x + width / 2, z0], [x + width / 2, z1], [x - width / 2, z1]]);
      }
      if (polygons.length > MAX_SEGMENTS_PER_CHAIN) return null;
    }
  }
  return polygons;
}

function largestTargetComponentAfterCut(mask, component, columns, rows, scratch) {
  const { membership, visited, queue } = scratch;
  const visitStamp = ++scratch.visitStamp;
  let largest = 0;
  for (const start of component.cells) {
    if (!mask[start] || visited[start] === visitStamp) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = visitStamp;
    while (head < tail) {
      const index = queue[head++];
      const row = Math.floor(index / columns), column = index - row * columns;
      if (column > 0) {
        const next = index - 1;
        if (membership[next] && mask[next] && visited[next] !== visitStamp) {
          visited[next] = visitStamp; queue[tail++] = next;
        }
      }
      if (column + 1 < columns) {
        const next = index + 1;
        if (membership[next] && mask[next] && visited[next] !== visitStamp) {
          visited[next] = visitStamp; queue[tail++] = next;
        }
      }
      if (row > 0) {
        const next = index - columns;
        if (membership[next] && mask[next] && visited[next] !== visitStamp) {
          visited[next] = visitStamp; queue[tail++] = next;
        }
      }
      if (row + 1 < rows) {
        const next = index + columns;
        if (membership[next] && mask[next] && visited[next] !== visitStamp) {
          visited[next] = visitStamp; queue[tail++] = next;
        }
      }
    }
    largest = Math.max(largest, tail);
  }
  return largest;
}

function blockMaskByRectangles(mask, columns, rows, origin, rectangles, changedCells, changedKinds) {
  let changedCount = 0;
  for (const rectangle of rectangles) {
    const bounds = {
      minX: Math.min(...rectangle.map(point => point[0])), maxX: Math.max(...rectangle.map(point => point[0])),
      minZ: Math.min(...rectangle.map(point => point[1])), maxZ: Math.max(...rectangle.map(point => point[1])),
    };
    const minColumn = Math.max(0, Math.floor(bounds.minX - origin[0]));
    const maxColumn = Math.min(columns - 1, Math.floor(bounds.maxX - origin[0]));
    const minRow = Math.max(0, Math.floor(bounds.minZ - origin[1]));
    const maxRow = Math.min(rows - 1, Math.floor(bounds.maxZ - origin[1]));
    for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
      const x = origin[0] + column + .5, z = origin[1] + row + .5;
      const index = row * columns + column;
      if (mask[index] && x >= bounds.minX - EPSILON && x <= bounds.maxX + EPSILON
          && z >= bounds.minZ - EPSILON && z <= bounds.maxZ + EPSILON) {
        changedCells[changedCount] = index;
        changedKinds[changedCount] = mask[index] === true ? 2 : 1;
        changedCount += 1;
        mask[index] = 0;
      }
    }
  }
  return changedCount;
}

function balancedCutIndices(component, membership, columns, rows, axis, maxCount) {
  const minimum = axis === 'horizontal' ? component.minRow : component.minColumn;
  const maximum = (axis === 'horizontal' ? component.maxRow : component.maxColumn) - 1;
  if (maximum < minimum) return [];
  const lineCounts = new Uint32Array(axis === 'horizontal' ? rows : columns);
  for (const index of component.cells) {
    const row = Math.floor(index / columns), column = index - row * columns;
    lineCounts[axis === 'horizontal' ? row : column] += 1;
  }
  const candidates = [];
  for (let fixedIndex = minimum; fixedIndex <= maximum; fixedIndex += 1) {
    if (!runsInLine(membership, columns, rows, axis, fixedIndex).some(([start, end]) => end - start + 1 >= 2.5)) continue;
    let before = 0, after = 0;
    for (let line = minimum; line < fixedIndex; line += 1) before += lineCounts[line];
    for (let line = fixedIndex + 2; line <= (axis === 'horizontal' ? component.maxRow : component.maxColumn); line += 1) {
      after += lineCounts[line];
    }
    candidates.push({ fixedIndex, balanceScore: Math.max(before, after), balance: Math.abs(before - after) });
  }
  candidates.sort((a, b) => a.balanceScore - b.balanceScore || a.balance - b.balance || a.fixedIndex - b.fixedIndex);
  if (candidates.length <= maxCount) return candidates.map(candidate => candidate.fixedIndex);
  if (maxCount === 1) return [candidates[0].fixedIndex];

  // Equal-balance rows are common in broad rectangular gaps. Taking the first
  // `maxCount` then searches only a tight band around the midpoint, where one
  // existing tree or bed can reject every otherwise useful divider. Sample
  // the complete balance-ordered list so the bounded search also tests
  // physically separated alternatives across the component.
  const selected = [];
  for (let sample = 0; sample < maxCount; sample += 1) {
    const rank = Math.round(sample * (candidates.length - 1) / (maxCount - 1));
    selected.push(candidates[rank].fixedIndex);
  }
  return [...new Set(selected)];
}

/**
 * Returns deterministic 4-neighbor open-cell components for a 1 m mask.
 * `mask[row * columns + column]` is 1/true for open turf and 0/false for a
 * blocker. The input and work are bounded to one million cells.
 */
export function analyzeUrbanA13GapComponents(mask, options = {}) {
  const { columns, rows } = validateMask(mask, options);
  return Object.freeze(componentsOf(mask, columns, rows).map(component => Object.freeze({
    areaM2: component.cellCount,
    cellCount: component.cellCount,
    bounds: Object.freeze({ minColumn: component.minColumn, maxColumn: component.maxColumn,
      minRow: component.minRow, maxRow: component.maxRow }),
  })));
}

function cropGapComponent(mask, columns, origin, component) {
  if (!component) return null;
  const cropColumns = component.maxColumn - component.minColumn + 1;
  const cropRows = component.maxRow - component.minRow + 1;
  const cropMask = new Uint8Array(cropColumns * cropRows);
  for (const index of component.cells) {
    const row = Math.floor(index / columns), column = index - row * columns;
    cropMask[(row - component.minRow) * cropColumns + column - component.minColumn] = mask[index] ? 1 : 0;
  }
  return Object.freeze({
    mask: cropMask,
    columns: cropColumns,
    rows: cropRows,
    origin: Object.freeze([origin[0] + component.minColumn, origin[1] + component.minRow]),
    areaM2: component.cellCount,
  });
}

/** Crops a bounded, area-ordered set of over-target components in one scan. */
export function cropUrbanA13GapComponents(mask, options = {}, {
  targetAreaM2 = 0, maxComponents = 4,
} = {}) {
  const { columns, rows, origin = [0, 0] } = validateMask(mask, options);
  if (!Number.isFinite(targetAreaM2) || targetAreaM2 < 0
      || !Number.isInteger(maxComponents) || maxComponents < 1 || maxComponents > 16) {
    throw new TypeError('A13 component crop options exceed their bounded limits');
  }
  return Object.freeze(componentsOf(mask, columns, rows)
    .filter(component => component.cellCount > targetAreaM2)
    .slice(0, maxComponents)
    .map(component => cropGapComponent(mask, columns, origin, component)));
}

/**
 * Enumerates bounded straight cuts through adjacent clear cell rows or
 * columns in the largest open component, ordered by their simulated reduction.
 * Returned touching rectangles are <=12 m long; callers should validate each
 * footprint against authoritative face, road, parcel, and existing-feature
 * clearance geometry before placing it.
 */
export function planUrbanA13GapDividerCandidates(mask, options = {}) {
  const {
    columns, rows, origin = [0, 0], cellSize = 1,
    targetAreaM2 = 100, maxSegmentLengthM = 12, bedWidthM = 1.5,
    maxCandidateCuts = MAX_CANDIDATE_CUTS, maxResults = 12,
    excludedCuts = [],
  } = options;
  validateMask(mask, { columns, rows, origin, cellSize });
  if (!Number.isFinite(targetAreaM2) || targetAreaM2 < 0
      || !Number.isFinite(maxSegmentLengthM) || maxSegmentLengthM < 1 || maxSegmentLengthM > 12
      || !Number.isFinite(bedWidthM) || bedWidthM < 1 || bedWidthM > 5
      || !Number.isInteger(maxCandidateCuts) || maxCandidateCuts < 2 || maxCandidateCuts > MAX_CANDIDATE_CUTS
      || !Number.isInteger(maxResults) || maxResults < 1 || maxResults > MAX_CANDIDATE_CUTS
      || !Array.isArray(excludedCuts) || excludedCuts.length > MAX_CANDIDATE_CUTS
      || excludedCuts.some(cut => !['horizontal', 'vertical'].includes(cut?.axis)
        || !Number.isInteger(cut?.fixedIndex))) {
    throw new TypeError('A13 gap divider options exceed their bounded physical limits');
  }
  const components = componentsOf(mask, columns, rows);
  const largest = components[0];
  if (!largest || largest.cellCount <= targetAreaM2) return Object.freeze([]);

  const beforeAreaM2 = largest.cellCount;
  const segmentLimit = Math.max(1, Math.floor(maxSegmentLengthM / cellSize));
  const scratch = {
    membership: new Uint8Array(mask.length),
    visited: new Uint32Array(mask.length),
    queue: new Int32Array(largest.cellCount),
    changedCells: new Int32Array(mask.length),
    changedKinds: new Uint8Array(mask.length),
    visitStamp: 0,
  };
  for (const index of largest.cells) scratch.membership[index] = 1;
  const candidates = [];
  const horizontalSlots = Math.floor(maxCandidateCuts / 2)
    + (maxCandidateCuts % 2 && largest.maxRow - largest.minRow >= largest.maxColumn - largest.minColumn ? 1 : 0);
  const axisBudgets = { horizontal: horizontalSlots, vertical: maxCandidateCuts - horizontalSlots };
  for (const axis of ['horizontal', 'vertical']) {
    const fixedIndices = balancedCutIndices(largest, scratch.membership, columns, rows, axis, axisBudgets[axis]);
    for (const fixedIndex of fixedIndices) {
      if (excludedCuts.some(cut => cut.axis === axis && cut.fixedIndex === fixedIndex)) continue;
      const runs = runsInLine(scratch.membership, columns, rows, axis, fixedIndex);
      if (!runs.length) continue;
      const polygons = rectanglesForCut(runs, axis, fixedIndex, origin, segmentLimit, bedWidthM);
      if (!polygons?.length) continue;
      const changedCount = blockMaskByRectangles(mask, columns, rows, origin, polygons,
        scratch.changedCells, scratch.changedKinds);
      let afterAreaM2;
      try {
        afterAreaM2 = largestTargetComponentAfterCut(mask, largest, columns, rows, scratch);
      } finally {
        for (let index = 0; index < changedCount; index += 1) {
          mask[scratch.changedCells[index]] = scratch.changedKinds[index] === 2 ? true : 1;
        }
      }
      if (afterAreaM2 >= beforeAreaM2) continue;
      candidates.push({ axis, fixedIndex, afterAreaM2, polygons });
    }
  }
  candidates.sort((a, b) => a.afterAreaM2 - b.afterAreaM2
    || (a.axis === b.axis ? 0 : a.axis === 'horizontal' ? -1 : 1)
    || a.fixedIndex - b.fixedIndex);
  return Object.freeze(candidates.slice(0, maxResults).map(candidate => Object.freeze({
    beforeAreaM2,
    afterAreaM2: candidate.afterAreaM2,
    axis: candidate.axis,
    fixedIndex: candidate.fixedIndex,
    segments: Object.freeze(candidate.polygons.map(points => Object.freeze(points.map(point => Object.freeze(point))))),
  })));
}

/**
 * Tries the largest over-target components first and falls through when every
 * candidate is rejected by caller-owned geometry checks. Candidate work is
 * shared across the bounded component and offset sweep.
 */
export function searchUrbanA13GapDividerFallback(mask, options = {}, acceptCandidate) {
  const {
    columns, rows, origin = [0, 0], targetAreaM2 = 100,
    maxSegmentLengthM = 12, bedWidthM = 1.5,
    maxCandidateCuts = 96, maxComponents = 4,
    retryOffsets = [[0, 0], [.5, 0], [0, .5], [.5, .5]],
  } = options;
  if (typeof acceptCandidate !== 'function' || !Number.isInteger(maxCandidateCuts)
      || maxCandidateCuts < 2 || maxCandidateCuts > 96 || !Array.isArray(retryOffsets)
      || retryOffsets.length < 1 || retryOffsets.length > 4) {
    throw new TypeError('A13 fallback search exceeds its bounded candidate limits');
  }
  const targets = cropUrbanA13GapComponents(mask, { columns, rows, origin }, {
    targetAreaM2, maxComponents,
  });
  const initialCandidateBudget = Math.min(maxCandidateCuts,
    targets.reduce((sum, target) => sum + target.columns + target.rows, 0));
  let candidateBudgetRemaining = initialCandidateBudget;
  let offsetRetries = 0;
  for (let componentIndex = 0; componentIndex < targets.length; componentIndex += 1) {
    const target = targets[componentIndex];
    for (let offsetIndex = 0; offsetIndex < retryOffsets.length; offsetIndex += 1) {
      const [offsetX, offsetZ] = retryOffsets[offsetIndex];
      if (offsetIndex > 0) offsetRetries += 1;
      const callsRemaining = (targets.length - componentIndex) * retryOffsets.length - offsetIndex;
      const perCallShare = Math.floor(candidateBudgetRemaining / callsRemaining);
      const candidateCutBudget = Math.min(perCallShare, target.columns + target.rows);
      if (candidateCutBudget < 2) break;
      candidateBudgetRemaining -= candidateCutBudget;
      const dividerCandidates = planUrbanA13GapDividerCandidates(target.mask, {
        columns: target.columns,
        rows: target.rows,
        origin: [target.origin[0] + offsetX, target.origin[1] + offsetZ],
        targetAreaM2,
        maxSegmentLengthM,
        bedWidthM,
        maxCandidateCuts: candidateCutBudget,
        maxResults: candidateCutBudget,
      });
      let bestPlan = null;
      for (const divider of dividerCandidates) {
        const plan = acceptCandidate(divider, {
          componentIndex, target, offsetX, offsetZ, candidateCutBudget,
        });
        if (!plan) continue;
        const improvesMore = !bestPlan || plan.afterAreaM2 < bestPlan.afterAreaM2;
        const sameProgressFewerBeds = bestPlan && plan.afterAreaM2 === bestPlan.afterAreaM2
          && plan.staged.length < bestPlan.staged.length;
        if (improvesMore || sameProgressFewerBeds) bestPlan = plan;
      }
      if (bestPlan) return Object.freeze({
        plan: bestPlan, target, componentIndex, offsetX, offsetZ, offsetRetries,
        candidateBudgetUsed: initialCandidateBudget - candidateBudgetRemaining,
      });
    }
  }
  return Object.freeze({
    plan: null, target: null, componentIndex: -1, offsetRetries,
    candidateBudgetUsed: initialCandidateBudget - candidateBudgetRemaining,
  });
}

/** Returns the single best divider for existing callers that need one cut. */
export function planUrbanA13GapDivider(mask, options = {}) {
  return planUrbanA13GapDividerCandidates(mask, { ...options, maxResults: 1 })[0] ?? null;
}
