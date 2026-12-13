import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ackermannSteeringAngles, sampleVehicleSurfacePose, vehicleHasSupportSurface } from '../src/gameplay/vehicle-surface-pose.mjs';
import { getVehicleClass, roadSteeringAuthority, stepRoadVehicle } from '../src/gameplay/vehicle-classes.mjs';
import { firstVehicleContact, sweptVehiclePathBlocked } from '../src/gameplay/vehicle-sweep.mjs';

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

const longitudinalGrade = sampleVehicleSurfacePose({
  x: 0, z: 0, yaw: 0, wheelbase: 2.6, track: 1.6,
  sampleHeight: (_x, z) => -z * .1,
});
assert.ok(Math.abs(longitudinalGrade.pitch - Math.atan(.1)) < 1e-12,
  'longitudinal pitch preserves the full sampled hill grade');
assert.equal(longitudinalGrade.roll, 0,
  'a longitudinal hill does not create artificial body roll');

for (const { yaw, height } of [
  { yaw: 0, height: (_x, z) => -z * .12 },
  { yaw: Math.PI / 2, height: (x) => -x * .12 },
  { yaw: Math.PI, height: (_x, z) => z * .12 },
  { yaw: -Math.PI / 2, height: (x) => x * .12 },
]) {
  const uphill = sampleVehicleSurfacePose({
    x: 0, z: 0, yaw, wheelbase: 2.6, track: 1.6, sampleHeight: height,
  });
  assert.ok(Math.abs(uphill.pitch - Math.atan(.12)) < 1e-12,
    `the vehicle pitches uphill at yaw ${yaw} when the same world grade is aligned to its heading`);
  const downhill = sampleVehicleSurfacePose({
    x: 0, z: 0, yaw, wheelbase: 2.6, track: 1.6,
    sampleHeight: (x, z) => -height(x, z),
  });
  assert.ok(Math.abs(downhill.pitch + Math.atan(.12)) < 1e-12,
    `the vehicle pitches downhill at yaw ${yaw} when the grade reverses`);
}

// Exercise compound grades at a diagonal heading. Defining the height in the
// car's forward/right frame makes this independent of the world X/Z axes.
const diagonalYaw = Math.PI / 4;
const diagonalForward = { x: -Math.sin(diagonalYaw), z: -Math.cos(diagonalYaw) };
const diagonalRight = { x: Math.cos(diagonalYaw), z: -Math.sin(diagonalYaw) };
const diagonalGrade = (x, z) => .08 * (x * diagonalForward.x + z * diagonalForward.z)
  + .035 * (x * diagonalRight.x + z * diagonalRight.z);
function assertYXZPoseFitsLocalPlane(pose, forwardSlope, rightSlope, message) {
  const localUp = {
    x: -Math.sin(pose.roll),
    y: Math.cos(pose.pitch) * Math.cos(pose.roll),
    z: Math.sin(pose.pitch) * Math.cos(pose.roll),
  };
  assert.ok(Math.abs(-localUp.x / localUp.y - rightSlope) < 1e-12,
    `${message}: local right slope`);
  assert.ok(Math.abs(localUp.z / localUp.y - forwardSlope) < 1e-12,
    `${message}: local forward slope`);
}
const diagonalPose = sampleVehicleSurfacePose({
  x: 12, z: -7, yaw: diagonalYaw, wheelbase: 2.6, track: 1.6,
  sampleHeight: (x, z) => 4 + diagonalGrade(x, z),
});
assert.ok(Math.abs(diagonalPose.pitch - Math.atan(.08)) < 1e-12,
  'diagonal travel retains the uphill grade measured along the vehicle heading');
assertYXZPoseFitsLocalPlane(diagonalPose, .08, .035,
  'diagonal travel Euler angles fit the same compound plane measured by all four contacts');
assert.ok(Math.abs(diagonalPose.y - (4 + diagonalGrade(12, -7))) < 1e-12,
  'diagonal planar grades keep the four-contact body height at the vehicle center');
const diagonalDownhill = sampleVehicleSurfacePose({
  x: 12, z: -7, yaw: diagonalYaw, wheelbase: 2.6, track: 1.6,
  sampleHeight: (x, z) => 4 - diagonalGrade(x, z),
});
assert.ok(Math.abs(diagonalDownhill.pitch + Math.atan(.08)) < 1e-12,
  'reversing a diagonal bridge grade pitches the vehicle downhill');
assertYXZPoseFitsLocalPlane(diagonalDownhill, -.08, -.035,
  'reversing a diagonal grade and cross-slope reverses the fitted plane');

const rawCrossSlope = Math.tan(22.5 * Math.PI / 180);
const steepCrossSlope = sampleVehicleSurfacePose({
  x: 0, z: 0, yaw: 0, wheelbase: 2.6, track: 1.6,
  sampleHeight: (x) => x * rawCrossSlope,
});
assert.ok(Math.abs(steepCrossSlope.roll - 10 * Math.PI / 180) < 1e-12,
  'a 22.5 degree road cross-slope is bounded at 10 degrees of body roll');
assert.ok(steepCrossSlope.roll > 0 && steepCrossSlope.roll < Math.atan(rawCrossSlope),
  'bounded roll still follows the road camber direction');
