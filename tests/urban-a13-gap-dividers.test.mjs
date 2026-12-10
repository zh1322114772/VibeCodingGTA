import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeUrbanA13GapComponents,
  cropUrbanA13GapComponents,
  planUrbanA13GapDivider,
  planUrbanA13GapDividerCandidates,
  searchUrbanA13GapDividerFallback,
} from '../src/world/urban-a13-gap-dividers.mjs';

function rectangleMask(columns, rows, { minColumn = 0, maxColumn = columns - 1, minRow = 0, maxRow = rows - 1 } = {}) {
  const mask = new Uint8Array(columns * rows);
  for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
    mask[row * columns + column] = 1;
  }
  return mask;
}

function cutMask(mask, columns, rows, divider, origin = [0, 0]) {
  const result = Uint8Array.from(mask);
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const point = [origin[0] + column + .5, origin[1] + row + .5];
    if (divider.segments.some(polygon => pointInPolygon(point, polygon))) result[row * columns + column] = 0;
  }
  return result;
}

function pointInPolygon([x, z], polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const [ax, az] = polygon[previous], [bx, bz] = polygon[index];
    if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && z >= Math.min(az, bz) && z <= Math.max(az, bz)
        && Math.abs((bx - ax) * (z - az) - (bz - az) * (x - ax)) < 1e-9) return true;
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

function assertTouchingChain(segments, axis) {
  assert.ok(segments.length > 0);
  const sorted = segments.map(polygon => ({
    length: axis === 'horizontal' ? polygon[1][0] - polygon[0][0] : polygon[2][1] - polygon[1][1],
    start: axis === 'horizontal' ? polygon[0][0] : polygon[0][1],
    end: axis === 'horizontal' ? polygon[1][0] : polygon[2][1],
  })).sort((a, b) => a.start - b.start);
  for (const segment of sorted) assert.ok(segment.length >= 2.5 - 1e-9 && segment.length <= 12 + 1e-9);
  const lines = new Map();
  for (const polygon of segments) {
    const line = axis === 'horizontal' ? polygon[0][1] : polygon[0][0];
    const interval = axis === 'horizontal'
      ? [polygon[0][0], polygon[1][0]] : [polygon[0][1], polygon[3][1]];
    const group = lines.get(line) ?? [];
    group.push(interval);
    lines.set(line, group);
  }
  for (const intervals of lines.values()) {
    intervals.sort((a, b) => a[0] - b[0]);
    for (let index = 1; index < intervals.length; index += 1) {
      assert.ok(Math.abs(intervals[index - 1][1] - intervals[index][0]) < 1e-9,
        'successive segments in each chain touch edge-to-edge');
    }
  }
}

test('1 m component analysis uses 4-neighbor connectivity and deterministic area order', () => {
  const mask = new Uint8Array(8 * 8);
  mask[0] = 1;
  mask[9] = 1; // Diagonal only: a separate component.
  for (let row = 3; row <= 5; row += 1) for (let column = 3; column <= 5; column += 1) mask[row * 8 + column] = 1;
  assert.deepEqual(analyzeUrbanA13GapComponents(mask, { columns: 8, rows: 8 }), [
    { areaM2: 9, cellCount: 9, bounds: { minColumn: 3, maxColumn: 5, minRow: 3, maxRow: 5 } },
    { areaM2: 1, cellCount: 1, bounds: { minColumn: 0, maxColumn: 0, minRow: 0, maxRow: 0 } },
    { areaM2: 1, cellCount: 1, bounds: { minColumn: 1, maxColumn: 1, minRow: 1, maxRow: 1 } },
  ]);
});

test('bounded edge-to-edge bed chain reduces a large rectangular component', () => {
  const columns = 40, rows = 32;
  const mask = rectangleMask(columns, rows);
  const divider = planUrbanA13GapDivider(mask, { columns, rows, targetAreaM2: 100 });
  assert.ok(divider);
  assert.equal(divider.beforeAreaM2, columns * rows);
  assert.ok(divider.afterAreaM2 < divider.beforeAreaM2);
  assert.equal(divider.axis, 'horizontal');
  assertTouchingChain(divider.segments, divider.axis);
  const after = analyzeUrbanA13GapComponents(cutMask(mask, columns, rows, divider), { columns, rows });
  assert.equal(after[0].areaM2, divider.afterAreaM2, 'simulated returned footprints match the reported split');
});

test('13 m cut runs rebalance into physical bed segments without a short remainder', () => {
  const columns = 13, rows = 13;
  const mask = rectangleMask(columns, rows);
  const divider = planUrbanA13GapDivider(mask, { columns, rows });
  assert.ok(divider);
  assert.equal(divider.axis, 'horizontal');
  assert.equal(divider.segments.length, 2);
  const lengths = divider.segments.map(polygon => polygon[1][0] - polygon[0][0]);
  assert.deepEqual(lengths, [6.5, 6.5]);
  assertTouchingChain(divider.segments, divider.axis);
  const after = analyzeUrbanA13GapComponents(cutMask(mask, columns, rows, divider), { columns, rows });
  assert.equal(after[0].areaM2, divider.afterAreaM2);
});

