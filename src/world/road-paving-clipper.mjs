import { roadHalfWidth } from './road-surface.mjs';

const EPS = 1e-8;
const cell = n => Math.floor(n / 64);
function cells(points, visit) {
  const xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
  for(let x=cell(Math.min(...xs));x<=cell(Math.max(...xs));x++)
    for(let z=cell(Math.min(...zs));z<=cell(Math.max(...zs));z++)visit(x+':'+z);
}

function area(poly) {
  let sum=0;
  for(let i=2;i<poly.length;i++){
    const [x,z]=poly[0], a=poly[i-1], b=poly[i];
    sum+=(a[0]-x)*(b[1]-z)-(a[1]-z)*(b[0]-x);
  }
  return Math.abs(sum)/2;
}

// Subtract a convex, counterclockwise road footprint. Set aside the outside
// strip at each edge and carry only the inside portion to the next edge.
function subtract(poly, road) {
  const pieces=[];
  let remainder=poly;
  for(let i=0;i<road.length;i++){
    const a=road[i], b=road[(i+1)%road.length];
    const side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const inside=[], outside=[];
    for(let j=0;j<remainder.length;j++){
      const p=remainder[j], q=remainder[(j+1)%remainder.length];
      const d=side(p), e=side(q);
      if(d>=-EPS)inside.push(p);
      if(d<=EPS)outside.push(p);
      if((d>EPS && e < -EPS)||(d < -EPS && e>EPS)){
        const t=d/(d-e), cut=[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];
        inside.push(cut);
        outside.push(cut);
      }
    }
    if(area(inside)<EPS)return [poly];
    if(area(outside)>EPS)pieces.push(outside);
    remainder=inside;
  }
  return pieces;
}

// Clip the rendered surface only. Authored route nodes still meet at crossings.
// Segment rectangles and circumscribed end caps preserve both bends and dead ends.
export function createRoadPavingClipper(roads) {
  const index=new Map();
  function add(poly){
    const xs=poly.map(p=>p[0]), zs=poly.map(p=>p[1]);
    const cut={poly,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
    cells(poly,key=>{
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(cut);
    });
  }
  for(const road of roads){
    if(road.bridge)continue;
    const r=roadHalfWidth(road)+.04;
    const capRadius=r/Math.cos(Math.PI/16);
    for(let i=0;i<road.points.length;i++){
      const [x,z]=road.points[i];
      add(Array.from({length:16},(_,k)=>[x+capRadius*Math.cos(k*Math.PI/8),z+capRadius*Math.sin(k*Math.PI/8)]));
      if(!i)continue;
      const [ax,az]=road.points[i-1], length=Math.hypot(x-ax,z-az);
      if(length<EPS)continue;
      const u=(az-z)*r/length, v=(x-ax)*r/length;
      add([[ax-u,az-v],[x-u,z-v],[x+u,z+v],[ax+u,az+v]]);
    }
  }
  return function clip(tiles){
    const output=[];
    for(const tile of tiles){
      const cuts=new Set();
      const xs=tile.map(p=>p[0]), zs=tile.map(p=>p[1]);
      const minX=Math.min(...xs), maxX=Math.max(...xs), minZ=Math.min(...zs), maxZ=Math.max(...zs);
      cells(tile,key=>{
        for(const cut of index.get(key)??[]) {
          if(cut.maxX<minX || cut.minX>maxX || cut.maxZ<minZ || cut.minZ>maxZ) continue;
          cuts.add(cut.poly);
        }
      });
      let pieces=[tile];
      for(const cut of cuts){
        if(!pieces.length)break;
        pieces=pieces.flatMap(poly=>subtract(poly,cut));
      }
      for(const poly of pieces){
        if(poly.length===4){output.push(poly);continue}
        // The renderer consumes four vertices per tile, including triangle fans.
        for(let i=2;i<poly.length;i++){
          const triangle=[poly[0],poly[i-1],poly[i],poly[i]];
          if(area(triangle)>EPS)output.push(triangle);
        }
      }
    }
    return output;
  };
}
