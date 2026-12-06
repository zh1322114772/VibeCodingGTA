import assert from 'node:assert/strict';
import { farmlandTerrainColor, mountainTerrainColor } from '../src/world/terrain-appearance.mjs';

const srgbToLinear = channel => {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
};

const meadow = mountainTerrainColor(120, -3500, 220, 0.05);
assert.deepEqual(mountainTerrainColor(120, -3500, 220, 0.05), meadow, 'color should be deterministic at a world position');
assert.notDeepEqual(mountainTerrainColor(121, -3500, 220, 0.05), meadow, 'nearby world positions should vary naturally');
assert.notDeepEqual(mountainTerrainColor(120, -3500, 600, 0.42), meadow, 'higher, steeper ground should expose more rock');
assert.deepEqual(mountainTerrainColor(120, -3500, 0, 0.5), [102, 130, 103].map(srgbToLinear), 'foothills should retain the established lowland palette in linear-light values');
assert.ok(meadow.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));
assert.ok(Math.max(...meadow) < 0.35, 'vegetated mountain colors must not be interpreted as overbright sRGB values');

const farm = farmlandTerrainColor(-3000, -400);
assert.deepEqual(farmlandTerrainColor(-3000, -400), farm, 'field colors should be deterministic at a world position');
assert.ok(farm.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));
assert.ok(Math.max(...farm) < 0.5, 'crop fields should retain subdued natural colors in linear-light values');

console.log('terrain appearance tests passed');
