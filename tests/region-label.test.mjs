import assert from 'node:assert/strict';
import test from 'node:test';
import { worldToLegacy } from '../src/world/manifest.mjs';
import { getRegionLabelAtLegacyPosition } from '../src/world/region-label.mjs';

test('Museum Steps keeps its authored Downtown label along the crossing and storefront',()=>{
  for(const [x,z] of [[71,750],[83,743],[87,750]])
    assert.equal(getRegionLabelAtLegacyPosition(x,z),'DOWNTOWN');
});

test('legacy coordinates use the shared mapped region rather than obsolete local cutoffs', () => {
  assert.equal(getRegionLabelAtLegacyPosition(0, 0), 'DOWNTOWN');
  assert.equal(getRegionLabelAtLegacyPosition(180, -600), 'DOWNTOWN');
});

test('the center of a mapped Downtown Market Avenue block is labeled Downtown', () => {
  const downtownBlock = worldToLegacy(736.2844576116789, 982.5674980964769);
  assert.equal(getRegionLabelAtLegacyPosition(downtownBlock.x, downtownBlock.z), 'DOWNTOWN');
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
