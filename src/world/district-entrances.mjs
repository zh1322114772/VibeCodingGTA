import {urbanBuildingProfile,urbanBuildingVariantForParcel} from './urban-building-massing.mjs';

const palettes={
  downtown:['#305456','#743c39','#233a54','#465643'],
  'neon-mile':['#e45e76','#23a7ab','#9761ad','#ec8254'],
  'port-azure':['#25657a','#ab522e','#376060','#b87931'],
  redstone:['#ad4c31','#c18647','#704235','#576950'],
  'san-amaro-airfield':['#385579','#52747d','#b9913d','#626574'],
};

// All coordinates are local to the parcel. Keep the original threshold and
// walking approach and use the same instanced boxes as the facade relief.
export function districtEntrance(parcel){
  const {kit,hub,width,depth,height,palette=0}=parcel;
  const industrial=kit==='industrial';
  if(!industrial && kit!=='art-deco' && kit!=='midrise-commercial')return null;
  if(!palettes[hub] || width<12 || height<6)return null;
  const variant=urbanBuildingVariantForParcel(parcel);
  const accent=palettes[hub][(variant+palette)%4];
  const trim=hub==='redstone'?'#f0ce9a':'#f5e9cd';
  const metal='#273b44',glass=hub==='neon-mile'?'#245367':hub==='redstone'?'#536967':'#304b4d';
  const span=Math.min(industrial?15:12,width*.78),half=span/2;
  const parts=[];
  function box(kind,x,y,z,w,h,d,color){
    parts.push({kind,x,y,z:depth/2+z,w,h,d,color});
  }
  // Connect the sign and display cases to the actual shell even where a
  // setback starts below the top of the ground floor.
  const sections=urbanBuildingProfile(kit,variant)??[];
  const inset=depth/2*(1-Math.min(1,...sections.filter(s=>s.start*height<4.2).map(s=>s.depth)));
  box('wall',0,2.1,(.32-inset)/2,span,4.2,.32+inset,industrial?'#7b8580':trim);
  box('threshold',0,.12,.7,3.2,.24,1.4,'#b8b3a2');
  box('frame',0,1.35,.37,2.22,2.7,.14,metal);
  for(const side of [-1,1]){
    box('door',side*.51,1.42,.46,.94,2.31,.08,industrial?accent:glass);
    box('pull',side*.14,1.32,.54,.045,.58,.08,'#dbb670');
    const x=side*(half+1.32)/2,w=half-1.72;
    if(industrial){
      box('shutter',x,1.77,.38,w,3.46,.15,'#43515a');
      for(let i=0;i<6;i++)box('slat',x,.4+i*.53,.48,w-.16,.48,.1,'#9ba5a3');
      box('lintel',x,3.62,.54,w+.24,.35,.42,accent);
      box('marker',x,3.63,.76,w*.46,.1,.04,'#ffcf58');
    }else{
      box('display',x,1.56,.4,w,2.06,.14,glass);
      box('sill',x,.47,.48,w+.14,.14,.36,accent);
      const panes=hub==='neon-mile'?1:hub==='redstone'?4:2+variant%2;
      for(let i=1;i<panes;i++)
        box('mullion',x+w*(i/panes-.5),1.56,.5,.075,2.06,.08,trim);
      if(hub==='neon-mile'){
        for(const y of [.73,.85])box('rail',x,y,.5,w,.055,.08,accent);
      }else if(hub==='port-azure'){
        for(const y of [1.2,1.91])box('transom',x,y,.5,w,.065,.08,metal);
      }else box('transom',x,hub==='redstone'?1.55:2.21,.5,w,.065,.08,trim);
    }
  }
  let family;
  if(industrial){
    family=hub==='port-azure'?'freight':'hangar';
    box('hood',0,2.86,.82,2.65,.2,1.12,accent);
    if(family==='hangar')box('stripe',0,4,.4,span,.27,.18,accent);
    else for(const side of [-1,1])box('rail',side*(half-.18),2,.45,.24,4,.28,accent);
  }else if(hub==='neon-mile'){
    family='marquee';
    const contrast=variant%2?'#ffe289':'#97f5e4';
    box('visor',0,2.91,.84,span,.36,1.08,accent);
    for(const y of [2.8,3.02])box('pinstripe',0,y,1.39,span,.055,.05,contrast);
    for(const side of [-1,1])for(let i=0;i<3;i++)
      box('fin',side*(3.13+i*.34),3.58-i*.08,.48,.18,1.04-i*.16,.34,i===1?contrast:accent);
  }else if(hub==='downtown' && (variant%2===0 || kit==='art-deco')){
    family='arcade';
    box('lintel',0,2.94,.78,span,.33,1.02,accent);
    box('cap',0,3.14,.82,span+.16,.09,1.09,'#c5a368');
    for(const side of [-1,1])for(const x of [1.3,half-.18]){
      box('pier',x*side,1.39,.64,.29,2.78,.6,accent);
      box('base',x*side,.33,.64,.38,.66,.7,'#9e937e');
    }
  }else if(hub==='port-azure'){
    family='wharf';
    box('beam',0,2.9,.84,span,.36,1.12,accent);
    for(let i=-4;i<=4;i++)box('rib',i*span/10,3.12,.84,.1,.12,1.14,metal);
  }else{
    family=hub==='redstone'?'pergola':'striped';
    const count=variant%2?13:11;
    if(family==='pergola')box('beam',0,2.73,1.18,span,.2,.22,'#6f432d');
    for(let i=0;i<count;i++){
      const x=(i+.5)*span/count-half;
      if(family==='pergola')box('rafter',x,2.94,.84,.2,.22,1.14,accent);
      else box('canvas',x,2.94,.84,span/count,.36,1.12,i%2?trim:accent);
    }
  }
  return {family,span,parts};
}

// The shell's foundation ends at the original wall. Extend only the solid
// base of the new frontage and threshold down to the lowest ground sample.
export function entranceFooting(part,groundAt){
  if(part.kind!=='wall' && part.kind!=='threshold')return null;
  let bottom=0;
  for(const side of [-1,1])for(const along of [-.5,0,.5]){
    bottom=Math.min(bottom,groundAt(part.x+part.w*along,part.z+side*part.d/2));
  }
  if(bottom>=-.015)return null;
  return {x:part.x,z:part.z,y:bottom/2,w:part.w,h:-bottom,d:part.d,color:'#918878'};
}
