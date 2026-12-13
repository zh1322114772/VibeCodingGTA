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

const geometryLatch = (options) => selectBridgeSurfaceLatch({
  sampledBridgeId: null,
  previousBridgeId: 'lower-east-west',
  distanceToPreviousBridgeM: 2,
  retentionDistanceM: 8,
  ...options,
});
assert.equal(geometryLatch({
  sampledBridgeId: 'upper-north-south',
  sampledBridgeHeightM: 8,
  previousBridgeHeightM: 1,
  sampledBridgeAlignment: 0.99,
  previousBridgeAlignment: 0.98,
}), 'lower-east-west',
'a diagonal crossing does not switch decks when both roads match heading but elevations differ');
assert.equal(geometryLatch({
  sampledBridgeId: 'ramp-continuation',
  sampledBridgeHeightM: 4.1,
  previousBridgeHeightM: 3.3,
  sampledBridgeAlignment: 0.8,
  previousBridgeAlignment: 0.82,
}), 'ramp-continuation',
'continuous ramp joins may transfer the latch while the previous corridor overlaps');
assert.equal(geometryLatch({
  sampledBridgeId: 'turned-road',
  sampledBridgeHeightM: 8,
  previousBridgeHeightM: 1,
  sampledBridgeAlignment: 0.95,
  previousBridgeAlignment: 0.1,
}), 'turned-road',
'heading away from the current deck permits a grade-separated road to acquire');
assert.equal(geometryLatch({
  sampledBridgeId: null,
  distanceToPreviousBridgeM: 8.01,
  sampledBridgeHeightM: 2,
  previousBridgeHeightM: 2,
}), null,
'the old deck releases after the endpoint retention corridor');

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
for (const metadata of [
  { sampledBridgeHeightM: NaN },
  { previousBridgeAlignment: Infinity },
  { bridgeSwitchHeightToleranceM: -1 },
  { minimumTravelAlignment: 1.1 },
]) {
  assert.throws(() => selectBridgeSurfaceLatch({
    sampledBridgeId: null, previousBridgeId: 'bridge-a',
    distanceToPreviousBridgeM: 0, retentionDistanceM: 8, ...metadata,
  }), RangeError, 'invalid geometry metadata is rejected');
}

console.log('bridge surface latch tests passed');
