import assert from 'node:assert/strict';
import test from 'node:test';
import { mixedSoak, soakCommand } from '../scripts/mixed-soak.mjs';
import { startCityDrive } from '../scripts/city-drive.mjs';

test('a stopped drive records nearby blockers after frame capture ends',t=>{
  let tick,closed=false;
  const game={
    readiness:()=>({urbanBlockLayoutReady:true}),
    setHour(){},setRainy(){},setVehiclePose:()=>true,
    vehicleInputProbe:()=>({inCar:true,speed:0,position:{x:0,z:2,yaw:0}}),
    startFrameSample:()=>true,endFrameSample(){closed=true;return {};},
    snapshot:()=>({render:{}}),streamingStats:()=>({}),
    vehicleContactProbe(x,z){return {hits:z===1.5 ? [{id:'road-traffic-29',category:'moving-traffic'}] : []};},
    trafficFlowProbe(){assert.ok(closed);return {vehicles:[{id:29,x:0,z:-2},{id:30,x:40,z:0}]};},
  };
  const mocks={
    document:{hidden:false},window:{__VIBE_DEBUG__:game,dispatchEvent(){}},
    requestAnimationFrame:cb=>{tick=cb;},KeyboardEvent:class {},
  };
  for(const [name,value] of Object.entries(mocks)){
    const before=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>before ? Object.defineProperty(globalThis,name,before) : delete globalThis[name]);
  }
  startCityDrive([[0,10],[0,-10]],{warmup:0,offset:8});
  const now=performance.now();
  tick(now);
  tick(now+6100);
  const {failure,running}=window.cityDrive;
  assert.equal(running,false);
  assert.equal(failure.cause,'stopped');
  assert.deepEqual(failure.forwardHits,[{id:'road-traffic-29',category:'moving-traffic'}]);
  assert.deepEqual(failure.nearbyTraffic,[{id:29,x:0,z:-2}]);
});

test('browser command includes route and can be parsed without a module loader', async () => {
  const source = await soakCommand();
  assert.doesNotThrow(() => new Function(source));
  assert.ok(source.includes('startCityDrive'));
});

test('mixed soak reboards at the recovered aircraft and accounts for short drives', async t => {
  let now = 0, mode = 'onFoot', runwayZ = 742, measureCount = 0, attempt = 0;
  const boardings = [], active = new Set();
  const game = {
    readiness: () => ({ urbanBlockLayoutReady:true }),
    setHour(){}, setRainy(){},
    setVehiclePose(){ mode='car'; },
    teleport(x,z) {
      boardings.push(z);
      return mode==='onFoot' && z===runwayZ;
    },
    snapshot: () => ({ render:{}, player:{mode, position:{x:514,y:0,z:runwayZ},velocity:{x:0,z:-30}} }),
    streamingStats: () => ({activeChunkCount:9}),
    startFrameSample(){}, endFrameSample(){return {};},
  };
  const fakes = {
    performance: {now:()=>now},
    document: {hidden:false},
    setTimeout(resolve,ms){ now+=ms; resolve(); },
    KeyboardEvent:class { constructor(type,options){this.type=type;this.code=options.code;} },
    window: {
      __VIBE_DEBUG__:game,
      addEventListener(){}, removeEventListener(){},
      measureRetainedHeap(){ measureCount++; return 12345; },
      dispatchEvent({code,type}){
        if(type==='keyup') { active.delete(code); return; }
        active.add(code);
        if(code==='KeyT') runwayZ-=16;
        if(code==='KeyE') mode = mode==='onFoot' ? 'plane' : 'onFoot';
      },
    },
  };
  for (const [name,value] of Object.entries(fakes)) {
    const before=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>before ? Object.defineProperty(globalThis,name,before) : delete globalThis[name]);
  }
  function drive(_,options) {
    const first=attempt++===0;
    const elapsed=first ? 1 : options.seconds;
    mode='car';
    window.cityDrive={running:false,elapsed,distance:10*elapsed,reason:first ? 'off route or stopped':'complete',
      failure:first ? {cause:'stopped',nearbyTraffic:[{id:29}]} : undefined};
  }
  await mixedSoak(drive,[],{cycles:3,seconds:3});
  const result=window.mixedSoak;
  assert.equal(result.phase,'complete');
  assert.equal(result.resets,1);
  assert.deepEqual(result.legs.filter(l=>l.failure).map(l=>l.failure),[{cause:'stopped',nearbyTraffic:[{id:29}]}]);
  assert.equal(measureCount,4);
  assert.deepEqual(boardings,[742,726,710]);
  assert.equal(result.legs.filter(l=>l.mode==='drive').reduce((sum,l)=>sum+l.seconds,0),9);
  assert.equal(active.size,0);
});
