/** Return every bounded collision-grid cell touched by a rotated footprint's full AABB. */
export function collisionBoundsCellKeys(bound, center, envelope, cellSize = 64) {
  if (!bound || !center || !envelope
      || ![center.x, center.z, envelope.minX, envelope.maxX, envelope.minZ, envelope.maxZ,
        cellSize].every(Number.isFinite)
      || envelope.maxX <= envelope.minX || envelope.maxZ <= envelope.minZ || cellSize <= 0) {
    throw new RangeError('Collision indexing needs finite bounds, center and cell dimensions');
  }

  const width = bound.width ?? bound.w ?? 0;
  const depth = bound.depth ?? bound.d ?? 0;
  const rotation = Number.isFinite(bound.rotation) ? bound.rotation : 0;
  if (![width, depth, rotation, bound.w ?? 0, bound.d ?? 0].every(Number.isFinite)
      || width < 0 || depth < 0 || (bound.w ?? 0) < 0 || (bound.d ?? 0) < 0) {
    throw new RangeError('Collision indexing needs finite nonnegative footprint dimensions');
  }

  const cosine = Math.abs(Math.cos(rotation)), sine = Math.abs(Math.sin(rotation));
  const aabbWidth = Math.max(bound.w ?? 0, width * cosine + depth * sine);
  const aabbDepth = Math.max(bound.d ?? 0, width * sine + depth * cosine);
  const halfWidth = aabbWidth / 2, halfDepth = aabbDepth / 2;
  const minX = center.x - halfWidth, maxX = center.x + halfWidth;
  const minZ = center.z - halfDepth, maxZ = center.z + halfDepth;
  if (maxX < envelope.minX || minX > envelope.maxX
      || maxZ < envelope.minZ || minZ > envelope.maxZ) return null;

  const columns = Math.ceil((envelope.maxX - envelope.minX) / cellSize);
  const rows = Math.ceil((envelope.maxZ - envelope.minZ) / cellSize);
  const minColumn = Math.max(0, Math.floor((minX - envelope.minX) / cellSize));
  const maxColumn = Math.min(columns - 1, Math.floor((maxX - envelope.minX) / cellSize));
  const minRow = Math.max(0, Math.floor((minZ - envelope.minZ) / cellSize));
  const maxRow = Math.min(rows - 1, Math.floor((maxZ - envelope.minZ) / cellSize));
  const keys = [];
  for (let row = minRow; row <= maxRow; row++) {
    for (let column = minColumn; column <= maxColumn; column++) keys.push(`${column}:${row}`);
  }
  return keys;
}
