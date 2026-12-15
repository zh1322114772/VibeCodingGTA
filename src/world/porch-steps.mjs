// Generate and sample the same treads for the renderer and the foot controller.
// Heights are absolute. Local distance starts at the face of the house.
const tread=.30,landing=1.4,halfWidth=.81;
const key=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16);
export function porchSteps(house,terrain,clear){
  const sin=Math.sin(house.rotation),cos=Math.cos(house.rotation);
  const x=house.x+sin*house.depth/2,z=house.z+cos*house.depth/2;
  const top=house.y+.24;
  const ground=d=>terrain(x+sin*d,z+cos*d);
  const steps=[];
  if(top-ground(landing)>.3){
    const end=Math.min(landing+36*tread,house.frontageSetback-house.depth/2-5);
    for(let i=1;landing+i*tread<=end;i++){
      const d=landing+(i-.5)*tread;
      if(!clear(x+sin*d,z+cos*d))break;
      const rise=(top-ground(d+tread/2))/(i+1);
      if(rise>.23)continue;
      if(rise<=0)break;
      for(let j=1;j<=i;j++){
        const center=landing+(j-.5)*tread;
        const y=top-j*rise;
        const base=Math.min(y-rise,ground(center)-.12);
        steps.push({x:0,z:house.depth/2+center,y:(base+y)/2-house.y,w:2*halfWidth,h:y-base,d:tread,top:y});
      }
      break;
    }
  }
  return {x,z,cos,sin,top,steps};
}

export function porchIndex(houses,terrain,clear){
  const cells=new Map(),byId=new Map();
  for(const house of houses){
    if(house.kit!=='detached-house'||!house.id.startsWith('parcel-v2-'))continue;
    const plan=porchSteps(house,terrain,clear);
    // The house pad can sit several metres above the downhill terrain.
    // Preserve each solid volume's roof while sealing the gap underneath.
    for(const wall of house.mapFootprints??[]){
      if(wall.width<1||wall.depth<.5)continue;
      let bottom=house.y;
      for(const x of [-wall.width/2,wall.width/2])for(const z of [-wall.depth/2,wall.depth/2]){
        bottom=Math.min(bottom,terrain(wall.x+x*plan.cos+z*plan.sin,wall.z-x*plan.sin+z*plan.cos));
      }
      wall.h=(wall.y??house.y)+wall.h-bottom;
      wall.y=bottom;
    }
    byId.set(house.id,plan.steps);
    const {x,z}=plan;
    const radius=landing+plan.steps.length*tread+halfWidth;
    for(let i=Math.floor((x-radius)/16);i<=Math.floor((x+radius)/16);i++)
      for(let j=Math.floor((z-radius)/16);j<=Math.floor((z+radius)/16);j++){
        const k=i*65536+j;
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(plan);
      }
  }
  return {byId,height(x,z,floor){
    const nearby=cells.get(key(x,z));
    if(!nearby)return floor;
    for(const p of nearby){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx*p.cos-dz*p.sin)>halfWidth)continue;
      const d=dx*p.sin+dz*p.cos;
      if(d<0||d>=landing+p.steps.length*tread)continue;
      const y=d<landing?p.top:p.steps[Math.floor((d-landing)/tread)]?.top;
      if(y>floor && (p.steps.length || y-floor<=.31))floor=y;
    }
    return floor;
  }};
}
