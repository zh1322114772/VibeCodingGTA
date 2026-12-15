import {beginVisit,stepVisit,planVisits} from './pedestrian-destinations.mjs';
import {sidewalkPath} from './sidewalk-path.mjs';

/** Crossing axes are in scene coordinates. Walkers start on the pavement. */
export function planCrossingWalks(crossings, roads, toScene, halfWidth, clear, limit = 3, spacing = 85) {
  const byId = new Map(roads.map(road => [road.id, road]));
  const result = [];
  for (const site of crossings) {
    const road = byId.get(site.roadId);
    if (!road?.sidewalk || road.bridge) continue;
    const { x, z } = toScene(site.x, site.z);
    if (result.some(w => Math.hypot(w.x - x, w.z - z) < spacing)) continue;
    const dx = -site.dz, dz = -site.dx;
    const span = 2 * (halfWidth(road) + Math.min(1.1, (road.sidewalkWidthM ?? 2.5) / 2));
    const steps = Math.ceil(span / .45);
    let safe = true;
    for (let i = 0; i <= steps; i++) {
      const offset = span * (i / steps - .5);
      if (!clear(x + dx * offset, z + dz * offset)) { safe = false; break; }
    }
    if (!safe) continue;
    const dir = result.length % 2 ? -1 : 1;
    result.push({ x, z, dx, dz, span, roadId: road.id, crossing: true,
      along: -dir * span / 2, dir, moving: false, wait: 1 + result.length * 2, trips: 0 });
    if (result.length === limit) break;
  }
  return result;
}

function curb(w,side){
  return {x:w.x+side*w.dx*w.span/2,z:w.z+side*w.dz*w.span/2};
}

// Select two different streets with a walkable corner and a real destination
// on the far bank. Only the active crossing participates in traffic yielding.
export function linkedWalks(candidates,occupied,targets,safe,accessible,limit=3){
  const result=[],pairs=[];
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const available=candidates.filter(w=>occupied.every(o=>distance(w,o)>10)
    && safeAt(w,1) && safeAt(w,-1));
  function safeAt(w,side){
    const p=curb(w,side);
    return safe(p.x,p.z);
  }
  for(const [i,a] of available.entries())for(let j=i+1;j<available.length;j++){
    const b=available[j];
    if(a.roadId===b.roadId||distance(a,b)>48)continue;
    for(const sa of [-1,1])for(const sb of [-1,1]){
      const start=curb(a,sa),end=curb(b,sb),length=distance(start,end);
      if(length>4&&length<=39)pairs.push({a,b,sa,sb,start,end,length});
    }
  }
  pairs.sort((a,b)=>a.length-b.length);
  const used=new Set();
  let attempts=0;
  for(const {a,b,sa,sb,start,end} of pairs){
    if(used.has(a)||used.has(b))continue;
    if(++attempts>24)break;
    const points=sidewalkPath(start,end,safe);
    if(!points)continue;
    const legs=[[a,sa],[b,sb]].map(([site,side])=>{
      const visits=[[],[]];
      visits[side>0?0:1]=planVisits(curb(site,-side),targets,safe,accessible);
      return {...site,side,visits,paths:[0,0],curbDir:0,lateral:0};
    });
    const destinations=legs.map(l=>l.visits.flat());
    if(!destinations.some(v=>v.length))continue;
    const first=destinations[1].length?0:1;
    const origin=legs[first];
    result.push({...origin,leg:first,legs,links:[points,[...points].reverse()],
      dir:origin.side,along:-origin.side*origin.span/2,wait:1+result.length*2,
      arrivals:0,transfers:0,safe});
    used.add(a);used.add(b);
    if(result.length>=limit)break;
  }
  return result;
}

// Ignore receding traffic. A slow or stopped car over the stripes still blocks entry.
export function canEnterCrossing(walk, position, yaw, speed) {
  const x = walk.x - position.x, z = walk.z - position.z;
  const along = x * walk.dx + z * walk.dz;
  const across = x * walk.dz - z * walk.dx;
  if (Math.abs(along) > walk.span / 2 + 1.5) return true;
  if (Math.abs(across) < 3.8) return false;
  const approach = (-Math.sin(yaw) * walk.dz + Math.cos(yaw) * walk.dx) * speed * Math.sign(across);
  return approach <= .1 || Math.abs(across) > 4.8 + approach * 1.6 + approach ** 2 / 16;
}

// At each end of a painted crossing choose a continuous strip of actual
// sidewalk. Walk out, pause and return before asking traffic for a gap.
export function connectCrossing(walk,safe){
  walk.paths=[-1,1].map(side=>{
    const x=walk.x+side*walk.dx*walk.span/2,z=walk.z+side*walk.dz*walk.span/2;
    let best=0;
    for(const dir of [side,-side]){
      for(let step=0;step<=18;step++){
        const offset=step*dir*.5;
        if(!safe(x-walk.dz*offset,z+walk.dx*offset))break;
        if(Math.abs(offset)>Math.abs(best))best=offset;
      }
    }
    return Math.abs(best)>=3?best:0;
  });
  walk.lateral=0;
  walk.curbDir=0;
}

export function stepCrossing(walk, dt, gapAvailable, blockers) {
  if(walk.visit){
    stepVisit(walk,dt,blockers);
    if(walk.visit?.atCurb){
      walk.leg=1-walk.leg;
      const {x,z,dx,dz,span,roadId,side,visits}=walk.legs[walk.leg];
      Object.assign(walk,{x,z,dx,dz,span,roadId,side,visits,along:side*span/2,
        dir:-side,visit:null,wait:.6});
      walk.transfers++;
    }
    return;
  }
  if(walk.curbDir){
    if(walk.wait>0){walk.wait=Math.max(0,walk.wait-dt);return;}
    const end=walk.paths[walk.along>0?1:0];
    const goal=walk.curbDir===1?end:0;
    const delta=goal-walk.lateral;
    walk.lateral+=Math.sign(delta)*Math.min(Math.abs(delta),1.3*dt);
    if(Math.abs(delta)<=1.3*dt){
      walk.lateral=goal;
      walk.curbDir=goal===0?0:-1;
      walk.wait=goal===0 ? .6 : 1.5;
    }
    return;
  }
  if (!walk.moving) {
    walk.wait = Math.max(0, walk.wait - dt);
    if (walk.wait || !gapAvailable) return;
    walk.moving = true;
  }
  walk.along += walk.dir * 1.55 * dt;
  if (walk.dir * walk.along < walk.span / 2) return;
  walk.along = walk.dir * walk.span / 2;
  walk.dir *= -1;
  walk.moving = false;
  walk.trips++;
  if(walk.links && Math.sign(walk.along)===walk.side){
    const points=walk.links[walk.leg];
    walk.visit={...points[0],route:{points,transfer:true},next:1,dir:1,walking:false,
      yaw:Math.atan2(walk.dx*walk.dir,walk.dz*walk.dir)};
    walk.wait=.3;
    return;
  }
  if(beginVisit(walk))return;
  walk.wait = 6 + walk.trips % 5;
  if(walk.paths?.[walk.along>0?1:0]){
    walk.curbDir=1;
    walk.wait=.3;
  }
}
