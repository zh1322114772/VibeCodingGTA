import assert from 'node:assert/strict';
import { selectBridgeSurfaceLatch } from '../src/world/bridge-surface-latch.mjs';

const choose = (sampledBridgeId, previousBridgeId, distanceToPreviousBridgeM, retentionDistanceM = 8) =>
  selectBridgeSurfaceLatch({
    sampledBridgeId,
    previousBridgeId,
    distanceToPreviousBridgeM,
    retentionDistanceM,
  });

assert.equal(choose(null, 'bridge-a', 3), 'bridge-a',
  'a transient null sample retains the prior bridge inside its corridor');
assert.equal(choose('bridge-a', 'bridge-a', 40), 'bridge-a',
  'a fresh sample remains authoritative');
assert.equal(choose('bridge-b', 'bridge-a', 2), 'bridge-b',
  'a newly sampled crossing bridge replaces the previous bridge immediately');
assert.equal(choose(null, 'bridge-a', 8), 'bridge-a',
  'the retention corridor includes its configured boundary');
assert.equal(choose(null, 'bridge-a', 8.01), null,
  'the prior bridge is released after leaving the configured corridor');
assert.equal(choose(null, null, 0), null,
  'a null sample without a prior bridge stays unlatched');

for (const sampledBridgeId of [undefined, '', '   ', 2]) {
  assert.throws(() => selectBridgeSurfaceLatch({
    sampledBridgeId, previousBridgeId: null,
    distanceToPreviousBridgeM: 0, retentionDistanceM: 8,
  }), TypeError, 'invalid sampled bridge IDs are rejected');
}
for (const previousBridgeId of [undefined, '', '   ', 2]) {
  assert.throws(() => selectBridgeSurfaceLatch({
    sampledBridgeId: null, previousBridgeId,
    distanceToPreviousBridgeM: 0, retentionDistanceM: 8,
  }), TypeError, 'invalid prior bridge IDs are rejected');
}
for (const [distanceToPreviousBridgeM, retentionDistanceM] of [
  [NaN, 8], [Infinity, 8], [-1, 8], [1, NaN], [1, Infinity], [1, -1],
]) {
  assert.throws(() => selectBridgeSurfaceLatch({
    sampledBridgeId: null, previousBridgeId: 'bridge-a',
    distanceToPreviousBridgeM, retentionDistanceM,
  }), RangeError, 'nonfinite or negative distances are rejected');
}

console.log('bridge surface latch tests passed');
