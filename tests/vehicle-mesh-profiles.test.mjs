import assert from 'node:assert/strict';
import test from 'node:test';
import { VEHICLE_CLASSES } from '../src/gameplay/vehicle-classes.mjs';
import { getVehicleBodyStyle } from '../src/gameplay/vehicle-body-styles.mjs';
import { getVehicleMeshProfile, VEHICLE_WHEEL_CENTER_Y_METERS, VEHICLE_WHEEL_RADIAL_SEGMENTS, VEHICLE_WHEEL_RADIUS_METERS } from '../src/gameplay/vehicle-mesh-profiles.mjs';

test('road vehicle tires use a smooth circular mesh', () => {
  assert.ok(VEHICLE_WHEEL_RADIAL_SEGMENTS >= 32);
  assert.equal(VEHICLE_WHEEL_CENTER_Y_METERS, VEHICLE_WHEEL_RADIUS_METERS, 'player tires should meet level road at their tread');
});

function signedArea(points) {
  return points.reduce((sum, [z, y], index) => {
    const next = points[(index + 1) % points.length];
    return sum + z * next[1] - next[0] * y;
  }, 0) / 2;
}

test('all road vehicle classes have authored, distinct body silhouettes and shaped glazing', () => {
  const bodies = new Set();
  for (const vehicle of VEHICLE_CLASSES) {
    const profile = getVehicleMeshProfile(vehicle.id);
    const style = getVehicleBodyStyle(vehicle.id);
    bodies.add(JSON.stringify(profile.body));
    assert.ok(profile.body.length >= 8, `${vehicle.id} body needs a multi-section silhouette`);
    assert.ok(profile.cabin.length >= 6, `${vehicle.id} cabin needs a shaped roofline`);
    assert.equal(profile.sideWindows.length, 2, `${vehicle.id} needs distinct side window panels`);
    assert.equal(profile.windscreens.length, 2, `${vehicle.id} needs front and rear glazing`);
    for (const outline of [profile.body, profile.cabin, ...profile.sideWindows]) {
      assert.ok(outline.every(point => point.length === 2 && point.every(Number.isFinite)));
      assert.ok(Math.abs(signedArea(outline)) > .02, `${vehicle.id} outlines must enclose visible geometry`);
    }
    for (const points of profile.windscreens) {
      assert.equal(points.length, 4);
      assert.ok(points.every(point => point.length === 3 && point.every(Number.isFinite)));
    }
    assert.ok(Math.max(...profile.body.map(([z]) => Math.abs(z))) <= style.body[2] / 2 + .02,
      `${vehicle.id} body must fit its collision length`);
  }
  assert.equal(bodies.size, VEHICLE_CLASSES.length, 'vehicle classes should not reuse one body silhouette');
});
