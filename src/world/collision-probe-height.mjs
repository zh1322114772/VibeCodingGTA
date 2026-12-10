function finite(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Resolve the vertical placement for a read-only car collision probe.
 *
 * The live car keeps its current Y when queried at its exact X/Z. Other
 * positions use the same bridge-aware surface sampler as vehicle support, so
 * obstacles beneath an elevated deck do not become false car blockers. If no
 * valid vehicle surface is available, the terrain sampler supplies the
 * ground-side fallback.
 */
export function resolveCollisionProbeActorY({
  x,
  z,
  carPosition = null,
  carYaw = 0,
  bridgeEdgeId = null,
  vehicleSurfaceHeightAt = null,
  terrainHeightAt,
} = {}) {
  if (!finite(x) || !finite(z)) {
    throw new TypeError('Collision probe height needs finite x and z coordinates');
  }
  if (!finite(carYaw)) throw new TypeError('Collision probe height needs a finite car yaw');
  if (carPosition !== null && (!carPosition || typeof carPosition !== 'object'
      || !finite(carPosition.x) || !finite(carPosition.z))) {
    throw new TypeError('carPosition needs finite x and z coordinates');
  }
  if (terrainHeightAt !== undefined && typeof terrainHeightAt !== 'function') {
    throw new TypeError('terrainHeightAt must be a function when provided');
  }
  if (vehicleSurfaceHeightAt !== null && typeof vehicleSurfaceHeightAt !== 'function') {
    throw new TypeError('vehicleSurfaceHeightAt must be a function when provided');
  }

  if (carPosition && x === carPosition.x && z === carPosition.z && finite(carPosition.y)) {
    return carPosition.y;
  }

  const surfaceY = typeof vehicleSurfaceHeightAt === 'function'
    ? vehicleSurfaceHeightAt(x, z, carYaw, bridgeEdgeId)
    : null;
  if (finite(surfaceY)) return surfaceY;

  if (typeof terrainHeightAt !== 'function') {
    throw new TypeError('A terrain height sampler is required when the vehicle surface is unavailable');
  }
  const terrainY = terrainHeightAt(x, z);
  if (!finite(terrainY)) throw new RangeError('Terrain height sampler returned an invalid height');
  return terrainY;
}
