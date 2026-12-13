import assert from 'node:assert/strict';
import test from 'node:test';
import { getVehicleClass, VEHICLE_CLASSES } from '../src/gameplay/vehicle-classes.mjs';
import { VEHICLE_WHEEL_RADIUS_METERS } from '../src/gameplay/vehicle-mesh-profiles.mjs';
import { vehicleWheelAngularVelocity } from '../src/world/vehicle-wheel-motion.mjs';

test('wheel spin uses each vehicle class actual scaled tire radius', () => {
  for (const { id } of VEHICLE_CLASSES) {
    const radius = VEHICLE_WHEEL_RADIUS_METERS * getVehicleClass(id).heightScale;
    const speed = 12;
    const angularVelocity = vehicleWheelAngularVelocity(speed, radius);
    assert.ok(angularVelocity < 0, `${id} forward travel retains negative wheel rotation`);
    assert.ok(Math.abs(angularVelocity * radius + speed) < 1e-12,
      `${id} tire circumference matches its linear travel speed`);
  }
});

test('reverse travel reverses wheel rotation while preserving circumference', () => {
  const radius = VEHICLE_WHEEL_RADIUS_METERS * getVehicleClass('sports').heightScale;
  const speed = -4;
  const angularVelocity = vehicleWheelAngularVelocity(speed, radius);
  assert.ok(angularVelocity > 0);
  assert.ok(Math.abs(angularVelocity * radius + speed) < 1e-12);
});

test('wheel motion rejects nonfinite inputs and a nonpositive radius', () => {
  for (const [speed, radius] of [
    [NaN, .315],
    [Infinity, .315],
    [1, NaN],
    [1, Infinity],
    [1, 0],
    [1, -0.1],
  ]) {
    assert.throws(() => vehicleWheelAngularVelocity(speed, radius), RangeError);
  }
});
