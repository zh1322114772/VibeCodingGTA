import test from 'node:test';
import assert from 'node:assert/strict';
import { groupFacadeDetailsByCell } from '../src/world/facade-detail-cell-groups.mjs';

test('groups facade details in bounded resumable batches', () => {
  const details = Array.from({ length: 37 }, (_, index) => ({ index, cell: String(index % 3) }));
  const iterator = groupFacadeDetailsByCell(details, item => item.cell, { batchSize: 8 });
  const progress = [];
  let result = iterator.next();
  while (!result.done) {
    progress.push(result.value);
    result = iterator.next();
  }

  assert.deepEqual(progress.map(({ completed }) => completed), [8, 16, 24, 32, 37]);
  assert.deepEqual([...result.value].map(([key, items]) => [key, items.map(item => item.index)]), [
    ['0', [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36]],
    ['1', [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34]],
    ['2', [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35]],
  ]);
});

test('validates resumable facade grouping inputs', () => {
  assert.throws(() => groupFacadeDetailsByCell([], null).next(), /cell key function/);
  assert.throws(() => groupFacadeDetailsByCell([], () => 'cell', { batchSize: 0 }).next(), /Batch size/);
});
