import { REGIONS, legacyToWorld } from './manifest.mjs';

export function getRegionLabelAtLegacyPosition(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '';
  const world = legacyToWorld(x, z);
  const nearest = REGIONS.reduce((best, region) => {
    const distance = Math.hypot(region.center[0] - world.x, region.center[1] - world.z);
    return distance < best.distance ? { name: region.name, distance } : best;
  }, { name: REGIONS[0].name, distance: Infinity });
  return nearest.name.toUpperCase();
}
