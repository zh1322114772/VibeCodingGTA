import { createRoadCorridorIndex, isRoadCorridorClear } from './road-surface.mjs';

// Work in road graph coordinates. Prefer the existing side, a short setback
// and the nearest open verge. Skew junctions sometimes need the other side.
const candidates=[];
for(let along=5;along<=19;along++) {
  for(let side=4;side<=17;side+=.5) {
    for(const sign of [1,-1]) {
      candidates.push({along,side:sign*side,cost:side*2+Math.abs(along-8)+(sign<0 ? 6 : 0)});
    }
  }
}
candidates.sort((a,b)=>a.cost-b.cost);

export function planTrafficSignalSites(controls,roads) {
  const index=createRoadCorridorIndex(roads);
  const sites=[];
  for(const control of controls) for(const approach of control.approaches) {
    const {x:dx,z:dz}=approach.outward;
    if(Math.hypot(dx,dz)<1e-6) continue;
    // Skip a support if a future junction has no clear site. The control
    // and its timing remain part of the original simulation plan.
    for(const {along,side} of candidates) {
      const x=control.x+along*dx-side*dz, z=control.z+along*dz+side*dx;
      if(!isRoadCorridorClear(roads,x,z,.45,index)) continue;
      if(sites.some(p=>(p.x-x)**2+(p.z-z)**2<1.5**2)) continue;
      sites.push({control,approach,x,z});
      break;
    }
  }
  return sites;
}
