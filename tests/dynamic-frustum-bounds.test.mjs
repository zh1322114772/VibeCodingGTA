import assert from 'node:assert/strict';
import test from 'node:test';
import { RAIN_FRUSTUM_RADIUS, updateAnchoredFrustumSphere } from '../src/gameplay/dynamic-frustum-bounds.mjs';

function sphereStub() {
  return {
    center: {
      x: 0,
      y: 0,
      z: 0,
      set(x, y, z) { this.x = x; this.y = y; this.z = z; }
    },
    radius: 0
  };
}

test('rain frustum bounds follow the player camera anchor with a conservative radius', () => {
  const sphere = sphereStub();
  const updated = updateAnchoredFrustumSphere(sphere, { x: 120, y: 8, z: -44 }, RAIN_FRUSTUM_RADIUS);
  assert.equal(updated, sphere);
  assert.deepEqual(sphere.center, { x: 120, y: 8, z: -44, set: sphere.center.set });
  assert.equal(sphere.radius, 54);
  assert.ok(RAIN_FRUSTUM_RADIUS > Math.hypot(27.04, 24.04, 38.62));
});

test('anchored frustum bounds reject invalid radii and anchors', () => {
  const sphere = sphereStub();
  assert.throws(() => updateAnchoredFrustumSphere(sphere, { x: 0, y: NaN, z: 0 }, 54), /finite/);
  assert.throws(() => updateAnchoredFrustumSphere(sphere, { x: 0, y: 0, z: 0 }, -1), /finite/);
});
