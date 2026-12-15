import test from 'node:test';
import assert from 'node:assert/strict';
import { vehicleBodiesOverlap } from '../src/gameplay/vehicle-contact.mjs';
import { ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';
import { createLocalTrafficGraph, advanceLocalTraffic, sampleLocalTrafficPose } from '../src/world/local-traffic.mjs';
import { createTrafficNeighborhood, createSignalStopOffsets, trafficPace } from '../src/world/traffic-pace.mjs';
import { planCrossingWalks, canEnterCrossing, stepCrossing } from '../src/world/crossing-walks.mjs';

const make = (x, speed=10, z=0) => ({
  g:{position:{x,y:0,z},rotation:{y:-Math.PI/2}},
  currentSpeed:speed, speed:12, route:{distance:0,segment:{length:100,speedLimitKph:60}},
});
const dt=1/60;
const pace=(v,peers,walks=[])=>trafficPace(v,peers,walks,null,[],dt);

test('oncoming traffic yields before the actual City Hall turn and resumes on the ring',()=>{
  const {segments}=createLocalTrafficGraph(ROAD_EDGES);
  const segment=segments.find(s=>{
    const a=worldToLegacy(s.a.x,s.a.z);
    return s.roadId==='local-downtown-city-hall-crescent' && Math.hypot(a.x+37.366,a.z+61.274)<.01;
  });
  const car=make(0,8);
  car.speed=8;
  car.route={segment,from:segment.b,to:segment.a,id:29,distance:segment.length-10,turns:0};
  const player={x:-19.53,z:-78.88,y:.035,yaw:2.28,speed:14,halfWidth:1.375,
    vx:-14*Math.sin(2.28),vz:-14*Math.cos(2.28),halfLength:2.05,height:1.55};
  let yielded=false;
  for(let frame=0;frame<300;frame++){
    const pose=sampleLocalTrafficPose(car.route);
    const p=car.g.position={...worldToLegacy(pose.x,pose.z),y:.035};
    const yaw=car.g.rotation.y=Math.atan2(-pose.dx,pose.dz);
    assert.equal(vehicleBodiesOverlap({...p,yaw,halfLength:2.05,halfWidth:1.06,height:1.55},player,.06),false);
    const before={...car.route};
    car.currentSpeed=trafficPace(car,[],[],player,[],dt);
    assert.deepEqual(car.route,before);
    yielded ||= car.waitReason==='player-turn';
    advanceLocalTraffic(car.route,car.currentSpeed*dt);
    player.x+=player.vx*dt;
    player.z+=player.vz*dt;
  }
  assert.ok(yielded);
  assert.ok(car.route.turns>0);
  assert.equal(car.currentSpeed,8);
});

test('a straight crossing brakes and resumes after the sedan clears',()=>{
  const yaw=2.28, vx=-14*Math.sin(yaw), vz=-14*Math.cos(yaw);
  const body={halfWidth:1.06,halfLength:2.05,height:1.55,y:0};
  const player={...body,x:-34.5-vx,z:-66-vz,yaw,vx,vz,speed:14,halfWidth:1.375};
  const car=make(-37.08+7.6,8,-59.71+2.5);
  car.g.rotation.y=Math.atan2(7.6,2.5);
  car.speed=8;
  let yielded=false;
  for(let frame=0;frame<300;frame++){
    player.x+=vx*dt;
    player.z+=vz*dt;
    car.currentSpeed=trafficPace(car,[],[],player,[],dt);
    yielded ||= car.waitReason==='player-crossing';
    car.g.position.x-=Math.sin(car.g.rotation.y)*car.currentSpeed*dt;
    car.g.position.z-=Math.cos(car.g.rotation.y)*car.currentSpeed*dt;
    assert.equal(vehicleBodiesOverlap({...body,...car.g.position,yaw:car.g.rotation.y},player,.06),false);
  }
  assert.ok(yielded);
  assert.equal(car.currentSpeed,8);
});

test('crossing prediction ignores departing, parallel, elevated and distant arrivals',()=>{
  const approaching={x:10,z:14,y:0,vx:0,vz:-14,speed:14,halfWidth:1.4};
  const speed=player=>trafficPace(make(0),[],[],player,[],dt);
  assert.ok(speed(approaching)<10);
  for(const patch of [{vz:14},{vx:14,vz:0},{y:5},{z:40},{x:28},{x:-8}]){
    assert.ok(speed({...approaching,...patch})>10);
  }
});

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
  const unmarked={...v.route,from:v.route.to,to:{...v.route.from,edges:[{},{},{}]}};
  assert.equal(offset(unmarked),11);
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
