import test from 'node:test';
import assert from 'node:assert/strict';
import { ROAD_EDGES, legacyToWorld } from '../src/world/manifest.mjs';
import { createBridgeSiteClearance } from '../src/world/bridge-site-clearance.mjs';

test('bridge clearance includes paved width, vehicle sweep, and object radius', () => {
  const bridge = { id: 'test-overpass', bridge: true, pavedWidthM: 10, points: [[0, 0], [100, 0]] };
  const clear = createBridgeSiteClearance([bridge], { vehicleHalfLength: 2, vehiclePadding: 0.25 });

  assert.equal(clear(50, 0, 0.2), false);
  assert.equal(clear(50, 7.4, 0.2), false);
  assert.equal(clear(50, 7.6, 0.2), true);
  assert.equal(clear(50, 10, 2), true);
});

test('non-bridge roads do not create elevated-object exclusions', () => {
  const road = { id: 'ground-road', bridge: false, pavedWidthM: 30, points: [[0, 0], [100, 0]] };
  assert.equal(createBridgeSiteClearance([road])(50, 0, 5), true);
});

test('the Westbrook overpass no longer shares vehicle space with its roadside tree and light', () => {
  const clear = createBridgeSiteClearance(ROAD_EDGES);
  const tree = legacyToWorld(-2865.2039181541863, 456.15566002101);
  const light = legacyToWorld(-2863.021335070299, 454.22236471545466);

  assert.equal(clear(tree.x, tree.z, 2.46), false);
  assert.equal(clear(light.x, light.z, 0.15), false);
  assert.equal(clear(-1400, 1400, 3), true);
});

test('invalid object extents are rejected', () => {
  const clear = createBridgeSiteClearance([]);
  assert.throws(() => clear(0, 0, -1), RangeError);
  assert.throws(() => createBridgeSiteClearance([], { vehiclePadding: -1 }), RangeError);
});
