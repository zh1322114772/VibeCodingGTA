export const LEGACY_EDGE_BLEND_METERS = 640;

/** Ease the legacy flat city plane into regional terrain without a sharp grade. */
export function blendLegacyEdgeElevation(x, z, elevation, ridge = 0, blendMeters = LEGACY_EDGE_BLEND_METERS) {
  if (![x, z, elevation, ridge, blendMeters].every(Number.isFinite) || blendMeters <= 0) return 0;

  const outsideX = Math.max(-810 - x, 0, x - 810);
  const outsideZ = Math.max(-1000 - z, 0, z - 1030);
  const distance = Math.hypot(outsideX, outsideZ);
  const t = Math.max(0, Math.min(1, distance / blendMeters));
  const eased = t * t * (3 - 2 * t);
  return ridge + (elevation - ridge) * eased;
}
