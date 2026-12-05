// Build once for the world: a dash is omitted if another road of the same
// grade comes close enough that the marking would run through its junction.
export function createJunctionClearance(roads, clearance = 14) {
  if (typeof clearance !== 'function' && (!Number.isFinite(clearance) || clearance < 0)) {
    throw new RangeError('Junction clearance must be a non-negative number or a function');
  }
  const segments = [];
  for (const road of roads) {
    const segmentClearance = typeof clearance === 'function' ? clearance(road) : clearance;
    if (!Number.isFinite(segmentClearance) || segmentClearance < 0) {
      throw new RangeError(`Invalid junction clearance for ${road.id}`);
    }
    for (let i = 1; i < road.points.length; i += 1) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az, length2 = dx * dx + dz * dz;
      if (!length2) continue;
      segments.push({ id: road.id, bridge: Boolean(road.bridge), ax, az, dx, dz, length2, clearance: segmentClearance,
        minX: Math.min(ax, bx) - segmentClearance, maxX: Math.max(ax, bx) + segmentClearance,
        minZ: Math.min(az, bz) - segmentClearance, maxZ: Math.max(az, bz) + segmentClearance });
    }
  }
  const CELL_SIZE = 250;
  const MAX_CELLS_PER_SEGMENT = 256;
  const MAX_INDEX_ENTRIES = 200_000;
  const byCell = new Map();
  const overflow = [];
  let indexEntries = 0;
  let indexFull = false;

  for (const segment of segments) {
    const minCellX = Math.floor(segment.minX / CELL_SIZE), maxCellX = Math.floor(segment.maxX / CELL_SIZE);
    const minCellZ = Math.floor(segment.minZ / CELL_SIZE), maxCellZ = Math.floor(segment.maxZ / CELL_SIZE);
    const spanX = maxCellX - minCellX + 1, spanZ = maxCellZ - minCellZ + 1;
    const cellCount = spanX * spanZ;
    if (indexFull || ![minCellX, maxCellX, minCellZ, maxCellZ].every(Number.isSafeInteger)
      || !Number.isSafeInteger(cellCount) || cellCount < 1 || cellCount > MAX_CELLS_PER_SEGMENT
      || indexEntries + cellCount > MAX_INDEX_ENTRIES) {
      overflow.push(segment);
      if (indexEntries + cellCount > MAX_INDEX_ENTRIES) indexFull = true;
      continue;
    }

    for (let cellZ = minCellZ; cellZ <= maxCellZ; cellZ += 1) {
      for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
        const key = `${cellX},${cellZ}`;
        const bucket = byCell.get(key) ?? [];
        bucket.push(segment);
        byCell.set(key, bucket);
      }
    }
    indexEntries += cellCount;
  }

  const blocks = (segment, road, x, z) => {
    if (segment.id === road.id || segment.bridge !== Boolean(road.bridge)
      || x < segment.minX || x > segment.maxX || z < segment.minZ || z > segment.maxZ) return false;
    const t = Math.max(0, Math.min(1, ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / segment.length2));
    return Math.hypot(x - segment.ax - t * segment.dx, z - segment.az - t * segment.dz) < segment.clearance;
  };

  return (road, x, z) => {
    const cellX = Math.floor(x / CELL_SIZE), cellZ = Math.floor(z / CELL_SIZE);
    const candidates = Number.isSafeInteger(cellX) && Number.isSafeInteger(cellZ)
      ? byCell.get(`${cellX},${cellZ}`) ?? []
      : [];
    return candidates.some(segment => blocks(segment, road, x, z))
      || overflow.some(segment => blocks(segment, road, x, z));
  };
}
