const DEFAULT_BOUNDARY_EPSILON = 1e-7;

/**
 * Return whether an X/Z point lies in or on a polygon.
 *
 * The edge bounds skip distance-to-segment work for the overwhelmingly common
 * interior and exterior samples while preserving the existing inclusive
 * boundary tolerance and ray-crossing rule.
 */
export function pointInPolygon([x, z], polygon, epsilon = DEFAULT_BOUNDARY_EPSILON) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    const ax = a[0], az = a[1], bx = b[0], bz = b[1];
    const dx = bx - ax, dz = bz - az;
    if (x >= Math.min(ax, bx) - epsilon && x <= Math.max(ax, bx) + epsilon
        && z >= Math.min(az, bz) - epsilon && z <= Math.max(az, bz) + epsilon) {
      const t = Math.abs(dx) + Math.abs(dz) > epsilon
        ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))) : 0;
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= epsilon) return true;
    }
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / dz + ax) inside = !inside;
  }
  return inside;
}
