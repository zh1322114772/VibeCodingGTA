import assert from 'node:assert/strict';
import { isRegionalBuildingProxyTargetCurrent } from '../src/world/regional-building-proxy-lod.mjs';

const state = overrides => ({
  desiredLod: 'simplified',
  visibleLod: 'simplified',
  targetLod: 'simplified',
  buildTargetLod: 'simplified',
  ...overrides,
});

assert.equal(isRegionalBuildingProxyTargetCurrent(state({})), true, 'current simplified target is valid');
assert.equal(isRegionalBuildingProxyTargetCurrent(state({
  desiredLod: 'coarse', visibleLod: 'coarse', targetLod: 'coarse', buildTargetLod: 'coarse',
})), true, 'current coarse target is valid');
assert.equal(isRegionalBuildingProxyTargetCurrent(state({
  desiredLod: 'skyline', visibleLod: 'skyline', targetLod: 'coarse', buildTargetLod: 'coarse',
})), true, 'skyline desired and visible LOD normalize to coarse');
assert.equal(isRegionalBuildingProxyTargetCurrent(state({
  desiredLod: 'coarse', visibleLod: 'simplified', targetLod: 'simplified', buildTargetLod: 'simplified',
})), false, 'old visible tier is stale when desired LOD changes');
assert.equal(isRegionalBuildingProxyTargetCurrent(state({
  desiredLod: 'full', visibleLod: 'simplified', targetLod: 'simplified', buildTargetLod: 'simplified',
})), false, 'full-detail chunks cannot publish a reduced-geometry proxy');
assert.equal(isRegionalBuildingProxyTargetCurrent(state({
  desiredLod: 'simplified', visibleLod: 'simplified', targetLod: 'simplified', buildTargetLod: 'coarse',
})), false, 'build target must match the staged tier');

console.log('regional building proxy LOD tests passed');
