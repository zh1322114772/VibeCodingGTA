import {legalTrafficExits} from './local-traffic.mjs';

const shiftLength=24;
const inner=1.6, outer=5.2;

export function supportsPassing(s){
  return s.laneCount>=4 && s.pavedWidthM>=13 && !s.bridge && !s.roundaboutId;
}

// The centreline still owns route distance. Store immutable transitions so
// the existing contact rollback can restore a route with a shallow copy.
export function lanePose(route){
  const lane=route.lane;
  if(!lane)return {offset:inner,angle:0};
  const t=Math.min(1,Math.max(0,(route.distance-lane.start)/shiftLength));
  const delta=lane.returning ? inner-outer : outer-inner;
  return {offset:(lane.returning?outer:inner)+delta*t*t*(3-2*t),
    angle:Math.atan(delta*6*t*(1-t)/shiftLength)};
}

function clearLane(car,peers,player,walkers,returning){
  const {from,to,segment}=car.route;
  const dx=(to.x-from.x)/segment.length,dz=(to.z-from.z)/segment.length;
  const p=car.g.position;
  const shift=(returning?inner:outer)-lanePose(car.route).offset;
  function conflict(q,speed,reserved=false){
    if(Math.abs(q.y-p.y)>3)return false;
    const x=q.x-p.x,z=q.z-p.z;
    const side=x*dz+z*dx;
    if(!reserved && Math.abs(side-shift)>2.65)return false;
    const ahead=x*dx-z*dz;
    const closing=car.currentSpeed-speed;
    return ahead>=-10+Math.min(0,closing*2) && ahead<=12+Math.max(0,closing*2);
  }
  if(player&&conflict(player,(player.vx??0)*dx-(player.vz??0)*dz))return false;
  for(const w of walkers)if(conflict(w.p.group.position,0))return false;
  for(const v of peers){
    if(v===car)continue;
    const r=v.route;
    const reserved=r.lane && r.segment===segment && r.from===from && r.distance-r.lane.start<shiftLength;
    const speed=v.currentSpeed*(-Math.sin(v.g.rotation.y)*dx+Math.cos(v.g.rotation.y)*dz);
    if(conflict(v.g.position,speed,reserved))return false;
  }
  return true;
}

export function planLane(car,peers,player,walkers){
  const r=car.route,s=r.segment;
  car.mergeLimit=null;
  if(!r.lane && (!supportsPassing(s)||r.responsePlan))return;
  const left=s.length-r.distance;
  if(r.lane){
    if(r.distance-r.lane.start<shiftLength)return;
    if(r.lane.returning){
      r.lane=null;
      r.passes=(r.passes??0)+1;
      return;
    }
    const lead=peers.find(v=>v.route.id===r.lane.lead && v.route.segment===s && v.route.from===r.from);
    if((!lead || r.distance-lead.route.distance>12 || left<90) && clearLane(car,peers,player,walkers,true)){
      r.lane={start:r.distance,returning:true};
    }else car.mergeLimit=left-shiftLength-20;
    return;
  }
  if(r.distance<24||left<145||car.currentSpeed<5||car.stoppingAtSignal||car.yieldingAtJunction)return;
  let lead,nearest=43;
  for(const v of peers){
    const other=v.route;
    if(other.segment!==s||other.from!==r.from||other.lane)continue;
    const gap=other.distance-r.distance;
    if(gap>0&&gap<nearest){lead=v;nearest=gap;}
  }
  if(!lead||lead.stoppingAtSignal||lead.yieldingAtJunction||lead.waitReason||
    car.currentSpeed-lead.currentSpeed<2 || nearest<14+shiftLength*(1-lead.currentSpeed/car.currentSpeed))return;
  if(clearLane(car,peers,player,walkers,false))r.lane={start:r.distance,lead:lead.route.id,returning:false};
}

// Avoid entering a jammed exit. Keep the deterministic turn unless its first
// metres are occupied and a legal alternative is open. Never reroute patrols.
export function chooseClearExit(route,peers){
  route.diversion=null;
  if(route.responsePlan||route.to.edges.length<3||route.segment.length-route.distance>34)return false;
  const exits=legalTrafficExits(route.segment,route.to,route.localOnly);
  if(!exits.length)return false;
  const wanted=exits[(route.id+route.turns)%exits.length];
  const blocked=edge=>peers.some(v=>v.route.segment===edge && v.route.from===route.to &&
    v.route.distance<12 && v.currentSpeed<1);
  if(!blocked(wanted))return false;
  route.diversion=exits.find(edge=>!blocked(edge))??null;
  return !route.diversion && route.segment.length-route.distance>=6.5;
}
