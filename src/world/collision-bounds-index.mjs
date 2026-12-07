function collisionBoundsAabb(bound, center) {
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
  return {
    minX: center.x - halfWidth,
    maxX: center.x + halfWidth,
    minZ: center.z - halfDepth,
    maxZ: center.z + halfDepth,
  };
}

/** Return every bounded collision-grid cell touched by a rotated footprint's full AABB. */
export function collisionBoundsCellKeys(bound, center, envelope, cellSize = 64) {
  if (!bound || !center || !envelope
      || ![center.x, center.z, envelope.minX, envelope.maxX, envelope.minZ, envelope.maxZ,
        cellSize].every(Number.isFinite)
      || envelope.maxX <= envelope.minX || envelope.maxZ <= envelope.minZ || cellSize <= 0) {
    throw new RangeError('Collision indexing needs finite bounds, center and cell dimensions');
  }

  const { minX, maxX, minZ, maxZ } = collisionBoundsAabb(bound, center);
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

/**
 * Build a conservative static collision candidate index. Queries use the query
 * footprint's full AABB; callers must still run their existing exact checks.
 */
export function createCollisionBoundsIndex(envelope, cellSize = 64) {
  const cells = new Map(), overflow = [], bounds = [], seen = new Set();
  const validEnvelope = envelope && [envelope.minX, envelope.maxX, envelope.minZ, envelope.maxZ,
    cellSize].every(Number.isFinite) && envelope.maxX > envelope.minX
    && envelope.maxZ > envelope.minZ && cellSize > 0;
  if (!validEnvelope) throw new RangeError('Collision indexing needs finite bounds, center and cell dimensions');

  function add(bound, center) {
    if (!bound || !center || ![center.x, center.z].every(Number.isFinite)) {
      throw new RangeError('Collision indexing needs finite bounds, center and cell dimensions');
    }
    bounds.push(bound);
    const keys = collisionBoundsCellKeys(bound, center, envelope, cellSize);
    if (keys === null) {
      overflow.push(bound);
      return;
    }
    for (const key of keys) {
      const bucket = cells.get(key) || [];
      bucket.push(bound);
      cells.set(key, bucket);
    }
  }

  function query(queryBound, center) {
    const keys = collisionBoundsCellKeys(queryBound, center, envelope, cellSize);
    const candidates = [];
    seen.clear();
    const addOnce = bound => {
      if (!seen.has(bound)) {
        seen.add(bound);
        candidates.push(bound);
      }
    };
    // A query outside the grid cannot safely use the grid; return the exhaustive set.
    if (keys === null) return bounds.slice();
    for (const bound of overflow) addOnce(bound);
    for (const key of keys) {
      for (const bound of cells.get(key) || []) addOnce(bound);
    }
    return candidates;
  }

  function queryCellNeighborhood(center, radius = 1, output = []) {
    if (!center || ![center.x, center.z, radius].every(Number.isFinite)
        || !Number.isInteger(radius) || radius < 0) {
      throw new RangeError('Collision neighborhood queries need a finite center and nonnegative integer radius');
    }
    if (!Array.isArray(output)) throw new TypeError('Collision neighborhood output must be an array');
    output.length = 0;
    const columns = Math.ceil((envelope.maxX - envelope.minX) / cellSize);
    const rows = Math.ceil((envelope.maxZ - envelope.minZ) / cellSize);
    if (center.x < envelope.minX || center.x > envelope.maxX
        || center.z < envelope.minZ || center.z > envelope.maxZ) {
      for (const bound of bounds) output.push(bound);
      return output;
    }
    const centerColumn = Math.max(0, Math.min(columns - 1,
      Math.floor((center.x - envelope.minX) / cellSize)));
    const centerRow = Math.max(0, Math.min(rows - 1,
      Math.floor((center.z - envelope.minZ) / cellSize)));
    const candidates = output;
    seen.clear();
    const addOnce = bound => {
      if (!seen.has(bound)) {
        seen.add(bound);
        candidates.push(bound);
      }
    };
    for (const bound of overflow) addOnce(bound);
    for (let row = Math.max(0, centerRow - radius); row <= Math.min(rows - 1, centerRow + radius); row++) {
      for (let column = Math.max(0, centerColumn - radius); column <= Math.min(columns - 1, centerColumn + radius); column++) {
        for (const bound of cells.get(`${column}:${row}`) || []) addOnce(bound);
      }
    }
    return candidates;
  }

  return { add, query, queryCellNeighborhood };
}
