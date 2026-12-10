/** Query the shared collision grid for every blocker whose footprint can touch a debug radius. */
export function queryCollisionOverlayBounds(collisionIndex, {
  worldX, worldZ, x, z, localX, localZ, radius,
}) {
  // `legacyToWorld` returns `{ x, z }`; accept that result directly as the
  // overlay caller passes it alongside its local coordinates.
  worldX ??= x;
  worldZ ??= z;
  if (!collisionIndex || typeof collisionIndex.query !== 'function'
      || ![worldX, worldZ, localX, localZ, radius].every(Number.isFinite) || radius < 0) {
    throw new RangeError('Collision overlay query needs a collision index and finite coordinates/radius');
  }

  // Query the full visible radius. Each collider is inserted into every grid cell its
  // rotated AABB touches, so intersecting the radius square is a conservative broadphase.
  const candidates = collisionIndex.query({ width: radius * 2, depth: radius * 2 }, { x: worldX, z: worldZ });
  const bounds = candidates.filter(bound => {
    const width = bound.width ?? bound.w ?? 0;
    const depth = bound.depth ?? bound.d ?? 0;
    return Number.isFinite(bound.x) && Number.isFinite(bound.z)
      && Number.isFinite(width) && Number.isFinite(depth) && width >= 0 && depth >= 0
      && Math.hypot(bound.x - localX, bound.z - localZ) <= radius + Math.hypot(width / 2, depth / 2);
  });
  return { candidates, bounds };
}
