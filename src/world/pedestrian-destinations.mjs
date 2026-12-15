import {sidewalkPath} from './sidewalk-path.mjs';

const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
const step=.75;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Map the front of each parcel to its actual local-space facade, including
// rotated buildings. Walkers visit the pavement outside, not the interior.
export function frontageTargets(parcels){
  return parcels.map(({id,x,z,rotation,depth})=>{
    const dx=Math.sin(rotation),dz=Math.cos(rotation);
    return {id,x:x+dx*depth/2,z:z+dz*depth/2,dx,dz};
  });
}

function clearLine(a,b,safe){
  const count=Math.ceil(distance(a,b)/.24);
  for(let i=1;i<count;i++){
    if(!safe(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count))return false;
  }
  return true;
}

function stopCost(p,target){
  const dx=p.x-target.x,dz=p.z-target.z;
  if(target.bench){
    const d=Math.hypot(dx,dz);
    return d<=2.8 ? d : Infinity;
  }
  const outward=dx*target.dx+dz*target.dz;
  const sideways=Math.abs(dx*target.dz-dz*target.dx);
  return outward>=0 && outward<=11 && sideways<=2.5 ? sideways*2+outward : Infinity;
}

// Rank potential walking corridors before the more expensive terrain and
// obstacle checks. The final stop still has to fit the clear part of a lane.
export function corridorScore(targets){
  const cells=new Map();
  const key=(x,z)=>Math.floor(x/48)+','+Math.floor(z/48);
  for(const t of targets){
    const k=key(t.x,t.z);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(t);
  }
  return ({x,z},dx,dz,half)=>{
    let count=0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const cell=cells.get(key(x+i*48,z+j*48));
      if(!cell)continue;
      for(const t of cell){
        const along=Math.max(-half,Math.min(half,(t.x-x)*dx+(t.z-z)*dz));
        if(Number.isFinite(stopCost({x:x+dx*along,z:z+dz*along},t)))count++;
      }
    }
    return count;
  };
}

// Pick the lane nearest each frontage, away from the turnarounds.
export function sidewalkStops(walk,targets,pose,accessible){
  const stops=[];
  const point={};
  for(const target of targets){
    if(distance(walk,target)>walk.span/2+12)continue;
    let score=Infinity,best;
    for(let station=0;station<walk.length;station+=.5){
      const offset=station%(walk.length/2);
      if(offset<2||offset>walk.span-3)continue;
      pose(walk,station,point);
      const cost=stopCost(point,target);
      if(cost>=score||!accessible(point,target))continue;
      score=cost;
      best={id:target.id,station,yaw:Math.atan2(point.x-target.x,point.z-target.z)};
    }
    if(best)stops.push(best);
  }
  return stops.sort((a,b)=>a.station-b.station);
}

// A bounded flood from the curb follows connected sidewalk triangles. A
// node alone cannot establish access across a street or through a planter.
export function planVisits(start,targets,safe,accessible=()=>true){
  if(!safe(start.x,start.z))return [];
  const nearby=targets.filter(t=>distance(start,t)<58);
  if(!nearby.length)return [];
  const root={...start,i:0,j:0,previous:null,length:0};
  const queue=[root],seen=new Set([0]),blocked=new Set();
  for(let k=0;k<queue.length && queue.length<320;k++){
    const p=queue[k];
    for(const [di,dj] of directions){
      const i=p.i+di,j=p.j+dj,key=i*256+j;
      if(seen.has(key)||blocked.has(key))continue;
      const x=start.x+i*step,z=start.z+j*step;
      if(Math.abs(i)>60||Math.abs(j)>60||!safe(x,z)){blocked.add(key);continue;}
      const q={i,j,x,z,previous:p,length:p.length+step*Math.hypot(di,dj)};
      if(q.length>52||!clearLine(p,q,safe))continue;
      seen.add(key);
      queue.push(q);
    }
  }
  const visits=[];
  for(const target of nearby){
    let best=null,score=Infinity;
    for(const p of queue){
      const cost=stopCost(p,target);
      if(cost<score&&accessible(p,target)){score=cost;best=p;}
    }
    if(!best||distance(root,best)<4)continue;
    const nodes=[];
    for(let p=best;p;p=p.previous)nodes.push({x:p.x,z:p.z});
    nodes.reverse();
    // Remove staircase bends only if the full shortcut is walkable.
    const points=[nodes[0]];
    for(let i=0;i<nodes.length-1;){
      let end=nodes.length-1;
      while(end>i+1&&!clearLine(nodes[i],nodes[end],safe))end--;
      points.push(nodes[end]);
      i=end;
    }
    const length=points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0);
    visits.push({id:target.id,points,length,yaw:Math.atan2(best.x-target.x,best.z-target.z)});
  }
  const chosen=[];
  for(const visit of visits.sort((a,b)=>a.length-b.length)){
    if(chosen.every(v=>distance(v.points.at(-1),visit.points.at(-1))>4))chosen.push(visit);
    if(chosen.length===3)break;
  }
  return chosen;
}

