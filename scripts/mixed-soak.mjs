import { cityDriveRoute, startCityDrive } from './city-drive.mjs';

// Serialize this function with its two dependencies for use on the local preview.
export async function mixedSoak(drive, points, { cycles = 3, seconds = 150 } = {}) {
  const game = window.__VIBE_DEBUG__;
  if (!game?.readiness().urbanBlockLayoutReady || window.mixedSoak?.running || window.cityDrive?.running)
    throw Error('Wait for an idle game with the city loaded');
  const state = window.mixedSoak = { running:true, phase:'warmup', legs:[], returns:[], errors:[], resets:0 };
  const home = { x:-189, z:200, yaw:Math.PI };
  let boarding = { x:514, z:742 };
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  const error = e => state.errors.push(String(e.message ?? e.reason ?? e.type));
  const listeners = ['error','unhandledrejection','webglcontextlost'];
  for (const event of listeners) window.addEventListener(event,error,true);
  const key = (code,pressed) => window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{ code,bubbles:true }));
  function tap(code) { key(code,true); key(code,false); }
  function check() {
    if (document.hidden || state.errors.length) throw Error('Interrupted soak');
  }
  async function checkpoint() {
    state.phase = 'settling';
    // Approach the measurement point from the same distant tile each
    // time to give retention hysteresis the same initial neighbourhood.
    game.setVehiclePose({ x:-2200, z:300, yaw:0 });
    await wait(3000);
    game.setVehiclePose(home);
    await wait(8000);
    const until = performance.now()+30000;
    while (true) {
      check();
      const q = game.streamingStats();
      if (!q.pendingChunkCount && !q.pendingIncrementalBuildCount && !q.pendingLodTransitionCount) break;
      if (performance.now()>until) throw Error('Streaming did not settle');
      await wait(250);
    }
    const heap = await window.measureRetainedHeap?.();
    const { render,player } = game.snapshot();
    const q = game.streamingStats();
    state.returns.push({ position:player.position, chunks:q.activeChunkCount, render,
      retainedBytes:heap ?? null, heap:performance.memory?.usedJSHeapSize, latency:q.incrementalCompletionLatency });
  }
  async function fly(index) {
    state.phase = 'flight';
    tap('KeyE');
    if (!game.teleport(boarding.x,boarding.z,true)) throw Error('Could not leave sedan');
    await wait(3000);
    tap('KeyE');
    if (game.snapshot().player.mode !== 'plane') throw Error('Could not board aircraft');
    const start = performance.now();
    let distance = 0, last = null, altitude = 0, turning = false;
    game.startFrameSample('flight-'+index);
    key('KeyW',false);
    key('KeyW',true);
    key('Space',true);
    try {
      while (performance.now()-start < seconds*1000) {
        await wait(100);
        check();
        const { mode,position:p,velocity:v } = game.snapshot().player;
        if (mode !== 'plane') throw Error('Lost aircraft');
        if (last) distance += Math.hypot(p.x-last.x,p.z-last.z);
        altitude = Math.max(altitude,p.y);
        state.progress = { seconds:(performance.now()-start)/1000, distance, altitude, position:p };
        if (state.progress.seconds>12 && p.y<40) throw Error('Aircraft failed to climb');
        // Fly a circuit around Downtown. Aim tangentially and correct radial drift.
        const r = Math.hypot(p.x,p.z);
        const heading = Math.atan2(-v.x,-v.z);
        const target = Math.atan2(p.x,p.z) - Math.PI/2 + Math.atan2(r-950,400);
        const delta = Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
        const steer = p.y>250 && delta>.03;
        if (turning !== steer) { key('KeyA',steer); turning=steer; }
        if (p.y>550) key('Space',false);
        last=p;
      }
    } finally {
      for (const code of ['KeyA','Space','KeyW']) key(code,false);
      state.legs.push({ mode:'flight', seconds:(performance.now()-start)/1000, distance, altitude, frames:game.endFrameSample() });
    }
    tap('KeyT');
    tap('KeyE');
    const pilot = game.snapshot().player;
    if (pilot.mode !== 'onFoot') throw Error('Could not leave recovered plane');
    boarding = { x:pilot.position.x, z:pilot.position.z };
    state.legs.at(-1).boarding = boarding;
  }
  async function driveLeg() {
    state.phase='drive';
    let elapsed = 0, distance = 0, attempts = 0;
    while (elapsed < seconds) {
      // Vary the restart point after a traffic blockage, keeping the same
      // circuit and counting only recorded time and actual movement.
      const offset = attempts++ ? (state.resets*500)%1800 : undefined;
      drive(points,{ warmup:0, seconds:seconds-elapsed, offset });
      const car = window.cityDrive;
      while (car.running) {
        await wait(250);
        state.progress = { seconds:elapsed+car.elapsed, distance:distance+car.distance, position:car.samples.at(-1) };
      }
      check();
      elapsed += car.elapsed;
      distance += car.distance;
      state.legs.push({ mode:'drive', seconds:car.elapsed, distance:car.distance, reason:car.reason,
        failure:car.failure, frames:car.frames });
      if (car.reason !== 'complete' && (car.reason !== 'off route or stopped' || ++state.resets>8))
        throw Error('Drive interrupted');
    }
  }
  try {
    game.setRainy(false);
    game.setHour(12);
    await checkpoint();
    for (let i=1;i<=cycles;i++) {
      await fly(i);
      await driveLeg();
      await checkpoint();
    }
    state.phase='complete';
  } catch (e) {
    state.errors.push(e.message);
    state.phase='failed';
  } finally {
    state.running=false;
    for (const event of listeners) window.removeEventListener(event,error,true);
  }
}

export async function soakCommand() {
  return '('+mixedSoak.toString()+')('+startCityDrive.toString()+','+JSON.stringify(await cityDriveRoute())+');';
}
