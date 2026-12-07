import assert from 'node:assert/strict';
import { farmlandTerrainColor, forestFloorTerrainColor, mountainTerrainColor } from '../src/world/terrain-appearance.mjs';
import { forestStandAt } from '../src/world/forest-biomes.mjs';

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

const pinewoodBase = mountainTerrainColor(2350, -3200, 168, 0.05, '#58765b');
const pinewoodFloor = forestFloorTerrainColor(2350, -3200, 168, 0.05, pinewoodBase);
assert.equal(forestStandAt(2350, -3200)?.id, 'pinewood-core');
assert.ok(Math.max(...pinewoodFloor) < Math.max(...pinewoodBase), 'forest loam should darken the pale mountain grass beneath canopy');
assert.notDeepEqual(forestFloorTerrainColor(2351, -3200, 168, 0.05, pinewoodBase), pinewoodFloor, 'forest floor should vary at natural scales');
assert.equal(forestStandAt(2000, -2800), null, 'designed Pinewood clearing stays free of forest-floor material');
assert.deepEqual(forestFloorTerrainColor(2000, -2800, 168, 0.05, pinewoodBase), pinewoodBase, 'clearing keeps its open meadow color');
const northernConnectorBase = mountainTerrainColor(1200, -3200, 168, 0.05, '#58765b');
assert.equal(forestStandAt(1200, -3200)?.id, 'northern-east-slope', 'the mountain connector now carries a continuous forest stand');
assert.notDeepEqual(forestFloorTerrainColor(1200, -3200, 168, 0.05, northernConnectorBase), northernConnectorBase,
  'terrain inside the new connector stand should receive the forest-floor palette');

const northernBase = mountainTerrainColor(250, -3800, 799, 0.25, '#58765b');
const northernFloor = forestFloorTerrainColor(250, -3800, 799, 0.25, northernBase);
assert.equal(forestStandAt(250, -3800)?.id, 'northern-west');
assert.ok(northernFloor.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));

console.log('terrain appearance tests passed');