assert.ok(steepCrossSlope.contacts.frontRight > steepCrossSlope.contacts.frontLeft,
  'all tire contact samples retain the steep deck cross-slope');

const bridgeDeck = sampleVehicleSurfacePose({
  x: 0, z: 0, yaw: 0, wheelbase: 2.6, track: 1.6,
  sampleHeight: (x, z) => 8 - z * .04 + x * .03,
});
assert.equal(vehicleHasSupportSurface({ bridgeDeck: { y: bridgeDeck.y } }), true,
  'an elevated bridge deck remains a valid support surface');
assert.ok(Math.abs(bridgeDeck.pitch - Math.atan(.04)) < 1e-12,
  'bridge deck longitudinal grade still controls pitch');
assertYXZPoseFitsLocalPlane(bridgeDeck, .04, .03,
  'gentle bridge camber and grade fit the same four-contact plane');
assert.ok(Math.abs(bridgeDeck.y - 8) < 1e-12,
  'vehicle height remains fitted to the four sampled deck contacts');

const diagonalBridgeDeck = sampleVehicleSurfacePose({
  x: -18, z: 9, yaw: diagonalYaw, wheelbase: 2.6, track: 1.6,
  sampleHeight: (x, z) => 12 + diagonalGrade(x, z),
});
assert.equal(vehicleHasSupportSurface({ bridgeDeck: { y: diagonalBridgeDeck.y } }), true,
  'a diagonal elevated bridge deck remains a valid support surface');
assert.ok(Math.abs(diagonalBridgeDeck.pitch - Math.atan(.08)) < 1e-12,
  'diagonal bridge travel pitches along its deck profile');
assertYXZPoseFitsLocalPlane(diagonalBridgeDeck, .08, .035,
  'diagonal bridge Euler angles fit the deck grade and camber');
assert.ok(Math.abs(diagonalBridgeDeck.y - (12 + diagonalGrade(-18, 9))) < 1e-12,
  'diagonal bridge support height remains fitted to all four wheel contacts');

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
const movingLeft = stepRoadVehicle(8, { steer: 1 }, .1, getVehicleClass('sedan'));
const movingRight = stepRoadVehicle(8, { steer: -1 }, .1, getVehicleClass('sedan'));
assert.ok(movingLeft.yawDelta > 0 && movingRight.yawDelta < 0,
  'positive A/left steering turns the car left and negative D/right steering turns it right');
const fastVan = stepRoadVehicle(20, { steer: 1 }, .1, getVehicleClass('delivery-van'));
assert.ok(fastVan.wheelSteeringScale < getVehicleClass('delivery-van').steeringGain,
  'front wheel angle follows high speed steering authority');
assert.equal(fastVan.wheelSteeringScale,
  roadSteeringAuthority(fastVan.speed) * getVehicleClass('delivery-van').steeringGain,
  'front wheel angle retains the vehicle class steering gain at speed');
const pole = { x: 1.2, z: 0, radius: .1 };
assert.equal(sweptVehiclePathBlocked({ x: 0, z: 0 }, { x: 3, z: 0 },
  (x, z) => Math.hypot(x - pole.x, z - pole.z) <= pole.radius, .25), true,
  'a fast car cannot tunnel through a narrow pole when its endpoint is clear');
assert.equal(sweptVehiclePathBlocked({ x: 0, z: 1 }, { x: 3, z: 1 },
  (x, z) => Math.hypot(x - pole.x, z - pole.z) <= pole.radius, .25), false,
  'a parallel clear movement path remains unblocked');
assert.throws(() => sweptVehiclePathBlocked({ x: 0, z: 0 }, { x: 1, z: 0 }, null), TypeError);
const mainSource = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.equal((mainSource.match(/setFrontWheelSteering\(/g) ?? []).length, 3,
  'front wheel steering has one writer in the driving path plus the helper and recenter call');
const start = { x: 0, z: 0 }, end = { x: 2, z: 0 };
assert.equal(firstVehicleContact(start, end, x => x > 2 && 'static'), null,
  'near misses beyond the endpoint cannot cause damage');
assert.equal(firstVehicleContact(start, end, x => x === 2 && 'traffic'), 'traffic');
assert.equal(firstVehicleContact(start, end, x => x > 1 ? 'traffic' : x > .3 && 'unsupported'), 'unsupported',
  'an earlier support boundary stops the vehicle before any impact');
assert.equal(firstVehicleContact(end, start, x => x > .9 && x < 1.1 && 'static', .25), 'static');
assert.match(mainSource, /firstVehicleContact\(car.position, \{x:nx, z:nz\}/);
assert.match(mainSource, /if \(!contact\) \{\s*car.position.x/);
assert.doesNotMatch(mainSource, /closingOnBuilding|closingOnTraffic/);
assert.match(mainSource,
  /steer=\(keys\.KeyA\|\|keys\.ArrowLeft\?1:0\)-\(keys\.KeyD\|\|keys\.ArrowRight\?1:0\)/,
  'A/left and D/right inputs keep their expected steering signs in the driving path');
console.log('vehicle surface pose tests passed');