export function attachVisits(walk,targets,safe,accessible){
  walk.visits=[-1,1].map(side=>planVisits({
    x:walk.x+side*walk.dx*walk.span/2,z:walk.z+side*walk.dz*walk.span/2,
  },targets,safe,accessible));
  walk.arrivals=0;
}

export function beginVisit(walk){
  const options=walk.visits?.[walk.along>0?1:0];
  if(!options?.length)return false;
  const route=options[Math.floor((walk.trips-1)/(walk.links?4:2))%options.length];
  const {x,z}=route.points[0];
  walk.visit={route,x,z,next:1,dir:1,yaw:Math.atan2(walk.dx*walk.dir,walk.dz*walk.dir),walking:false};
  walk.wait=.3;
  return true;
}

export function stepVisit(walk,dt,blockers){
  const v=walk.visit;
  v.walking=false;
  if(walk.wait>0){walk.wait=Math.max(0,walk.wait-dt);return;}
  const goal=v.detour?.[0]??v.route.points[v.next];
  const remaining=distance(v,goal),fraction=Math.min(1,dt*1.3/remaining);
  const x=v.x+(goal.x-v.x)*fraction,z=v.z+(goal.z-v.z)*fraction;
  v.yaw=Math.atan2(v.x-goal.x,v.z-goal.z);
  if(blockers?.some(b=>Math.hypot(b.x-x,b.z-z)<b.radius && Math.hypot(b.x-x,b.z-z)<distance(v,b))){
    v.blocked=(v.blocked??0)+dt;
    if(walk.safe && v.blocked>=1){
      v.blocked=0;
      const safe=(x,z)=>walk.safe(x,z)&&blockers.every(b=>Math.hypot(b.x-x,b.z-z)>=b.radius);
      // A blocked bend may itself be the waypoint. Rejoin one bend later
      // only if the entire replacement path is on clear pavement.
      for(const index of [v.next,v.next+v.dir]){
        const waypoint=v.route.points[index];
        if(!waypoint)break;
        const path=sidewalkPath(v,waypoint,safe,150);
        if(!path || path.length<2)continue;
        v.next=index;
        v.detour=path.slice(1,-1);
        walk.detours=(walk.detours??0)+1;
        break;
      }
    }
    return;
  }
  v.blocked=0;
  v.walking=true;
  v.x=x;v.z=z;
  if(fraction<1)return;
  if(v.detour?.length){v.detour.shift();return;}
  if(v.route.transfer && v.next===v.route.points.length-1){v.atCurb=true;return;}
  if(v.next===0){
    walk.visit=null;
    walk.wait=.6;
  }else if(v.next===v.route.points.length-1){
    v.yaw=v.route.yaw;
    v.walking=false;
    v.dir=-1;
    v.next--;
    walk.arrivals++;
    walk.wait=2+walk.arrivals%4;
  }else v.next+=v.dir;
}