test('divider finds a split in an irregular component with a notch', () => {
  const columns = 36, rows = 30;
  const mask = rectangleMask(columns, rows);
  // A connected notch creates an irregular, non-rectangular open component.
  for (let row = 10; row <= 19; row += 1) for (let column = 16; column < columns; column += 1) {
    mask[row * columns + column] = 0;
  }
  const before = analyzeUrbanA13GapComponents(mask, { columns, rows })[0].areaM2;
  const divider = planUrbanA13GapDivider(mask, { columns, rows, origin: [-18, 7], targetAreaM2: 100 });
  assert.ok(divider);
  assert.ok(divider.afterAreaM2 < before, `largest area ${divider.beforeAreaM2} should shrink`);
  assertTouchingChain(divider.segments, divider.axis);
  const after = analyzeUrbanA13GapComponents(cutMask(mask, columns, rows, divider, [-18, 7]), { columns, rows, origin: [-18, 7] });
  assert.equal(after[0].areaM2, divider.afterAreaM2);
  assert.ok(divider.segments.flat(2).every(Number.isFinite));
});

test('divider output is deterministic and returns null when the largest component is already small', () => {
  const mask = rectangleMask(30, 20, { minColumn: 2, maxColumn: 9, minRow: 3, maxRow: 8 });
  assert.equal(planUrbanA13GapDivider(mask, { columns: 30, rows: 20, targetAreaM2: 100 }), null);
  const largeMask = rectangleMask(30, 20);
  assert.deepEqual(
    planUrbanA13GapDivider(largeMask, { columns: 30, rows: 20 }),
    planUrbanA13GapDivider(largeMask, { columns: 30, rows: 20 }),
  );
});

test('candidate enumeration exposes bounded alternatives in deterministic improvement order', () => {
  const columns = 44, rows = 36;
  const mask = rectangleMask(columns, rows);
  for (let row = 9; row <= 18; row += 1) {
    mask[row * columns + 21] = 0;
    mask[row * columns + 22] = 0;
  }
  const originalMask = Uint8Array.from(mask);
  const options = { columns, rows, maxCandidateCuts: 32, maxResults: 12 };
  const first = planUrbanA13GapDividerCandidates(mask, options);
  const second = planUrbanA13GapDividerCandidates(mask, options);
  assert.deepEqual(mask, originalMask, 'candidate simulation restores the caller mask');
  assert.deepEqual(first, second);
  assert.ok(first.length > 1 && first.length <= options.maxResults);
  assert.deepEqual(first.map(candidate => candidate.afterAreaM2),
    [...first.map(candidate => candidate.afterAreaM2)].sort((a, b) => a - b));
  assert.deepEqual(planUrbanA13GapDivider(mask, options), first[0]);
  assert.equal(new Set(first.map(candidate => `${candidate.axis}:${candidate.fixedIndex}`)).size, first.length);

  const booleanMask = Array.from(rectangleMask(20, 20), Boolean);
  planUrbanA13GapDivider(booleanMask, { columns: 20, rows: 20 });
  assert.ok(booleanMask.every(value => typeof value === 'boolean'), 'boolean input retains its cell type');
});

test('balanced candidate search samples the full span of broad components', () => {
  const columns = 80, rows = 200;
  const mask = rectangleMask(columns, rows);
  const candidates = planUrbanA13GapDividerCandidates(mask, {
    columns, rows, maxCandidateCuts: 48, maxResults: 48,
  });
  const horizontal = candidates.filter(candidate => candidate.axis === 'horizontal');
  const vertical = candidates.filter(candidate => candidate.axis === 'vertical');
  assert.equal(horizontal.length, 24);
  assert.equal(vertical.length, 24);
  assert.ok(Math.max(...horizontal.map(candidate => candidate.fixedIndex))
    - Math.min(...horizontal.map(candidate => candidate.fixedIndex)) > 150,
  'horizontal candidates cover the component instead of clustering around its midpoint');
  assert.ok(Math.max(...vertical.map(candidate => candidate.fixedIndex))
    - Math.min(...vertical.map(candidate => candidate.fixedIndex)) > 40);
});

