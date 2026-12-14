// Run in an isolated, foreground 1920x1080 browser after entering the city.
// Pass the local-coordinate closed road polyline from cityDriveRoute().
export function startCityDrive(points, { warmup = 15, seconds = 300, offset } = {}) {
  const game = window.__VIBE_DEBUG__;
  if (!game?.readiness().urbanBlockLayoutReady || window.cityDrive?.running) throw Error('City not ready or drive active');
  const segments = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [x,z] = points[i-1], [u,v] = points[i];
    const size = Math.hypot(u-x,v-z);
    if (!size) continue;
    segments.push({ x,z, dx:(u-x)/size, dz:(v-z)/size, start:length, size });
    length += size;
  }
  const at = distance => {
    const station = distance % length;
    const s = segments.find(s => station < s.start+s.size) ?? segments.at(-1);
    return { x:s.x+s.dx*(station-s.start)-1.65*s.dz, z:s.z+s.dz*(station-s.start)+1.65*s.dx, yaw:Math.atan2(-s.dx,-s.dz) };
  };
  const initial = at(offset ?? length-335);
  game.setHour(12);
  game.setRainy(false);
  if (!game.setVehiclePose(initial)) throw Error('Could not stage car');
  const state = window.cityDrive = { running:true, length, samples:[], elapsed:0, distance:0, maxOffset:0 };
  const pressed = new Set();
  function key(code, active) {
    if (pressed.has(code) === active) return;
    if (active) pressed.add(code);
    else pressed.delete(code);
    window.dispatchEvent(new KeyboardEvent(active ? 'keydown' : 'keyup', {code, bubbles:true}));
  }
  let trafficCheck = 0, following = false;
  let start, last = initial, moving = performance.now(), nextSample = 0;
  const setup = moving;
  function finish(reason) {
    for (const code of pressed) key(code,false);
    if (start !== undefined) state.frames = game.endFrameSample();
    state.reason = reason;
    if (reason !== 'complete') {
      state.running = false;
      return;
    }
    // The measurement is closed. Brake before relinquishing the controls
    // so the sedan does not coast off a bend after the last sample.
    key('Space', true);
    const deadline = start + state.elapsed*1000 + 4000;
    function stop(now) {
      const car = game.vehicleInputProbe();
      if (document.hidden || car.paused || !car.inCar || Math.abs(car.speed) < .1 || now >= deadline) {
        key('Space', false);
        state.running = false;
        state.finalSpeed = car.speed;
      } else requestAnimationFrame(stop);
    }
    requestAnimationFrame(stop);
  }
  function tick(now) {
    const car = game.vehicleInputProbe();
    if (document.hidden || car.paused || !car.inCar) return finish('interrupted');
    const { x,z,yaw } = car.position;
    let offset = Infinity, station;
    for (const s of segments) {
      const t = Math.max(0,Math.min(s.size,(x-s.x)*s.dx+(z-s.z)*s.dz));
      const d = Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz);
      if (d < offset) { offset = d; station = s.start+t; }
    }
    if (Math.abs(car.speed) > 1) moving = now;
    if (now-moving > 6000 || offset > 12) {
      finish('off route or stopped');
      // Query only after the recording closes. Preserve the failure pose
      // before a mixed endurance run stages the next drive.
      const forward = game.vehicleContactProbe(x-.5*Math.sin(yaw),z-.5*Math.cos(yaw),yaw);
      state.failure = {
        cause:offset>12 ? 'off-route' : 'stopped',
        x,z,yaw,station,offset,speed:car.speed,secondsBelowOne:(now-moving)/1000,
        forwardHits:forward.hits.map(({category,id})=>({category,id})),
        nearbyTraffic:game.trafficFlowProbe().vehicles.filter(q=>Math.hypot(q.x-x,q.z-z)<15),
      };
      return;
    }
    if (start === undefined && now-setup >= warmup*1000) {
      if (!game.startFrameSample('city-drive')) return finish('recorder busy');
      start = now;
    }
    if (start !== undefined) {
      state.elapsed = (now-start)/1000;
      if (start !== now) state.distance += Math.hypot(x-last.x,z-last.z);
      state.maxOffset = Math.max(state.maxOffset, offset);
      if (state.elapsed >= nextSample) {
        const { render } = game.snapshot(), stream = game.streamingStats();
        state.samples.push({ t:state.elapsed,x,z,speed:car.speed,health:car.carCondition,offset,
          calls:render.calls,triangles:render.triangles,chunks:stream.activeChunkCount,
          queue:stream.pendingIncrementalBuildCount+stream.pendingLodTransitionCount+stream.pendingChunkCount,
          latency:stream.incrementalCompletionLatency,
          heap:performance.memory?.usedJSHeapSize ?? null });
        nextSample++;
      }
      if (state.elapsed >= seconds) return finish('complete');
    }
    last = { x,z };
    const aim = at(station+(station>length-28 ? 15 : 10));
    const error = Math.atan2(x-aim.x,z-aim.z)-yaw;
    const angle = Math.atan2(Math.sin(error),Math.cos(error));
    if (now >= trafficCheck) {
      trafficCheck = now + 125;
      following = [2,5,8].some(ahead => {
        const test = at(station+ahead);
        return game.vehicleContactProbe(test.x,test.z,test.yaw).hits.some(hit=>hit.category==='moving-traffic');
      });
    }
    const speed = following ? 2 : Math.abs(angle) > .25 ? 8 : 14;
    key('KeyW',car.speed < speed);
    key('Space',car.speed > speed+3);
    key('KeyA',angle > .036);
    key('KeyD',angle < -.036);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

export async function cityDriveRoute() {
  const { ROAD_EDGES,worldToLegacy } = await import('../src/world/manifest.mjs');
  return ROAD_EDGES.find(e=>e.id==='local-downtown-city-hall-crescent').points.map(p=>{
    const {x,z} = worldToLegacy(...p);
    return [x,z];
  });
}
