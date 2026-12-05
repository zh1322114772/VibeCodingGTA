import assert from 'node:assert/strict';
import { mountainTerrainColor } from '../src/world/terrain-appearance.mjs';

const meadow = mountainTerrainColor(120, -3500, 220, 0.05);
assert.deepEqual(mountainTerrainColor(120, -3500, 220, 0.05), meadow, 'color should be deterministic at a world position');
assert.notDeepEqual(mountainTerrainColor(121, -3500, 220, 0.05), meadow, 'nearby world positions should vary naturally');
assert.notDeepEqual(mountainTerrainColor(120, -3500, 600, 0.42), meadow, 'higher, steeper ground should expose more rock');
assert.deepEqual(mountainTerrainColor(120, -3500, 0, 0.5), [102 / 255, 130 / 255, 103 / 255], 'foothills should retain the established lowland palette');
assert.ok(meadow.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1));

console.log('terrain appearance tests passed');
