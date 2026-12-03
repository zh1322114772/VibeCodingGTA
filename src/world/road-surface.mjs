/** Half-width of the visible paved ribbon, in world metres. */
export const ROAD_SURFACE_LIFT = 0.035;
export const ROAD_MARKING_LIFT = 0.055;
export const BRIDGE_DECK_OFFSET = 4.2;
export const BRIDGE_MARKING_LIFT = 0.02;

export function roadSurfaceOffsets(halfWidth, maxSpacing = 3) {
  if (!Number.isFinite(halfWidth) || halfWidth <= 0 || !Number.isFinite(maxSpacing) || maxSpacing <= 0)
    throw new RangeError('Road surface tessellation needs positive finite dimensions');
  const segments = Math.max(2, Math.ceil(halfWidth * 2 / maxSpacing));
  return Array.from({ length: segments + 1 }, (_, index) => halfWidth * (1 - 2 * index / segments));
}

export function roadHalfWidth(edge) {
  if (edge.bridge) return 4.8;
  if (edge.roadClass === 'boulevard') return 7.8;
  if (edge.roadClass === 'collector') return 5.5;
  if (edge.kind === 'local') return 3.8;
  if (edge.id?.startsWith('ring-')) return 4.6;
  if (edge.id?.includes('farm-road') || edge.id?.includes('scenic')) return 3.8;
  if (edge.id?.includes('truck-route')) return 5.2;
  return 4.2;
}

export function isRoadCorridorClear(roads, x, z, margin = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(margin) || margin < 0)
    throw new RangeError('Road clearance needs finite coordinates and a non-negative margin');
  for (const edge of roads) {
    const halfWidth = roadHalfWidth(edge) + margin;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      const dx = bx - ax, dz = bz - az, lengthSquared = dx * dx + dz * dz;
      if (!lengthSquared || x < Math.min(ax, bx) - halfWidth || x > Math.max(ax, bx) + halfWidth
          || z < Math.min(az, bz) - halfWidth || z > Math.max(az, bz) + halfWidth) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= halfWidth) return false;
    }
  }
  return true;
}
