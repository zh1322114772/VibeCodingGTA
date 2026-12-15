import test from 'node:test';
import assert from 'node:assert/strict';
import {planVisits,frontageTargets,attachVisits,sidewalkStops,corridorScore,beginVisit} from '../src/world/pedestrian-destinations.mjs';
import {stepCrossing,linkedWalks} from '../src/world/crossing-walks.mjs';
import {stepSidewalk,populateSidewalk,sidewalkPose} from '../src/world/sidewalk-walks.mjs';

const start={x:0,z:0};
const target={id:'tea-room',x:9,z:9,dx:-1,dz:0};
const corner=(x,z)=>(x>=0&&x<=7&&Math.abs(z)<1)||(x>=5&&x<=7&&z<=10&&z>=0);
const dt=1/60;
test('a linked trip stops at both curbs, visits a shop and retraces the same corner',()=>{
  const a={x:0,z:-5,dx:0,dz:1,span:10,roadId:'a',trips:0,moving:false};
  const b={...a,x:15,z:0,dx:1,dz:0,roadId:'b'};
  const safe=(x,z)=>Math.abs(z)<=1 && ((x>=0&&x<=10)||(x>=20&&x<=29))
    ||Math.abs(x)<1&&Math.abs(z+10)<1;
  const shop={id:'shop',x:28,z:2,dx:0,dz:-1};
  const [w]=linkedWalks([a,b],[],[shop],safe,()=>true);
  function run(seconds,gap){
    for(let i=0;i<seconds*60;i++)stepCrossing(w,dt,gap,[]);
  }
  run(2,false);
  assert.equal(w.trips,0);
  run(8,true);
  run(10,false);
  assert.equal(w.transfers,1);
  assert.equal(w.roadId,'b');
  assert.equal(w.along,-5);
  assert.equal(w.moving,false);
  run(8,true);
  run(20,false);
  assert.equal(w.arrivals,1);
  assert.equal(w.along,5);
  run(8,true);
  run(12,false);
  assert.equal(w.transfers,2);
  assert.equal(w.roadId,'a');
  assert.equal(w.along,5);
  assert.deepEqual(linkedWalks([a,b],[],[shop],(x,z)=>safe(x,z)&&Math.abs(x-5)>.25,()=>true),[]);
});

test('persistent obstacles trigger a safe sidewalk detour without changing the return path',()=>{
  const route={points:[start,{x:10,z:0}],yaw:0};
  const w={safe:(x,z)=>Math.abs(z)<2,visit:{...start,route,next:1,dir:1},arrivals:0,wait:0};
  for(let i=0;i<900&&!w.arrivals;i++){
    stepCrossing(w,dt,false,[{x:4,z:0,radius:1}]);
    assert.ok(Math.hypot(w.visit.x-4,w.visit.z)>=1);
  }
  assert.equal(w.arrivals,1);
  assert.equal(w.detours,1);
  assert.equal(route.points.length,2);
});

test('an occupied bend is bypassed both ways but the final curb cannot be skipped',()=>{
  const route={points:[start,{x:4,z:0},{x:9,z:0}],yaw:0};
  const w={safe:(x,z)=>Math.abs(z)<2,visit:{...start,route,next:1,dir:1},arrivals:0,wait:0};
  const obstacles=[{x:4,z:0,radius:1}];
  for(let i=0;i<1500;i++){
    if(w.arrivals && obstacles.length===1)obstacles.push({...start,radius:.8});
    stepCrossing(w,dt,false,obstacles);
  }
  assert.equal(w.arrivals,1);
  assert.ok(w.visit && w.visit.x>=.8);
  obstacles.pop();
  for(let i=0;i<600&&w.visit;i++)stepCrossing(w,dt,false,obstacles);
  assert.equal(w.visit,null);
  assert.equal(w.detours,2);
});
test('corridor ranking counts nearby stops across cell boundaries and excludes rear walls',()=>{
  const score=corridorScore([
    {x:-49,z:1,bench:true},
    {x:-45,z:5,dx:0,dz:-1},
    {x:-44,z:5,dx:0,dz:1},
    {x:-70,z:0,bench:true},
  ]);
  assert.equal(score({x:-47,z:-1},1,0,10),2);
  assert.equal(score({x:-47,z:20},1,0,10),0);
});

test('successive returns to the same curb rotate between its destinations',()=>{
  const options=['shop','bench'].map(id=>({id,points:[start,target]}));
  const walk={visits:[[],options],along:4,dx:1,dz:0,dir:-1};
  for(const [trips,id] of [[1,'shop'],[3,'bench'],[5,'shop']]){
    walk.trips=trips;
    assert.ok(beginVisit(walk));
    assert.equal(walk.visit.route.id,id);
  }
});

test('visits follow an L-shaped sidewalk and never shortcut across a gap',()=>{
  const [route]=planVisits(start,[target],corner);
  assert.equal(route.id,target.id);
  assert.ok(route.points.length>=3);
  for(const [i,a] of route.points.slice(0,-1).entries()){
    const b=route.points[i+1];
    for(let k=0;k<=100;k++)assert.ok(corner(a.x+(b.x-a.x)*k/100,a.z+(b.z-a.z)*k/100));
  }
  assert.deepEqual(planVisits(start,[target],(x,z)=>corner(x,z)&&(x<2||x>2.45)),[]);
  assert.deepEqual(planVisits(start,[target],corner,()=>false),[]);
  assert.deepEqual(planVisits(start,[{...target,dx:1}],corner),[]);
});

test('a visitor stops for a blocked approach, faces the destination, returns and waits for traffic',()=>{
  const walk={x:0,z:-5,dx:0,dz:1,along:-5,dir:1,span:10,wait:0,trips:0};
  attachVisits(walk,[target],corner);
  for(let i=0;i<500;i++)stepCrossing(walk,dt,true,[{x:2,z:0,radius:1}]);
  assert.equal(walk.moving,false);
  assert.equal(walk.trips,1);
  assert.ok(walk.visit && walk.visit.x<1.2);
  for(let i=0;i<2400&&!walk.arrivals;i++)stepCrossing(walk,dt,false);
  assert.equal(walk.arrivals,1);
  assert.equal(walk.visit.yaw,walk.visit.route.yaw);
  assert.equal(walk.visit.walking,false);
  for(let i=0;i<1500;i++)stepCrossing(walk,dt,false);
  assert.equal(walk.visit,null);
  assert.equal(walk.along,5);
  assert.equal(walk.moving,false);
  stepCrossing(walk,dt,true);
  assert.ok(walk.along<5);
});

test('a rotated frontage attracts a walker once per lap while an unreachable one is skipped',()=>{
  const [shop]=frontageTargets([{id:'shop',rotation:Math.PI/2,x:-9,z:0,depth:8}]);
  assert.equal(shop.x,-5);
  const walk={x:0,z:0,span:20,dx:0,dz:1};
  const person={slot:0,bin:0,active:true,phase:0};
  populateSidewalk(walk,[person]);
  assert.deepEqual(sidewalkStops(walk,[shop],sidewalkPose,()=>false),[]);
  walk.stops=sidewalkStops(walk,[shop],sidewalkPose,()=>true);
  assert.equal(walk.stops.length,1);
  for(let frame=0;frame<60*20;frame++)stepSidewalk(walk,dt,[]);
  assert.equal(person.arrivals,1);
  assert.ok(person.speed>1);
  for(let frame=0;frame<60*40;frame++)stepSidewalk(walk,dt,[]);
  assert.equal(person.arrivals,2);
});
