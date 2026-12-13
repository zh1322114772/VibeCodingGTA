import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrafficNeighborhood, createSignalStopOffsets, trafficPace } from '../src/world/traffic-pace.mjs';
import { planCrossingWalks, canEnterCrossing, stepCrossing } from '../src/world/crossing-walks.mjs';

const make = (x, speed=10, z=0) => ({
  g:{position:{x,y:0,z},rotation:{y:-Math.PI/2}},
  currentSpeed:speed, speed:12, route:{distance:0,segment:{length:100,speedLimitKph:60}},
});
const dt=1/60;
const pace=(v,peers,walks=[])=>trafficPace(v,peers,walks,null,[],dt);

test('local search retains queue tails across negative cell boundaries and clears removed cars',()=>{
  const grid=createTrafficNeighborhood(), a=make(-49), b=make(-47), c=make(190);
  b.stoppingAtSignal=true;
  grid.rebuild([a,b,c]);
  const {peers,routes}=grid.query(a.g.position);
  assert.deepEqual(peers,[a,b]);
  assert.deepEqual(routes,[a.route]);
  grid.rebuild([a]);
  assert.deepEqual(grid.query(a.g.position).peers,[a]);
});

test('a queue brakes across segments without contact, then moves off in order',()=>{
  const cars=[make(0),make(14),make(28,0)];
  for(let frame=0;frame<600;frame++){
    const speeds=cars.map(c=>pace(c,cars));
    if(frame<300)speeds[2]=0;
    cars.forEach((v,i)=>{v.currentSpeed=speeds[i];v.g.position.x+=speeds[i]*dt});
    for(let i=1;i<3;i++)assert.ok(cars[i].g.position.x-cars[i-1].g.position.x>=6);
    if(frame===299)assert.ok(cars.every(c=>c.currentSpeed<.1));
  }
  assert.ok(cars.every(c=>c.currentSpeed>8));
});

test('opposite, adjacent and elevated lanes stay independent',()=>{
  const v=make(0), other=make(5,0);
  other.g.rotation.y=Math.PI/2;
  assert.ok(pace(v,[other])>10);
  assert.ok(pace(v,[make(5,0,3)])>10);
  other.g.rotation.y=v.g.rotation.y;other.g.position.y=5;
  assert.ok(pace(v,[other])>10);
});

test('crosswalks use the painted axis and reject blocked approaches',()=>{
  const sites=[{roadId:'a',x:0,z:0,dx:1,dz:0}], roads=[{id:'a',sidewalk:true}];
  const plan=clear=>planCrossingWalks(sites,roads,(x,z)=>({x,z:-z}),()=>5,clear);
  assert.equal(plan((x,z)=>z<5).length,0);
  const [w]=plan(()=>true);
  assert.equal(w.dz,-1);
  assert.equal(canEnterCrossing(w,{x:-8,z:1},-Math.PI/2,8),false);
  assert.equal(canEnterCrossing(w,{x:-8,z:1},Math.PI/2,8),true);
  assert.equal(canEnterCrossing(w,{x:-8,z:1},Math.PI/2,-8),false);
  assert.equal(canEnterCrossing(w,{x:1,z:1},0,0),false);
  stepCrossing(w,2,false);
  assert.equal(w.moving,false);
  stepCrossing(w,dt,true);
  const v=make(-22);
  for(let i=0;i<300;i++){
    stepCrossing(w,dt,false);
    v.currentSpeed=pace(v,[],[w]);
    v.g.position.x+=v.currentSpeed*dt;
    assert.ok(v.g.position.x<=-4.7);
  }
  assert.equal(v.waitReason,'crosswalk');
  stepCrossing(w,4,false);
  assert.equal(w.trips,1);
  assert.equal(w.moving,false);
  assert.ok(pace(v,[],[w])>v.currentSpeed);
});

test('a red light holds the approach before the painted bar and releases on green',()=>{
  const offset=createSignalStopOffsets([{roadId:'west',x:86,z:0}]);
  const v=make(68);
  v.route.segment.roadId='west';
  v.route.from={x:0,z:0};
  v.route.to={x:100,z:0};
  v.signalStopOffset=offset(v.route);
  assert.equal(v.signalStopOffset,18.8);
  assert.equal(offset({...v.route,from:v.route.to,to:v.route.from}),7);
  v.stoppingAtSignal=true;
  for(let i=0;i<420;i++){
    v.route.distance=v.g.position.x;
    v.currentSpeed=pace(v,[]);
    v.g.position.x+=v.currentSpeed*dt;
  }
  assert.ok(Math.abs(v.g.position.x-81.2)<.05);
  v.stoppingAtSignal=false;
  assert.ok(pace(v,[])>v.currentSpeed);
});
