import assert from 'node:assert/strict';
import { shouldDeferTreeLodPromotion } from '../src/world/tree-lod-warmup.mjs';

const defaults = {
  desiredLod: 'full',
  warmupLod: 'simplified',
  builtLod: null,
  buildTargetLod: 'simplified',
};

assert.equal(shouldDeferTreeLodPromotion(defaults), true, 'full promotion waits while simplified warmup is still targeted');
assert.equal(shouldDeferTreeLodPromotion({ ...defaults, builtLod: 'simplified' }), false, 'built warmup allows promotion');
assert.equal(shouldDeferTreeLodPromotion({ ...defaults, buildTargetLod: 'full' }), false, 'replacement target allows promotion');
assert.equal(shouldDeferTreeLodPromotion({ ...defaults, desiredLod: 'coarse' }), false, 'non-full desired LOD does not defer');
assert.equal(shouldDeferTreeLodPromotion({ ...defaults, warmupLod: 'coarse' }), false, 'only simplified warmup defers');
assert.equal(shouldDeferTreeLodPromotion({ ...defaults, buildTargetLod: null }), false, 'no active warmup target does not defer');

console.log('tree LOD warmup tests passed');
