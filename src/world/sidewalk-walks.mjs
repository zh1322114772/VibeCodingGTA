import { ROAD_EDGES, worldToLegacy, isWorldLand } from './manifest.mjs';
import { roadHalfWidth } from './road-surface.mjs';

// Each batch moves along one sidewalk, turning around before junctions.
export function sidewalkWalks(nearJunction, clear) {
  const walks = [];
  for (const region of ['neon-mile','downtown','port-azure','palm-heights','redstone']) {
    const segments = [];
    for (const road of ROAD_EDGES) {
      if (road.from !== region || !road.sidewalk || road.bridge) continue;
      for (let i=1;i<road.points.length;i++) {
        const [x,z]=road.points[i-1], [bx,bz]=road.points[i];
        const length=Math.hypot(bx-x,bz-z);
        if (length<42) continue;
        segments.push({road,x,z,length,dx:(bx-x)/length,dz:(bz-z)/length});
      }
    }
    let count=0;
    for (const {road,x,z,length,dx,dz} of segments.sort((a,b)=>b.length-a.length)) {
      const span=Math.min(72,length-18);
      const side=(roadHalfWidth(road)+(road.sidewalkWidthM??2.5)*.5)*(count%2?1:-1);
      const cx=x+dx*length/2-dz*side, cz=z+dz*length/2+dx*side;
      const center=worldToLegacy(cx,cz);
      if (walks.some(w=>Math.hypot(w.x-center.x,w.z-center.z)<65)) continue;
      let valid=true;
      for(let i=0;i<=Math.ceil(span);i++){
        const offset=span*(i/Math.ceil(span)-.5);
        const wx=cx+dx*offset,wz=cz+dz*offset;
        if(!isWorldLand(wx,wz)||nearJunction(road,wx,wz)||!clear(center.x+dx*offset,center.z-dz*offset)){
          valid=false;
          break;
        }
      }
      if(!valid) continue;
      walks.push({...center,dx,dz:-dz,span,region});
      if(++count===4) break;
    }
  }
  return walks;
}
