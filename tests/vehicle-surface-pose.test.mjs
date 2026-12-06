import assert from 'node:assert/strict';
import { ackermannSteeringAngles, sampleVehicleSurfacePose } from '../src/gameplay/vehicle-surface-pose.mjs';

const ramp = sampleVehicleSurfacePose({
  x: 0,
  z: 0,
  yaw: 0,
  wheelbase: 2.6,
  track: 1.6,
  sampleHeight: (x, z) => -z * .1 + x * .05,
});
assert.ok(ramp.pitch > 0.09 && ramp.pitch < 0.11,
  'the car nose pitches upward when its front tires are above its rear tires');
assert.ok(ramp.roll > 0.04 && ramp.roll < 0.06,
  'the body rolls toward the higher right-side tire contacts');
assert.ok(ramp.contacts.frontLeft > ramp.contacts.rearLeft,
  'front tire heights sample the upward grade');

const left = ackermannSteeringAngles(1, 2.6, 1.6);
const right = ackermannSteeringAngles(-1, 2.6, 1.6);
assert.ok(left.left > left.right && left.right > 0,
  'left turns give the left front wheel the tighter positive angle');
assert.ok(right.right < right.left && right.left < 0,
  'right turns give the right front wheel the tighter negative angle');
console.log('vehicle surface pose tests passed');
