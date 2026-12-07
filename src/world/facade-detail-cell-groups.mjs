/** Group facade detail records in resumable batches for chunk activation. */
export function* groupFacadeDetailsByCell(items, cellKeyForItem, { batchSize = 16 } = {}) {
  if (!items || typeof items[Symbol.iterator] !== 'function') {
    throw new TypeError('Facade details must be iterable');
  }
  if (typeof cellKeyForItem !== 'function') throw new TypeError('A facade cell key function is required');
  if (!Number.isSafeInteger(batchSize) || batchSize <= 0) throw new RangeError('Batch size must be a positive safe integer');

  const cells = new Map();
  let completed = 0;
  for (const item of items) {
    const key = cellKeyForItem(item);
    const bucket = cells.get(key) ?? [];
    bucket.push(item);
    cells.set(key, bucket);
    completed += 1;
    if (completed % batchSize === 0) {
      yield { phase: 'facade-cell-grouping', completed, total: items.length };
    }
  }
  if (completed % batchSize !== 0 && completed > 0) {
    yield { phase: 'facade-cell-grouping', completed, total: items.length };
  }
  return cells;
}
