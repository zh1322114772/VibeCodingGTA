/**
 * Stable address and seed helpers for the planned 10 km world grid.
 * This module does not activate, render, or stream chunks yet.
 */
export const WORLD_GRID = Object.freeze({
  version: 1,
  seed: 0x4e434f41,
  minX: -5000,
  maxX: 5000,
  minZ: -5000,
  maxZ: 5000,
  chunkSize: 250,
  columns: 40,
  rows: 40,
});

/** Return null outside the world envelope; the maximum edge belongs to the last chunk. */
export function chunkAddress(x, z, seed = WORLD_GRID.seed) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || x < WORLD_GRID.minX || x > WORLD_GRID.maxX || z < WORLD_GRID.minZ || z > WORLD_GRID.maxZ) {
    return null;
  }

  const column = Math.min(WORLD_GRID.columns - 1, Math.floor((x - WORLD_GRID.minX) / WORLD_GRID.chunkSize));
  const row = Math.min(WORLD_GRID.rows - 1, Math.floor((z - WORLD_GRID.minZ) / WORLD_GRID.chunkSize));
  const normalizedSeed = seed >>> 0;
  return {
    column,
    row,
    id: `world-v${WORLD_GRID.version}-${normalizedSeed.toString(16).padStart(8, '0')}-${column.toString(36)}-${row.toString(36)}`,
    seed: chunkSeed(normalizedSeed, column, row),
  };
}

/** Derive a stable unsigned 32-bit seed from world seed and integer chunk coordinates. */
export function chunkSeed(worldSeed, column, row) {
  let hash = 0x811c9dc5;
  const input = `${worldSeed >>> 0}:${column | 0}:${row | 0}`;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
