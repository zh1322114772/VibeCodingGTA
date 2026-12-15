import { ROAD_EDGES, worldToLegacy, isWorldLand } from './manifest.mjs';
import { roadHalfWidth } from './road-surface.mjs';

import { corridorScore } from './pedestrian-destinations.mjs';

const radius = .43;
const arc = Math.PI*radius;

// Two lanes joined by semicircles keep opposing walkers apart through the
// turn. Station is measured in metres including the length of both caps.
export function sidewalkPose(walk, station, out = {}) {
  const straight=walk.span-2*radius, half=straight+arc;
  const dir=station<half ? 1 : -1;
  const d=dir===1 ? station : station-half;
  const angle=Math.max(0,d-straight)/radius;
  const lateral=dir*radius*Math.cos(angle);
  const along=dir*(Math.min(d,straight)-straight/2+radius*Math.sin(angle));
  out.x=walk.x+walk.dx*along-walk.dz*lateral;
  out.z=walk.z+walk.dz*along+walk.dx*lateral;
  out.yawTarget=Math.atan2(-dir*walk.dx,-dir*walk.dz)+angle;
  return out;
}

export function stepSidewalk(walk,dt,obstacles){
  const {people,length}=walk;
  // Decide from the previous frame so the last follower sees the same
  // headway as the others, including across the loop boundary.
  for(let i=0;i<people.length;i++){
    const p=people[i];
    let free=length;
    if(people.length>1){
      const lead=people[(i+1)%people.length];
      free=(lead.station-p.station+length)%length;
    }
    let speed=Math.min(p.cruise,Math.max(0,(free-1.18)*1.7));
    p.waitReason=speed<p.cruise?'queue':null;
    if(p.active && obstacles){
      sidewalkPose(walk,(p.station+.28)%length,p.ahead);
      for(const obstacle of obstacles){
        const dx=obstacle.x-p.x,dz=obstacle.z-p.z;
        if(Math.abs(dx)>obstacle.radius+1.3 || Math.abs(dz)>obstacle.radius+1.3)continue;
        const dist=Math.hypot(dx,dz);
        if(Math.hypot(obstacle.x-p.ahead.x,obstacle.z-p.ahead.z)>=dist)continue;
        const limit=Math.max(0,(dist-obstacle.radius)*2);
        if(limit<speed){speed=limit;p.waitReason=obstacle.reason;}
      }
    }
    // Inactive slots still follow the same queue so returning walkers
    // cannot reappear inside an active walker.
    p.speed=Math.min(speed,p.speed+dt*2);
    if(p.dwell>0){
      p.dwell=Math.max(0,p.dwell-dt);
      p.speed=0;
      p.waitReason='visit';
    }
  }
  for(const p of people){
    const stop=walk.stops?.[p.stopIndex];
    const remaining=stop ? (stop.station-p.station+length)%length : Infinity;
    if(p.speed>0 && remaining>1e-8 && remaining<=p.speed*dt){
      p.station=stop.station;
      p.dwell=1.8+(p.slot%4)*.55;
      p.speed=0;
      p.waitReason='visit';
      p.arrivals++;
    }else p.station=(p.station+p.speed*dt)%length;
    sidewalkPose(walk,p.station,p);
    p.gait+=p.speed*dt*4.3;
    if(p.waitReason==='visit'){
      p.yawTarget=stop.yaw;
      if(!p.dwell)p.stopIndex=(p.stopIndex+1)%walk.stops.length;
    }
  }
}

export function populateSidewalk(walk,people){
  walk.length=2*(walk.span-2*radius+arc);
  walk.people=people;
  people.forEach((p,i)=>{
    p.station=walk.length*i/people.length;
    p.speed=p.cruise=1.12+.07*((p.bin+i)%5);
    p.gait=p.phase;
    p.ahead={};
    p.arrivals=0;
    p.dwell=0;
    p.stopIndex=0;
    sidewalkPose(walk,p.station,p);
  });
}

export function sidewalkWalks(nearJunction, clear, supported=()=>true, targets=[]) {
  const score=corridorScore(targets);
  const walks = [];
  for (const region of ['neon-mile','downtown','port-azure','palm-heights','redstone','starfish-key','west-cape','westbrook']) {
    const segments = [];
    for (const road of ROAD_EDGES) {
      if (road.from !== region || (!road.sidewalk && !road.id.startsWith('local-westbrook-')) || road.bridge) continue;
      for (let i=1;i<road.points.length;i++) {
        const [x,z]=road.points[i-1], [bx,bz]=road.points[i];
        const length=Math.hypot(bx-x,bz-z);
        if (length<26) continue;
        const dx=(bx-x)/length,dz=(bz-z)/length;
        const end=Math.floor(Math.min(72,length-6));
        for(const sign of [-1,1]){
          const side=(roadHalfWidth(road)+1.15)*sign;
          const cx=x+dx*length/2-dz*side,cz=z+dz*length/2+dx*side;
          const center=worldToLegacy(cx,cz);
          segments.push({road,cx,cz,center,end,dx,dz,length,score:score(center,dx,-dz,end/2-2)});
        }
      }
    }
    let count=0;
    segments.sort((a,b)=>b.score-a.score||b.length-a.length);
    for (const {road,cx,cz,center,end,dx,dz} of segments) {
      if (walks.some(w=>Math.hypot(w.x-center.x,w.z-center.z)<65)) continue;
      // Keep the longest clear run. Checking only the centre line misses
      // trees, cut sidewalk corners and poles in a walking lane.
      let start=null,best=0,mid=0;
      for(let i=0;i<=end*2;i++){
        const offset=(i-end)*.5;
        const wx=cx+dx*offset,wz=cz+dz*offset;
        const valid=isWorldLand(wx,wz)&&!nearJunction(road,wx,wz)&&[-radius,0,radius].every(lane=>{
          const x=center.x+dx*offset+dz*lane,z=center.z-dz*offset+dx*lane;
          return supported(x,z)&&clear(x,z);
        });
        if(!valid){start=null;continue;}
        start??=offset;
        if(offset-start>best){best=offset-start;mid=(start+offset)/2;}
      }
      if(best<19)continue;
      walks.push({x:center.x+dx*mid,z:center.z-dz*mid,dx,dz:-dz,span:best-1,region,roadId:road.id});
      if(++count===4) break;
    }
  }
  return walks;
}
