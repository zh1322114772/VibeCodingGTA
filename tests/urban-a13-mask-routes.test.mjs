import test from 'node:test';
import assert from 'node:assert/strict';
import { planUrbanA13MaskRouteCandidates } from '../src/world/urban-a13-mask-routes.mjs';

function openMask(columns, rows) {
  return new Uint8Array(columns * rows).fill(1);
}

test('returns shortest deterministic 4-neighbor routes ordered by length and endpoints', () => {
  const mask = openMask(5, 5);
  const options = {
    columns: 5,
    rows: 5,
    startCells: [20, 0, 0],
    endCells: [24, 4, 4],
  };
  const routes = planUrbanA13MaskRouteCandidates(mask, options);
  assert.deepEqual(routes, planUrbanA13MaskRouteCandidates(mask, options));
  assert.deepEqual(routes.map(({ startCell, endCell, cells }) => [startCell, endCell, cells.length]), [
    [0, 4, 5], [20, 24, 5], [0, 24, 9], [20, 4, 9],
  ]);
  assert.deepEqual(routes[0].cells, [0, 1, 2, 3, 4], 'up/left/right/down tie order is stable');
  for (const route of routes) {
    assert.equal(route.cells[0], route.startCell);
    assert.equal(route.cells.at(-1), route.endCell);
    for (let index = 1; index < route.cells.length; index += 1) {
      const first = route.cells[index - 1], second = route.cells[index];
      const distance = Math.abs(first % 5 - second % 5) + Math.abs(Math.floor(first / 5) - Math.floor(second / 5));
      assert.equal(distance, 1, 'routes use only orthogonal neighbor cells');
    }
  }
});

test('does not cross blocked cells and returns no route for disconnected endpoint pairs', () => {
  const columns = 7, rows = 5, mask = openMask(columns, rows);
  for (let row = 0; row < rows; row += 1) mask[row * columns + 3] = 0;
  assert.deepEqual(planUrbanA13MaskRouteCandidates(mask, {
    columns, rows, startCells: [2 * columns + 1], endCells: [2 * columns + 5],
  }), []);
  assert.throws(() => planUrbanA13MaskRouteCandidates(mask, {
    columns, rows, startCells: [2 * columns + 3], endCells: [2 * columns + 5],
  }), RangeError, 'blocked endpoints are rejected');
});

test('preserves the caller mask and returns immutable route data', () => {
  const mask = Array.from(openMask(6, 4), Boolean);
  const original = [...mask];
  const routes = planUrbanA13MaskRouteCandidates(mask, {
    columns: 6, rows: 4, startCells: [0], endCells: [23],
  });
  assert.deepEqual(mask, original);
  assert.ok(Object.isFrozen(routes));
  assert.ok(Object.isFrozen(routes[0]));
  assert.ok(Object.isFrozen(routes[0].cells));
  assert.ok(mask.every(value => typeof value === 'boolean'));
});

test('enforces route length, total expansion, candidate, and endpoint budgets', () => {
  const longMask = openMask(10, 1);
  assert.deepEqual(planUrbanA13MaskRouteCandidates(longMask, {
    columns: 10, rows: 1, startCells: [0], endCells: [9], maxRouteCells: 4,
  }), []);

  const squareMask = openMask(5, 5);
  assert.deepEqual(planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: [0], endCells: [24], maxExpandedCells: 1,
  }), []);
  assert.throws(() => planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: [0], endCells: [24], maxCandidates: 257,
  }), RangeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: [0], endCells: [24], maxExpandedCells: 1_000_001,
  }), RangeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: [0], endCells: [24], maxRouteCells: 20_001,
  }), RangeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: new Array(4_097).fill(0), endCells: [24],
  }), TypeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: [0], endCells: [24], maxRoutePairProbes: 2_049,
  }), RangeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(squareMask, {
    columns: 5, rows: 5, startCells: [0], endCells: [24], maxCandidateRouteCells: 200_001,
  }), RangeError);
});

test('many endpoint pairs stay within explicit probe and candidate-storage budgets', () => {
  const columns = 10, rows = 10, mask = openMask(columns, rows);
  const starts = Array.from({ length: columns }, (_, column) => column);
  const ends = Array.from({ length: columns }, (_, column) => (rows - 1) * columns + column);
  const options = {
    columns, rows, startCells: starts, endCells: ends,
    maxCandidates: 24, maxRoutePairProbes: 10, maxCandidateRouteCells: 128,
  };
  const routes = planUrbanA13MaskRouteCandidates(mask, options);
  assert.deepEqual(routes, planUrbanA13MaskRouteCandidates(mask, options));
  assert.ok(routes.length > 1 && routes.length <= options.maxCandidates);
  assert.ok(routes.every(route => route.startCell === starts[0]),
    'the probe budget deterministically bounds the endpoint-pair search');
  assert.ok(routes.every(route => route.endCell >= (rows - 1) * columns
    && route.endCell < rows * columns));
  assert.ok(routes.reduce((sum, route) => sum + route.cells.length, 0) <= options.maxCandidateRouteCells,
    'stored paths remain within the combined cell budget');
  assert.deepEqual(routes.map(route => route.cells.length),
    [...routes.map(route => route.cells.length)].sort((a, b) => a - b),
    'the bounded retained alternatives remain the shortest probed paths');

  const singleProbe = planUrbanA13MaskRouteCandidates(mask, {
    ...options, maxRoutePairProbes: 1,
  });
  assert.deepEqual(singleProbe.map(({ startCell, endCell }) => [startCell, endCell]), [[0, 90]],
    'one allowed route-pair probe yields only the nearest deterministic endpoint alternative');
});

test('validates dimensions, binary values, and endpoint ranges', () => {
  assert.throws(() => planUrbanA13MaskRouteCandidates([1, 1, 1], {
    columns: 2, rows: 2, startCells: [0], endCells: [1],
  }), TypeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates([1, 0, 2, 1], {
    columns: 2, rows: 2, startCells: [0], endCells: [3],
  }), TypeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(openMask(2, 2), {
    columns: 2, rows: 2, startCells: [1.5], endCells: [3],
  }), TypeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(openMask(2, 2), {
    columns: 2, rows: 2, startCells: [-1], endCells: [3],
  }), RangeError);
  assert.throws(() => planUrbanA13MaskRouteCandidates(openMask(2, 2), {
    columns: 2, rows: 2, startCells: [0], endCells: [4],
  }), RangeError);
  assert.deepEqual(planUrbanA13MaskRouteCandidates(openMask(2, 2), {
    columns: 2, rows: 2, startCells: [], endCells: [3],
  }), []);
});
