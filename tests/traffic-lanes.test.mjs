import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceLocalTraffic,createLocalTrafficState,sampleLocalTrafficPose,shouldYieldAtJunction} from '../src/world/local-traffic.mjs';
import {chooseClearExit,lanePose,planLane} from '../src/world/traffic-lanes.mjs';
import {trafficPace} from '../src/world/traffic-pace.mjs';

function road(){
  const a={x:0,z:0,edges:[]},b={x:600,z:0,edges:[]};
  const s={a,b,length:600,speedLimitKph:100,pavedWidthM:14.4,laneCount:4};
  a.edges.push(s);b.edges.push(s);
  return s;
}
function position(v){
  const {offset,angle}=lanePose(v.route);
  const p=sampleLocalTrafficPose(v.route,offset);
  v.g={position:{x:p.x,y:0,z:-p.z},rotation:{y:Math.atan2(-p.dx,p.dz)-angle}};
}
function car(segment,id,x,speed){
  const v={route:createLocalTrafficState(segment,x/segment.length,id),speed,currentSpeed:speed};
  position(v);
  return v;
}

test('a faster driver passes without contact and rejoins on a straight',()=>{
  const s=road(),fast=car(s,0,40,20),slow=car(s,1,105,13);
  let max=0;
  for(let i=0;i<900;i++){
    for(const v of [fast,slow]){
      planLane(v,[fast,slow],null,[]);
      v.currentSpeed=trafficPace(v,[fast,slow],[],null,[],1/60);
      const old=v.g.position;
      advanceLocalTraffic(v.route,v.currentSpeed/60);
      position(v);
      assert.ok(Math.abs(old.z-v.g.position.z)<.08);
    }
    max=Math.max(max,fast.g.position.z);
    if(Math.abs(fast.g.position.x-slow.g.position.x)<6)assert.ok(fast.g.position.z-slow.g.position.z>3);
  }
  assert.equal(max,5.2);
  assert.equal(fast.route.passes,1);
  assert.equal(fast.g.position.z,1.6);
});

test('reject narrow roads, junctions, signals, reserved lanes and fast rear approaches',()=>{
  const s=road(),v=car(s,1,100,15),lead=car(s,2,135,10),rear=car(s,3,80,25);
  const attempt=(extra=[],player=null)=>planLane(v,[v,lead,...extra],player,[]);
  for(const patch of [{bridge:true},{laneCount:2},{pavedWidthM:11},{roundaboutId:'circle'}]){
    const old={...s};Object.assign(s,patch);attempt();assert.ok(!v.route.lane);
    Object.assign(s,old);s.bridge=false;s.roundaboutId=null;
  }
  lead.stoppingAtSignal=true;attempt();assert.ok(!v.route.lane);lead.stoppingAtSignal=false;
  attempt([],{x:104,z:5,y:0});assert.ok(!v.route.lane);
  rear.route.lane={start:44};position(rear);attempt([rear]);assert.ok(!v.route.lane);
  rear.route.lane={start:80};position(rear);attempt([rear]);assert.ok(!v.route.lane);
  v.route.distance=490;lead.route.distance=525;attempt();assert.ok(!v.route.lane);
  v.route.distance=100;lead.route.distance=135;attempt();assert.ok(v.route.lane);
});

test('a blocked return stops before the junction and resumes after clearance',()=>{
  const s=road(),v=car(s,1,556,0),peer=car(s,2,555,0);
  v.speed=18;
  v.route.lane={start:400,lead:2};position(v);
  planLane(v,[peer],null,[]);
  assert.equal(trafficPace(v,[peer],[],null,[],.1),0);
  assert.equal(v.waitReason,'merge');
  planLane(v,[],null,[]);
  assert.ok(v.route.lane.returning);
  assert.ok(trafficPace(v,[],[],null,[],.1)>0);
});

test('avoid stopped exits, wait if all are blocked and preserve planned responses',()=>{
  const s=road(),a=road(),b=road();
  a.a=b.a=s.b;s.b.edges=[s,a,b];
  const v=car(s,0,590,4),one=car(a,1,6,0),two=car(b,2,8,0);
  assert.ok(chooseClearExit(v.route,[one,two]));
  v.route.responsePlan={next:()=>a};
  chooseClearExit(v.route,[one]);assert.equal(v.route.diversion,null);
  delete v.route.responsePlan;
  chooseClearExit(v.route,[one]);assert.equal(v.route.diversion,b);
  assert.ok(shouldYieldAtJunction(v.route,[one.route]));
  one.route.distance=8;
  assert.equal(shouldYieldAtJunction(v.route,[one.route]),false);
  assert.ok(shouldYieldAtJunction(v.route,[two.route]));
  advanceLocalTraffic(v.route,11);
  assert.equal(v.route.segment,b);assert.equal(v.route.diversions,1);
  assert.equal(v.route.turns,1);
});

test('highway traffic can stop before a full junction and move when an exit clears',()=>{
  const s=road(),a=road(),b=road();
  a.a=b.a=s.b;s.b.edges=[s,a,b];
  const v=car(s,0,540,20),one=car(a,1,8,0),two=car(b,2,9,0);
  for(let i=0;i<480;i++){
    v.blockedExit=chooseClearExit(v.route,[one,two]);
    v.currentSpeed=trafficPace(v,[],[],null,[],1/60);
    advanceLocalTraffic(v.route,v.currentSpeed/60);
    position(v);
  }
  assert.equal(v.waitReason,'congestion');
  assert.ok(v.route.distance<=593.01&&v.route.distance>592);
  v.blockedExit=chooseClearExit(v.route,[one]);
  assert.equal(v.route.diversion,b);
  assert.ok(trafficPace(v,[],[],null,[],.1)>v.currentSpeed);
});
