import { REGIONS, isLegacyBay, isLegacyGroundWorldArea, legacyToWorld } from './manifest.mjs';

function legacyDistrictLabel(x, z) {
  if (x > 420 && z > 640) return 'SAN AMARO AIRFIELD';
  if (z > 780) return 'NORTHERN RANGE';
  if (z < -470 && Math.abs(x - 180) < 300) return 'STARFISH KEY';
  if (z < -55) return 'OCEAN DRIVE';
  if (z <= 120) return 'PALM AVENUE';
  if (x < -215 && z > 250) return 'PORT AZURE';
  if (x > 210 && z > 460) return 'PALM HEIGHTS';
  if (z < 360 && x < 0) return 'NEON MILE';
  if (z < 330) return 'DOWNTOWN';
  return 'MARINA DISTRICT';
}

export function getRegionLabelAtLegacyPosition(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '';
  const world = legacyToWorld(x, z);
  const insideLegacyDistrict = isLegacyGroundWorldArea(world.x, world.z) || isLegacyBay(x, z);
  if (insideLegacyDistrict) return legacyDistrictLabel(x, z);

  const nearest = REGIONS.reduce((best, region) => {
    const distance = Math.hypot(region.center[0] - world.x, region.center[1] - world.z);
    return distance < best.distance ? { name: region.name, distance } : best;
  }, { name: REGIONS[0].name, distance: Infinity });
  return nearest.name.toUpperCase();
}
