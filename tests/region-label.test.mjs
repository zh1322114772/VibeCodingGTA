import assert from 'node:assert/strict';
import test from 'node:test';
import { worldToLegacy } from '../src/world/manifest.mjs';
import { getRegionLabelAtLegacyPosition } from '../src/world/region-label.mjs';

test('legacy core and bay keep their authored area labels', () => {
  assert.equal(getRegionLabelAtLegacyPosition(0, 0), 'PALM AVENUE');
  assert.equal(getRegionLabelAtLegacyPosition(180, -600), 'STARFISH KEY');
});

test('positions outside legacy ground and bay bounds use the nearest mapped world region', () => {
  assert.equal(getRegionLabelAtLegacyPosition(797.94, -1049), 'NEON MILE');
  const farm = worldToLegacy(-3000, -400);
  assert.equal(getRegionLabelAtLegacyPosition(farm.x, farm.z), 'GOLDEN VALLEY FARMLAND');
});

test('invalid coordinates have no region label', () => {
  assert.equal(getRegionLabelAtLegacyPosition(Number.NaN, 0), '');
  assert.equal(getRegionLabelAtLegacyPosition(0, Infinity), '');
});
