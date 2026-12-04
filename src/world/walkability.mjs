const LEGACY_BAY_WATER = Object.freeze({ minX: -660, maxX: 660, minZ: -985, maxZ: -135 });

/**
 * Resolve a local actor position against the legacy scene and shared world map.
 * The legacy bay water mask remains authoritative except where a shared road
 * crosses it; those road surfaces are traversable even though the surrounding
 * bay samples are water.
 */
export function isWalkableWorldPoint({ x, z, worldX, worldZ, legacyLand = false, isWorldLand, isWorldRoad }) {
  if (![x, z, worldX, worldZ].every(Number.isFinite)
      || typeof isWorldLand !== 'function' || typeof isWorldRoad !== 'function') return false;
  if (legacyLand) return true;

  const onRoad = isWorldRoad(worldX, worldZ);
  const insideLegacyBay = x >= LEGACY_BAY_WATER.minX && x <= LEGACY_BAY_WATER.maxX
    && z >= LEGACY_BAY_WATER.minZ && z <= LEGACY_BAY_WATER.maxZ;
  if (insideLegacyBay) return onRoad;
  return isWorldLand(worldX, worldZ) || onRoad;
}
