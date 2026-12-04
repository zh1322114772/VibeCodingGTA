/** Return whether any segment in a local-coordinate polyline meets a rectangle. */
export function polylineIntersectsBounds(points, bounds, margin = 0) {
  if (!Array.isArray(points) || points.length === 0 || !bounds
      || ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ, margin].every(Number.isFinite)
      || bounds.minX > bounds.maxX || bounds.minZ > bounds.maxZ || margin < 0) return false;

  const minX = bounds.minX - margin;
  const maxX = bounds.maxX + margin;
  const minZ = bounds.minZ - margin;
  const maxZ = bounds.maxZ + margin;
  const inside = point => Number.isFinite(point?.x) && Number.isFinite(point?.z)
    && point.x >= minX && point.x <= maxX && point.z >= minZ && point.z <= maxZ;

  if (points.length === 1) return inside(points[0]);

  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1], end = points[index];
    if (![start?.x, start?.z, end?.x, end?.z].every(Number.isFinite)) continue;

    // Liang-Barsky line clipping against the expanded rectangle.
    const dx = end.x - start.x, dz = end.z - start.z;
    const p = [-dx, dx, -dz, dz];
    const q = [start.x - minX, maxX - start.x, start.z - minZ, maxZ - start.z];
    let tMin = 0, tMax = 1;
    let intersects = true;
    for (let edge = 0; edge < 4; edge += 1) {
      if (p[edge] === 0) {
        if (q[edge] < 0) { intersects = false; break; }
        continue;
      }
      const t = q[edge] / p[edge];
      if (p[edge] < 0) tMin = Math.max(tMin, t);
      else tMax = Math.min(tMax, t);
      if (tMin > tMax) { intersects = false; break; }
    }
    if (intersects) return true;
  }
  return false;
}
