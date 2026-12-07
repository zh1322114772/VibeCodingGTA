/**
 * Group entries into stable, row-major world-chunk buckets.
 *
 * Positions may be returned as `{ x, z }` objects or `[x, z]` pairs. The
 * maximum envelope edge belongs to the last chunk, matching `chunkAddress`.
 */
export function groupInstancesByChunk(entries, {
  getPosition,
  chunkSize,
  originX,
  originZ,
  columns,
  rows,
} = {}) {
  if (!Array.isArray(entries)) throw new TypeError('Instance entries must be an array');
  if (typeof getPosition !== 'function') throw new TypeError('A position accessor is required');
  if (!Number.isFinite(chunkSize) || chunkSize <= 0) throw new RangeError('Chunk size must be positive and finite');
  if (!Number.isFinite(originX) || !Number.isFinite(originZ)) {
    throw new RangeError('Chunk origins must be finite');
  }
  if (!Number.isSafeInteger(columns) || columns <= 0 || !Number.isSafeInteger(rows) || rows <= 0) {
    throw new RangeError('Chunk columns and rows must be positive safe integers');
  }

  const buckets = new Map();
  const maxX = originX + columns * chunkSize;
  const maxZ = originZ + rows * chunkSize;
  if (!Number.isFinite(maxX) || !Number.isFinite(maxZ)) {
    throw new RangeError('Chunk envelope must have finite maximum bounds');
  }

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const position = getPosition(entry, index);
    const x = Array.isArray(position) ? position[0] : position?.x;
    const z = Array.isArray(position) ? position[1] : position?.z;
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      throw new TypeError(`Instance position at index ${index} must have finite x and z coordinates`);
    }

    let key = 'outside';
    if (x >= originX && x <= maxX && z >= originZ && z <= maxZ) {
      const column = Math.min(columns - 1, Math.floor((x - originX) / chunkSize));
      const row = Math.min(rows - 1, Math.floor((z - originZ) / chunkSize));
      key = `${column}:${row}`;
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = [];
      buckets.set(key, bucket);
    }
    bucket.push(entry);
  }

  return buckets;
}

export function spatialBinIndex(value, { origin, size, count } = {}) {
  if (!Number.isFinite(origin) || !Number.isFinite(size) || size <= 0 || !Number.isSafeInteger(count) || count <= 0) {
    throw new RangeError('Spatial bin origin, size, and count must be valid and finite');
  }
  if (!Number.isFinite(value)) throw new TypeError('Spatial bin coordinate must be finite');
  const max = origin + size * count;
  if (!Number.isFinite(max)) throw new RangeError('Spatial bin maximum must be finite');
  if (value < origin || value > max) return -1;
  return Math.min(count - 1, Math.floor((value - origin) / size));
}

/** Assign a world position to a bounded subdivision inside its logical chunk. */
export function worldCellAddress(x, z, {
  chunkSize,
  originX,
  originZ,
  columns,
  rows,
  cellsPerChunk = 2,
} = {}) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new TypeError('World cell coordinates must be finite');
  if (!Number.isFinite(chunkSize) || chunkSize <= 0) throw new RangeError('Chunk size must be positive and finite');
  if (!Number.isFinite(originX) || !Number.isFinite(originZ)) throw new RangeError('Chunk origins must be finite');
  if (!Number.isSafeInteger(columns) || columns <= 0 || !Number.isSafeInteger(rows) || rows <= 0) {
    throw new RangeError('Chunk columns and rows must be positive safe integers');
  }
  if (!Number.isSafeInteger(cellsPerChunk) || cellsPerChunk <= 0) {
    throw new RangeError('Cells per chunk must be a positive safe integer');
  }

  const maxX = originX + columns * chunkSize;
  const maxZ = originZ + rows * chunkSize;
  if (!Number.isFinite(maxX) || !Number.isFinite(maxZ)) throw new RangeError('Chunk envelope must be finite');
  if (x < originX || x > maxX || z < originZ || z > maxZ) return null;

  const column = Math.min(columns - 1, Math.floor((x - originX) / chunkSize));
  const row = Math.min(rows - 1, Math.floor((z - originZ) / chunkSize));
  const cellSize = chunkSize / cellsPerChunk;
  const chunkMinX = originX + column * chunkSize;
  const chunkMinZ = originZ + row * chunkSize;
  const cellColumn = Math.min(cellsPerChunk - 1, Math.floor((x - chunkMinX) / cellSize));
  const cellRow = Math.min(cellsPerChunk - 1, Math.floor((z - chunkMinZ) / cellSize));
  return {
    column,
    row,
    cellColumn,
    cellRow,
    cellSize,
    key: `${column}:${row}:${cellColumn}:${cellRow}`,
  };
}