test('bounded component fallback can skip an uncuttable largest gap and split the next gap', () => {
  const columns = 80, rows = 50;
  const mask = new Uint8Array(columns * rows);
  for (let row = 0; row < 40; row += 1) for (let column = 0; column < 40; column += 1) {
    mask[row * columns + column] = 1;
  }
  for (let row = 10; row < 30; row += 1) for (let column = 55; column < 75; column += 1) {
    mask[row * columns + column] = 1;
  }
  const options = { columns, rows, origin: [-40, 12] };
  const [largest, smaller] = cropUrbanA13GapComponents(mask, options, {
    targetAreaM2: 100, maxComponents: 4,
  });
  assert.equal(largest.areaM2, 1_600);
  assert.equal(smaller.areaM2, 400);
  assert.deepEqual(smaller.origin, [15, 22]);
  assert.equal(analyzeUrbanA13GapComponents(smaller.mask, {
    columns: smaller.columns, rows: smaller.rows,
  })[0].areaM2, smaller.areaM2, 'the crop contains only its selected component');

  const rejectedLargestOffsets = new Set();
  const searchTrace = [];
  const searchedCalls = new Map();
  const fallback = searchUrbanA13GapDividerFallback(mask, {
    ...options, targetAreaM2: 100, maxCandidateCuts: 96, maxComponents: 4,
  }, (divider, context) => {
    searchedCalls.set(`${context.componentIndex}:${context.offsetX},${context.offsetZ}`, context.candidateCutBudget);
    searchTrace.push(context.componentIndex);
    if (context.componentIndex === 0) {
      rejectedLargestOffsets.add(`${context.offsetX},${context.offsetZ}`);
      return null; // Stand-in for the production exact-geometry rejection.
    }
    return { afterAreaM2: divider.afterAreaM2, staged: [{}] };
  });
  assert.deepEqual([...rejectedLargestOffsets], ['0,0', '0.5,0', '0,0.5', '0.5,0.5'],
    'the helper finishes the larger component offset sweep before falling through');
  assert.ok(searchTrace.indexOf(1) > searchTrace.lastIndexOf(0),
    'the smaller component is evaluated only after the larger component is fully rejected');
  assert.equal(fallback.componentIndex, 1);
  assert.equal(fallback.target.areaM2, smaller.areaM2);
  assert.ok(fallback.plan.afterAreaM2 < fallback.target.areaM2);
  assert.ok([...searchedCalls.values()].reduce((sum, budget) => sum + budget, 0) <= 96,
    'all component and offset attempts share the 96-candidate ceiling');
});

test('minimum candidate budget selects one deterministic best-balanced cut per axis', () => {
  const columns = 80, rows = 200;
  const mask = rectangleMask(columns, rows);
  const options = { columns, rows, maxCandidateCuts: 2, maxResults: 2 };
  const candidates = planUrbanA13GapDividerCandidates(mask, options);
  assert.deepEqual(candidates, planUrbanA13GapDividerCandidates(mask, options));
  assert.equal(candidates.length, 2);
  assert.deepEqual(candidates.map(candidate => candidate.axis).sort(), ['horizontal', 'vertical']);
  assert.ok(candidates.every(candidate => candidate.afterAreaM2 < candidate.beforeAreaM2));
});

test('odd candidate budgets remain strict total bounds', () => {
  const columns = 80, rows = 200;
  const mask = rectangleMask(columns, rows);
  for (const [maxCandidateCuts, expectedHorizontal, expectedVertical] of [[3, 2, 1], [5, 3, 2]]) {
    const options = { columns, rows, maxCandidateCuts, maxResults: 48 };
    const candidates = planUrbanA13GapDividerCandidates(mask, options);
    assert.equal(candidates.length, maxCandidateCuts);
    assert.equal(candidates.filter(candidate => candidate.axis === 'horizontal').length, expectedHorizontal);
    assert.equal(candidates.filter(candidate => candidate.axis === 'vertical').length, expectedVertical);
    assert.deepEqual(candidates, planUrbanA13GapDividerCandidates(mask, options));
  }
});

test('divider enforces its mask, size, and geometry work bounds', () => {
  assert.throws(() => analyzeUrbanA13GapComponents(new Uint8Array(9), { columns: 3, rows: 3, cellSize: 2 }), TypeError);
  assert.throws(() => analyzeUrbanA13GapComponents([1, 0, 2, 1], { columns: 2, rows: 2 }), TypeError);
  assert.throws(() => planUrbanA13GapDivider(new Uint8Array(4), {
    columns: 2, rows: 2, maxSegmentLengthM: 13,
  }), TypeError);
  assert.throws(() => planUrbanA13GapDivider(new Uint8Array(4), {
    columns: 2, rows: 2, maxCandidateCuts: 129,
  }), TypeError);
  const largestBoundedSearch = planUrbanA13GapDividerCandidates(rectangleMask(20, 20), {
    columns: 20, rows: 20, maxCandidateCuts: 128, maxResults: 128,
  });
  assert.ok(largestBoundedSearch.length <= 128, 'the expanded search remains within its explicit bound');
});
