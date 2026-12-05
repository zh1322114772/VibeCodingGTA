const DEFAULT_CHUNK_SIZE = 250;

function parseChunkKey(key) {
  if (typeof key !== 'string') return null;
  const match = /^(\d+):(\d+)$/.exec(key);
  if (!match) return null;
  return { column: Number(match[1]), row: Number(match[2]) };
}

function compareChunks(a, b) {
  return a.distanceSquared - b.distanceSquared || a.row - b.row || a.column - b.column;
}

/**
 * Plans chunk activation around a center chunk. Distances are measured from the
 * center of the center chunk, and a chunk is in range when its AABB touches the
 * circle. Grid dimensions are counts of columns and rows.
 */
export function planWorldChunkActivation({
  centerColumn,
  centerRow,
  gridColumns,
  gridRows,
  chunkSize = DEFAULT_CHUNK_SIZE,
  activeRadius,
  retentionRadius = activeRadius,
  loadedKeys = [],
}) {
  const dimensions = [centerColumn, centerRow, gridColumns, gridRows, chunkSize, activeRadius, retentionRadius];
  if (!dimensions.every(Number.isFinite) || gridColumns <= 0 || gridRows <= 0 || chunkSize <= 0 || activeRadius < 0 || retentionRadius < activeRadius) {
    throw new RangeError('Invalid world chunk activation dimensions or radii');
  }

  const centerX = (centerColumn + 0.5) * chunkSize;
  const centerY = (centerRow + 0.5) * chunkSize;
  const loaded = new Set(loadedKeys);
  const desired = [];
  const retained = [];
  const maxRadius = retentionRadius;
  const minColumn = Math.max(0, Math.floor((centerX - maxRadius) / chunkSize));
  const maxColumn = Math.min(gridColumns - 1, Math.floor((centerX + maxRadius) / chunkSize));
  const minRow = Math.max(0, Math.floor((centerY - maxRadius) / chunkSize));
  const maxRow = Math.min(gridRows - 1, Math.floor((centerY + maxRadius) / chunkSize));

  for (let row = minRow; row <= maxRow; row += 1) {
    for (let column = minColumn; column <= maxColumn; column += 1) {
      const left = column * chunkSize;
      const right = left + chunkSize;
      const top = row * chunkSize;
      const bottom = top + chunkSize;
      const nearestX = Math.max(left, Math.min(centerX, right));
      const nearestY = Math.max(top, Math.min(centerY, bottom));
      const distanceSquared = (nearestX - centerX) ** 2 + (nearestY - centerY) ** 2;
      const key = `${column}:${row}`;
      if (distanceSquared <= retentionRadius ** 2) retained.push({ key, column, row, distanceSquared });
      if (distanceSquared <= activeRadius ** 2 && !loaded.has(key)) desired.push({ key, column, row, distanceSquared });
    }
  }

  desired.sort(compareChunks);
  retained.sort(compareChunks);
  const retainSet = new Set(retained.map(chunk => chunk.key));
  const unloadKeys = [...new Set(loadedKeys)].filter(key => !retainSet.has(key)).sort((a, b) => {
    const ca = parseChunkKey(a);
    const cb = parseChunkKey(b);
    if (!ca || !cb) return String(a).localeCompare(String(b));
    return ca.row - cb.row || ca.column - cb.column;
  });

  return {
    activateKeys: desired.map(chunk => chunk.key),
    retainKeys: retained.map(chunk => chunk.key),
    unloadKeys,
  };
}
