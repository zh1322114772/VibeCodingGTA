import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ackermannSteeringAngles, sampleVehicleSurfacePose } from '../src/gameplay/vehicle-surface-pose.mjs';
import { getVehicleClass, roadSteeringAuthority, stepRoadVehicle } from '../src/gameplay/vehicle-classes.mjs';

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
const parkedSportsCar = stepRoadVehicle(0, { steer: 1 }, 1, getVehicleClass('sports'));
assert.equal(parkedSportsCar.yawDelta, 0, 'steering while stopped does not spin the chassis');
assert.equal(parkedSportsCar.wheelSteeringScale, getVehicleClass('sports').steeringGain,
  'the front wheels still steer while stopped and use this vehicle class steering ratio');
const fastVan = stepRoadVehicle(20, { steer: 1 }, .1, getVehicleClass('delivery-van'));
assert.ok(fastVan.wheelSteeringScale < getVehicleClass('delivery-van').steeringGain,
  'front wheel angle follows high speed steering authority');
assert.equal(fastVan.wheelSteeringScale,
  roadSteeringAuthority(fastVan.speed) * getVehicleClass('delivery-van').steeringGain,
  'front wheel angle retains the vehicle class steering gain at speed');
const mainSource = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.equal((mainSource.match(/setFrontWheelSteering\(/g) ?? []).length, 3,
  'front wheel steering has one writer in the driving path plus the helper and recenter call');
console.log('vehicle surface pose tests passed');
