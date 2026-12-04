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
  return (road, x, z) => segments.some(segment => {
    if (segment.id === road.id || segment.bridge !== Boolean(road.bridge)
      || x < segment.minX || x > segment.maxX || z < segment.minZ || z > segment.maxZ) return false;
    const t = Math.max(0, Math.min(1, ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / segment.length2));
    return Math.hypot(x - segment.ax - t * segment.dx, z - segment.az - t * segment.dz) < segment.clearance;
  });
}
