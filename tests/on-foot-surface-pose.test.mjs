import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveOnFootSurfacePose } from '../src/gameplay/on-foot-surface-pose.mjs';

test('uses an at-grade bridge deck and returns its edge id', () => {
  assert.deepEqual(resolveOnFootSurfacePose({ terrainY: 4, bridgeDeck: { y: 4, edgeId: 'bridge-a' } }),
    { y: 4, bridgeEdgeId: 'bridge-a' });
});

test('uses a raised bridge deck and returns its edge id', () => {
  assert.deepEqual(resolveOnFootSurfacePose({ terrainY: 2, bridgeDeck: { y: 2.5, edgeId: 'bridge-b' } }),
    { y: 2.5, bridgeEdgeId: 'bridge-b' });
});

test('acquires a deck at the step-up limit but rejects one above it', () => {
  assert.deepEqual(resolveOnFootSurfacePose({ terrainY: 2, bridgeDeck: { y: 2.75, edgeId: 'bridge-step' } }),
    { y: 2.75, bridgeEdgeId: 'bridge-step' });
  assert.deepEqual(resolveOnFootSurfacePose({ terrainY: 2, bridgeDeck: { y: 2.751, edgeId: 'overpass' } }),
    { y: 2, bridgeEdgeId: null });
});

test('a latched bridge remains selected above the acquisition limit', () => {
  assert.deepEqual(resolveOnFootSurfacePose({
    terrainY: 2,
    bridgeDeck: { y: 8.5, edgeId: 'bridge-latched' },
    currentBridgeEdgeId: 'bridge-latched',
  }), { y: 8.5, bridgeEdgeId: 'bridge-latched' });
});

test('falls back to terrain when there is no usable deck', () => {
  for (const bridgeDeck of [null, undefined, {}, { y: NaN, edgeId: 'invalid' }, { y: Infinity }]) {
    assert.deepEqual(resolveOnFootSurfacePose({ terrainY: 3, bridgeDeck }),
      { y: 3, bridgeEdgeId: null });
  }
});

test('does not select a deck below terrain', () => {
  assert.deepEqual(resolveOnFootSurfacePose({ terrainY: 5, bridgeDeck: { y: 4, edgeId: 'lower' } }),
    { y: 5, bridgeEdgeId: null });
});

test('rejects invalid terrain elevations', () => {
  for (const terrainY of [undefined, NaN, Infinity, -Infinity, '2']) {
    assert.throws(() => resolveOnFootSurfacePose({ terrainY }), RangeError);
  }
});

test('rejects invalid step-up limits', () => {
  for (const maxStepUpM of [NaN, Infinity, -0.1]) {
    assert.throws(() => resolveOnFootSurfacePose({ terrainY: 1, maxStepUpM }), RangeError);
  }
});
