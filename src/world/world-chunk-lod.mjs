/**
 * Distance based chunk detail policy. Distances are measured in metres from
 * the player to the nearest point of a chunk's expanded horizontal bounds.
 */
export const CHUNK_LOD_LEVELS = Object.freeze([
  'full',
  'simplified',
  'coarse',
  'skyline',
]);

export const CHUNK_LOD_THRESHOLDS_METRES = Object.freeze({
  full: 300,
  simplified: 800,
  coarse: 2_000,
});

export const CHUNK_LOD_HYSTERESIS_METRES = 50;

const levelIndex = new Map(CHUNK_LOD_LEVELS.map((level, index) => [level, index]));
const boundaries = [300, 800, 2_000];

/** Distance from a point to a chunk square, expanded for geometry overhang. */
export function distanceToExpandedChunkBounds(x, z, centerX, centerZ, halfExtent, padding = 0) {
  if (![x, z, centerX, centerZ, halfExtent, padding].every(Number.isFinite)
      || halfExtent < 0 || padding < 0) {
    throw new RangeError('Chunk bounds and point coordinates must be finite with non-negative extents');
  }

  const extent = halfExtent + padding;
  const dx = Math.max(0, Math.abs(x - centerX) - extent);
  const dz = Math.max(0, Math.abs(z - centerZ) - extent);
  return Math.hypot(dx, dz);
}

function validateDistance(distanceMetres) {
  if (typeof distanceMetres !== 'number' || !Number.isFinite(distanceMetres) || distanceMetres < 0) {
    throw new RangeError('distanceMetres must be a finite, non-negative number');
  }
}

function validateCurrentLevel(currentLevel) {
  if (currentLevel !== null && currentLevel !== undefined && !levelIndex.has(currentLevel)) {
    throw new RangeError(`currentLevel must be one of: ${CHUNK_LOD_LEVELS.join(', ')}`);
  }
}

/** Classify a distance without prior state; exact boundaries belong inward. */
export function classifyChunkLod(distanceMetres) {
  validateDistance(distanceMetres);
  if (distanceMetres <= boundaries[0]) return 'full';
  if (distanceMetres <= boundaries[1]) return 'simplified';
  if (distanceMetres <= boundaries[2]) return 'coarse';
  return 'skyline';
}

/**
 * Classify a distance while retaining the previous level inside a 50 m band.
 * Moving outward crosses a boundary at boundary + 50 m; moving inward crosses
 * at boundary - 50 m. Repeated application handles jumps across several bands.
 * Pass null/omit currentLevel for a stateless initial classification.
 */
export function classifyChunkLodWithHysteresis(distanceMetres, currentLevel = null) {
  validateDistance(distanceMetres);
  validateCurrentLevel(currentLevel);
  if (currentLevel == null) return classifyChunkLod(distanceMetres);

  let index = levelIndex.get(currentLevel);
  while (index < CHUNK_LOD_LEVELS.length - 1) {
    if (distanceMetres <= boundaries[index] + CHUNK_LOD_HYSTERESIS_METRES) break;
    index += 1;
  }
  while (index > 0) {
    if (distanceMetres > boundaries[index - 1] - CHUNK_LOD_HYSTERESIS_METRES) break;
    index -= 1;
  }
  return CHUNK_LOD_LEVELS[index];
}
