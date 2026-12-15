import { REGIONS, ROAD_EDGES, legacyToWorld } from './manifest.mjs';

// Local streets own their immediate frontage. Do not extend their district
// along a through highway or use the nearest town for a street in another one.
const cells=new Map(), reach=32;
const cell=value=>Math.floor(value/64);
const key=(x,z)=>x*65536+z;
for(const road of ROAD_EDGES){
  if(road.kind!=='local'||road.bridge||road.from!==road.to)continue;
  const region=REGIONS.find(r=>r.id===road.from);
  if(!region)continue;
  for(let i=1;i<road.points.length;i++){
    const [x,z]=road.points[i-1],[bx,bz]=road.points[i];
    const dx=bx-x,dz=bz-z,len2=dx*dx+dz*dz;
    if(!len2)continue;
    const segment={x,z,dx,dz,len2,region};
    for(let u=cell(Math.min(x,bx)-reach);u<=cell(Math.max(x,bx)+reach);u++)
      for(let v=cell(Math.min(z,bz)-reach);v<=cell(Math.max(z,bz)+reach);v++){
        const k=key(u,v);
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(segment);
      }
  }
}

export function streetRegionAt({x,z}){
  let best=reach*reach,region=null;
  for(const s of cells.get(key(cell(x),cell(z)))??[]){
    const a=x-s.x,b=z-s.z;
    const t=Math.max(0,Math.min(1,(a*s.dx+b*s.dz)/s.len2));
    const d=(a-t*s.dx)**2+(b-t*s.dz)**2;
    if(d<best){region=s.region;best=d;}
  }
  return region;
}

export function getRegionLabelAtLegacyPosition(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '';
  const world = legacyToWorld(x, z);
  const street=streetRegionAt(world);
  if(street)return street.name.toUpperCase();
  const nearest = REGIONS.reduce((best, region) => {
    const distance = Math.hypot(region.center[0] - world.x, region.center[1] - world.z);
    return distance < best.distance ? { name: region.name, distance } : best;
  }, { name: REGIONS[0].name, distance: Infinity });
  return nearest.name.toUpperCase();
}
