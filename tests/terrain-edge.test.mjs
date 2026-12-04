import test from 'node:test';
import assert from 'node:assert/strict';
import { blendLegacyEdgeElevation, LEGACY_EDGE_BLEND_METERS } from '../src/world/terrain-edge.mjs';

test('legacy city boundary meets the flat core continuously and reaches regional height smoothly', () => {
  const target = 30;
  assert.equal(blendLegacyEdgeElevation(810, 0, target), 0);
  assert.equal(blendLegacyEdgeElevation(810 + LEGACY_EDGE_BLEND_METERS, 0, target), target);
  assert.ok(blendLegacyEdgeElevation(910, 0, target) > 0);
  assert.ok(blendLegacyEdgeElevation(910, 0, target) < target * 0.1);

  let previous = 0, largestStep = 0;
  for (let offset = 25; offset <= LEGACY_EDGE_BLEND_METERS; offset += 25) {
    const height = blendLegacyEdgeElevation(810 + offset, 0, target);
    largestStep = Math.max(largestStep, height - previous);
    previous = height;
  }
  assert.ok(largestStep < 2, `25 m terrain samples rise by at most 2 m (observed ${largestStep.toFixed(2)})`);
});

test('edge blend preserves special legacy ridge height and rejects invalid parameters', () => {
  assert.equal(blendLegacyEdgeElevation(810, 840, 24, 7), 7);
  assert.equal(blendLegacyEdgeElevation(900, 0, Number.NaN), 0);
  assert.equal(blendLegacyEdgeElevation(900, 0, 24, 0, 0), 0);
});
