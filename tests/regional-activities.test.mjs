import test from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../src/systems/regional-activities.mjs';
import { MissionSystem } from '../src/systems/mission.js';
import { SaveSystem } from '../src/systems/save.mjs';
import { planRegionalRoute, planDirectRoute } from '../src/world/routing.mjs';
import { legacyToWorld, isWorldLand } from '../src/world/manifest.mjs';

function session(rewards) {
  return new MissionSystem({element:{classList:{add(){},remove(){}}},state:{},title:{},detail:{},distance:{},
    onComplete: value => rewards.push(value)});
}

function reload(mission, rewards) {
  const storage = {setItem(key,value){this.value=value},getItem(){return this.value}};
  const saves = new SaveSystem({storage});
  const context = {worldId:'test',worldSeed:'s',bounds:{minX:-6000,maxX:6000,minZ:-6000,maxZ:6000}};
  assert.ok(saves.write({...context,player:{x:0,z:0},mission:mission.serialize()}).ok);
  const restored = session(rewards);
  assert.ok(restored.restore(saves.load(context).save.mission));
  assert.deepEqual(restored.serialize(),mission.serialize());
  return restored;
}

for (const [id,route] of routes) test(id+' checkpoints, modes, replay and single payout',()=>{
  const rewards=[];
  let mission=session(rewards);
  assert.ok(mission.startRoute(id));
  assert.ok(!mission.startRoute(id));
  let origin=legacyToWorld(864,-722);
  for(const [index,stop] of route.stops.entries()){
    assert.equal(mission.stage,index);
    const point=mission.destination;
    const world=legacyToWorld(point.x,point.z);
    const plan=stop.mode==='boat'?planDirectRoute:planRegionalRoute;
    assert.ok(plan(origin,stop.target),stop.name+' has GPS guidance');
    origin=world;
    assert.equal(isWorldLand(world.x,world.z),stop.mode!=='boat',stop.name);
    mission.update(point,{inPlane:true,now:0});
    assert.equal(mission.stage,index);
    if(stop.seconds){
      mission.update(point,{now:stop.seconds+1});
      assert.ok(mission.failed);
      mission=reload(mission,rewards);
      assert.ok(mission.retry());
      assert.equal(mission.stage,index);
    }
    if(stop.mode==='photo'){
      mission.update(point,{now:0});
      assert.equal(mission.stage,index);
    }
    mission.update(point,{inBoat:stop.mode==='boat',inCar:stop.mode==='car',photo:true,now:1});
    mission=reload(mission,rewards);
  }
  assert.ok(mission.completed);
  mission.update(mission.destination,{now:2});
  assert.ok(!mission.retry());
  assert.deepEqual(rewards,[{kind:id,amount:route.reward}]);
  assert.ok(mission.startRoute(id));
  assert.ok(mission.cancel());
  assert.equal(mission.serialize(),null);
});

test('Silver Lake buoy legs stay on water at one metre intervals',()=>{
  const points=routes.get('lake').stops.filter(s=>s.mode==='boat').map(s=>s.position);
  for(const [i,a] of points.entries()){
    const b=points[(i+1)%points.length];
    const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z));
    for(let j=0;j<=steps;j++){
      const p=legacyToWorld(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps);
      assert.ok(!isWorldLand(p.x,p.z));
    }
  }
});
