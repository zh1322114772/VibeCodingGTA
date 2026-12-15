import test from 'node:test';
import assert from 'node:assert/strict';
import {planVisits,frontageTargets,attachVisits,sidewalkStops,corridorScore,beginVisit} from '../src/world/pedestrian-destinations.mjs';
import {stepCrossing} from '../src/world/crossing-walks.mjs';
import {stepSidewalk,populateSidewalk,sidewalkPose} from '../src/world/sidewalk-walks.mjs';

const start={x:0,z:0};
const target={id:'tea-room',x:9,z:9,dx:-1,dz:0};
const corner=(x,z)=>(x>=0&&x<=7&&Math.abs(z)<1)||(x>=5&&x<=7&&z<=10&&z>=0);
const dt=1/60;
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
