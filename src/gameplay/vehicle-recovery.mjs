const isSeparatedFromBounds = (x, z, bounds, halfWidth, halfDepth) =>
  bounds.every((bound) => Math.abs(x - bound.x) >= bound.w / 2 + halfWidth
    || Math.abs(z - bound.z) >= bound.d / 2 + halfDepth);

/** Find a nearby drivable, unobstructed position for recovering a vehicle. */
export function findSafeVehiclePosition(originX, originZ, {
  isWalkable,
  isOnRoad,
  buildings = [],
  trees = [],
  traffic = [],
  minDistanceMeters = 0,
  searchRadius = 120,
  step = 2,
} = {}) {
  if (![originX, originZ, minDistanceMeters, searchRadius, step].every(Number.isFinite)
    || minDistanceMeters < 0 || searchRadius < minDistanceMeters || step <= 0
    || typeof isWalkable !== 'function' || typeof isOnRoad !== 'function') return null;

  const clear = (x, z) => isWalkable(x, z)
    && isOnRoad(x, z)
    && Math.hypot(x - originX, z - originZ) >= minDistanceMeters
    && isSeparatedFromBounds(x, z, buildings, 2.4, 4)
    && isSeparatedFromBounds(x, z, trees, 2.4, 4)
    && traffic.every((vehicle) => Math.hypot(x - vehicle.x, z - vehicle.z) >= 5);

  if (minDistanceMeters === 0 && clear(originX, originZ)) return { x: originX, z: originZ };
  for (let radius = step; radius <= searchRadius; radius += step) {
    const samples = Math.max(8, Math.ceil(radius * Math.PI / step));
    for (let sample = 0; sample < samples; sample += 1) {
      const angle = sample / samples * Math.PI * 2;
      const x = originX + Math.cos(angle) * radius;
      const z = originZ + Math.sin(angle) * radius;
      if (clear(x, z)) return { x, z };
    }
  }
  return null;
}
