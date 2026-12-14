import assert from 'node:assert/strict';
import test from 'node:test';
import { cityDriveRoute, startCityDrive } from '../scripts/city-drive.mjs';
import { VEHICLE_CLASSES, stepRoadVehicle } from '../src/gameplay/vehicle-classes.mjs';

async function simulate(t, { frozen = false, hide = false } = {}) {
  const points = await cityDriveRoute();
  assert.deepEqual(points[0], points.at(-1));
  let next, pose, speed = 0, starts = 0, stops = 0, placements = 0;
  const pressed = new Set();
  const game = {
    readiness: () => ({ urbanBlockLayoutReady:true }),
    setHour() {}, setRainy() {},
    setVehiclePose(value) { pose = {...value}; placements++; return true; },
    vehicleContactProbe: () => ({hits:[]}),
    trafficFlowProbe: () => ({vehicles:[]}),
    vehicleInputProbe: () => ({ inCar:true, position:pose, speed, carCondition:100 }),
    startFrameSample() { starts++; return true; },
    endFrameSample() { stops++; return { done:true }; },
    snapshot: () => ({ render:{ calls:800, triangles:2100000 } }),
    streamingStats: () => ({ activeChunkCount:9, pendingIncrementalBuildCount:0, pendingChunkCount:0, pendingLodTransitionCount:0 }),
  };
  const globals = {
    window: { __VIBE_DEBUG__:game, dispatchEvent(event) {
      if (event.type === 'keydown') pressed.add(event.code);
      else pressed.delete(event.code);
    }},
    KeyboardEvent: class { constructor(type, {code}) { this.type = type; this.code = code; } },
    document: { hidden:false },
    requestAnimationFrame(callback) { next = callback; },
  };
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable:true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
  const now = performance.now();
  startCityDrive(points);
  const dt = 1/60;
  for (let i=1; next && i<=320*60; i++) {
    const callback = next;
    next = null;
    if (hide && i === 1200) document.hidden = true;
    if (!frozen) {
      const drive = stepRoadVehicle(speed, {
        accelerating:pressed.has('KeyW'), braking:pressed.has('Space'),
        steer:Number(pressed.has('KeyA')) - Number(pressed.has('KeyD')),
      }, dt, VEHICLE_CLASSES[1], 100);
      speed = drive.speed;
      pose.yaw += drive.yawDelta;
      pose.x -= Math.sin(pose.yaw)*speed*dt;
      pose.z -= Math.cos(pose.yaw)*speed*dt;
    }
    callback(now + i*dt*1000);
  }
  assert.equal(placements, 1);
  assert.equal(pressed.size, 0);
  assert.equal(starts, stops);
  assert.equal(window.cityDrive.running, false);
  return window.cityDrive;
}

test('five minute sedan drive completes two laps without resetting position', async t => {
  const state = await simulate(t);
  assert.equal(state.reason, 'complete');
  assert.ok(state.distance > 2*state.length);
  // 11 m carriageway, with room for a 2.05 m wide sedan.
  assert.ok(state.maxOffset < 4.4);
  assert.ok(state.elapsed >= 300 && state.elapsed < 300.1);
  assert.equal(state.samples.length, 301);
  assert.ok(Math.abs(state.finalSpeed) < .1);
  assert.equal(state.frames.done, true);
});

test('immobilized cars abort before recording', async t => {
  const state = await simulate(t, { frozen:true });
  assert.equal(state.reason, 'off route or stopped');
  assert.equal(state.failure.cause,'stopped');
  assert.deepEqual(state.failure.nearbyTraffic,[]);
  assert.equal(state.frames, undefined);
});

test('losing foreground ends sampling and releases steering and throttle', async t => {
  const state = await simulate(t, { hide:true });
  assert.equal(state.reason, 'interrupted');
  assert.ok(state.elapsed < 6);
  assert.equal(state.frames.done, true);
});
