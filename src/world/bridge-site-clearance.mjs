import { roadHalfWidth } from './road-surface.mjs';

/**
 * Keep collidable roadside objects outside the swept vehicle envelope of an
 * elevated road. The object radius also keeps large crowns clear of the deck.
 */
export function createBridgeSiteClearance(roads, {
  vehicleHalfLength = 2.05,
  vehiclePadding = 0.25,
} = {}) {
  if (!Array.isArray(roads)
      || !Number.isFinite(vehicleHalfLength) || vehicleHalfLength < 0
      || !Number.isFinite(vehiclePadding) || vehiclePadding < 0) {
    throw new RangeError('Bridge site clearance needs roads and non-negative vehicle dimensions');
  }

  const segments = [];
  for (const edge of roads) {
    if (!edge?.bridge || !Array.isArray(edge.points) || edge.points.length < 2) continue;
    const halfWidth = roadHalfWidth(edge);
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1];
      const [bx, bz] = edge.points[index];
      const dx = bx - ax, dz = bz - az;
      const lengthSquared = dx * dx + dz * dz;
      if (!lengthSquared || ![ax, az, bx, bz, halfWidth, lengthSquared].every(Number.isFinite)) continue;
      segments.push({
        ax, az, dx, dz, lengthSquared, halfWidth,
        minX: Math.min(ax, bx), maxX: Math.max(ax, bx),
        minZ: Math.min(az, bz), maxZ: Math.max(az, bz),
      });
    }
  }

  return (x, z, objectRadius = 0) => {
    if (![x, z, objectRadius].every(Number.isFinite) || objectRadius < 0) {
      throw new RangeError('Bridge site coordinates and radius must be finite and non-negative');
    }

    for (const segment of segments) {
      const clearance = segment.halfWidth + vehicleHalfLength + vehiclePadding + objectRadius;
      if (x < segment.minX - clearance || x > segment.maxX + clearance
          || z < segment.minZ - clearance || z > segment.maxZ + clearance) continue;
      const t = Math.max(0, Math.min(1,
        ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / segment.lengthSquared));
      const offsetX = x - segment.ax - segment.dx * t;
      const offsetZ = z - segment.az - segment.dz * t;
      if (offsetX * offsetX + offsetZ * offsetZ <= clearance * clearance) return false;
    }
    return true;
  };
}
