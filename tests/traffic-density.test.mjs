import {ROAD_EDGES} from '../src/world/manifest.mjs';
import {createLocalTrafficGraph,createLocalTrafficState,advanceLocalTraffic,sampleLocalTrafficPose} from '../src/world/local-traffic.mjs';
import {createTrafficSignalPlan,trafficNodeKey} from '../src/world/intersection-controls.mjs';
import {createCrosswalksForPrefixes} from '../src/world/crosswalks.mjs';
import {checkSignal,planTrafficSpeed,createTrafficNeighborhood,createSignalStopOffsets} from '../src/world/traffic-pace.mjs';
import {lanePose} from '../src/world/traffic-lanes.mjs';
import {vehicleBodiesOverlap} from '../src/gameplay/vehicle-contact.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const regionIds=['downtown','neon-mile','port-azure','westbrook'];
const graph=createLocalTrafficGraph(ROAD_EDGES.filter(e=>regionIds.includes(e.from)));
const signals=new Map(createTrafficSignalPlan(ROAD_EDGES,{regionIds}).map(c=>[c.key,c]));
const offsets=createSignalStopOffsets([...createCrosswalksForPrefixes(ROAD_EDGES,regionIds.map(r=>'local-'+r+'-')).values()].flat());
const nodes=[...graph.nodes.values()].filter(n=>n.edges.length===4&&signals.has(trafficNodeKey(n))&&n.edges.every(s=>!s.bridge&&!s.roundaboutId&&s.length>38));

function position(v){
  const {offset,angle}=lanePose(v.route);
  const p=sampleLocalTrafficPose(v.route,offset);
  v.g.position.x=p.x;
  v.g.position.z=-p.z;
  v.g.rotation.y=Math.atan2(-p.dx,p.dz)-angle;
  Object.assign(v.body,v.g.position,{yaw:v.g.rotation.y});
}
function vehicle(route,speed){
  const widths=[1,1.12,.9,1.08],lengths=[1,.88,1.25,1.18],index=route.id%4;
  const car={route,speed,currentSpeed:0,g:{position:{y:0},rotation:{}},
    body:{halfWidth:1.06*widths[index],halfLength:2.05*lengths[index],height:1.55}};
  position(car);
  return car;
}
// Start three vehicles per arm. Rotate the deterministic exit IDs and
// signal clock. The last six trials start with queues already in motion.
function junction(n,phase){
  const cars=[];
  for(const segment of n.edges){
    for(let i=0;i<3;i++){
      const r=createLocalTrafficState(segment,0,cars.length+phase);
      r.to=n;r.from=segment.a===n?segment.b:segment.a;
      r.distance=segment.length-(phase>=3?22:19)-i*8;
      const v=vehicle(r,20);
      v.currentSpeed=phase>=3?Math.min(6,segment.speedLimitKph*.2):0;
      cars.push(v);
    }
  }
  return cars;
}

function simulate(cars,phase,finish,seconds){
  const hood=createTrafficNeighborhood(),dt=1/30;
  let contacts=0,passes=0,first,redStops=new Set(),ticks=0;
  for(;ticks<seconds/dt&&cars.length;ticks++){
    const t=ticks*dt+phase*4;
    hood.rebuild(cars);
    for(const car of cars){
      const route=car.route,light=signals.get(trafficNodeKey(route.to));
      car.stoppingAtSignal=checkSignal(car,light,offsets,t);
      if(car.stoppingAtSignal&&car.currentSpeed<.1)redStops.add(route.id);
    }
    for(const car of cars){
      car.nextSpeed=planTrafficSpeed(car,hood.query(car.g.position),[],null,dt);
    }
    for(const v of cars){
      v.currentSpeed=v.nextSpeed;
      advanceLocalTraffic(v.route,v.currentSpeed*dt);
      position(v);
    }
    for(let i=0;i<cars.length;i++)for(let j=0;j<i;j++){
      const a=cars[i],b=cars[j];
      if(Math.abs(a.body.x-b.body.x)>7||Math.abs(a.body.z-b.body.z)>7)continue;
      if(vehicleBodiesOverlap(a.body,b.body)){
        contacts++;
        first??={time:t,ids:[a.route.id,b.route.id]};
      }
    }
    cars=cars.filter(v=>{
      if(!finish(v.route))return true;
      passes+=v.route.passes??0;
      return false;
    });
  }
  return {remaining:cars.length,contacts,passes,redStops:redStops.size,elapsed:ticks*dt,first};
}
const highway=graph.segments.filter(s=>s.laneCount>=4&&!s.bridge).sort((a,b)=>b.length-a.length)[0];
function platoon(){
  return Array.from({length:16},(_,i)=>{
    const route=createLocalTrafficState(highway,0,i);
    route.distance=30+i*31;
    const v=vehicle(route,[20,13,19,12][i%4]);
    v.currentSpeed=v.speed;
    position(v);
    return v;
  });
}

test('dense four-arm queues clear without vehicle overlap across signal timings',()=>{
  assert.ok(nodes.length>=4);
  assert.ok(nodes.some(n=>['westbrook-downtown-arterial','downtown-port-truck-route']
    .every(id=>n.edges.some(s=>s.roadId===id))));
  for(const n of nodes){
    let longest=0,redStops=0;
    for(let phase=0;phase<9;phase++){
      const result=simulate(junction(n,phase),phase,r=>r.turns>0&&r.distance>20,120);
      const label=trafficNodeKey(n)+' phase '+phase;
      assert.equal(result.contacts,0,label+' '+JSON.stringify(result.first));
      assert.equal(result.remaining,0,label+' queue still blocked');
      longest=Math.max(longest,result.elapsed);
      redStops+=result.redStops;
    }
    assert.ok(redStops>0);
    console.log({junction:trafficNodeKey(n),longest,redStops});
  }
});

test('a mixed-speed highway platoon passes the 1.5 km marker without contact',()=>{
  assert.ok(highway.length>1500);
  const result=simulate(platoon(),0,r=>r.distance>1500,140);
  assert.equal(result.remaining,0);
  assert.equal(result.contacts,0,JSON.stringify(result.first));
  assert.ok(result.passes>0);
  console.log({road:highway.roadId,passes:result.passes,elapsed:result.elapsed});
});
