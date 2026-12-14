import * as THREE from 'three';
import {prop} from './scene-prop.mjs';
import {DESTINATIONS} from './destinations.mjs';
import {worldToLegacy} from './manifest.mjs';
import {markets,marketKey,marketEvent,findClearing} from '../systems/street-life.mjs';

function stall(accent){
  const wood='#8c5132', frame='#245052';
  const parts=[['box',wood,0,.44,0,2.6,.88,.78],['box','#ecb96e',0,.9,0,2.8,.1,.9]];
  for(const x of [-1.21,1.21])parts.push(['box',frame,x,1.15,-.36,.09,2.3,.09]);
  for(let i=-4;i<=4;i++){
    const color=i%2?accent:'#fff2c8';
    parts.push(['box',color,i*.34,2.34,-.6,.34,.085,2.17,.14],
      ['box',color,i*.34,2.1,.46,.34,.2,.06]);
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*.84;
    parts.push(['box','#563b2a',x,.99,0,.79,.085,.66]);
    for(let j=0;j<6;j++)parts.push(['fruit',['#efae32','#bb3931','#92ad49'][i],
      x+(j%3-1)*.22,1.12,j<3?-.135:.135,.115,.117,.115]);
  }
  return prop(parts);
}

function seat(){
  const parts=[];
  for(const x of [-.81,.81])parts.push(['box','#28474b',x,.24,0,.085,.48,.44],
    ['box','#28474b',x,.71,-.22,.08,.63,.08]);
  for(let i=0;i<3;i++)parts.push(['box','#ab6939',0,.49,(i-1)*.16,2.1,.07,.15],
    ['box','#ab6939',0,.68+i*.15,-.23,2.1,.12,.065]);
  return prop(parts);
}

function beat(audio,distance,accent){
  const ctx=audio.context;
  if(distance>24 || ctx?.state!=='running'||!audio.master||!audio.volume)return;
  const voice=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
  voice.frequency.setValueAtTime(accent?245:390,t);
  voice.frequency.exponentialRampToValueAtTime(accent?78:155,t+.085);
  gain.gain.setValueAtTime(.15*(1-distance/24)**2,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.18);
  voice.connect(gain).connect(audio.master);
  voice.start(t);
  voice.stop(t+.19);
}

export function createMarkets({scene,person,clear,height,addBound,records,pay,audio}){
  const sites=[];
  for(const [index,[place]] of markets.entries()){
    let destination=DESTINATIONS.find(d=>d.name===place);
    const anchor=worldToLegacy(...destination.center);
    // Prefer level ground. On ridges check each fixture's own footprint
    // instead of requiring a perfectly level ten-metre clearing.
    let point=findClearing(anchor,(x,z)=>clear(x,z,5.4,.22),index);
    if(!point){
      // A contour can run north/south instead of east/west. Orient the
      // counter and bench along the flatter axis at each mountain stop.
      point=findClearing(anchor,(x,z)=>clear(x,z,4.86,1.32),index);
    }
    if(!point){
      for(const alternative of DESTINATIONS){
        if(alternative.regionId!==destination.regionId||alternative===destination||!alternative.name)continue;
        point=findClearing(worldToLegacy(...alternative.center),(x,z)=>clear(x,z,4.86,1.32),index);
        if(point){destination=alternative;break;}
      }
    }
    if(!point)continue;
    const {x,z}=point,key=marketKey(destination.regionId);
    const turn=Math.abs(height(x+1,z)-height(x-1,z))>Math.abs(height(x,z+1)-height(x,z-1))+.08;
    const local=(dx,dz)=>turn ? {x:x+dz,z:z-dx} : {x:x+dx,z:z+dz};
    const event=marketEvent(index,Boolean(records[key]),destination.name);
    sites.push({x,z,place:destination.name,key,event,index,local,yaw:turn?Math.PI/2:0});
    for(const [label,dx,dz,w,d,h] of [['counter',-3,-.55,2.6,.78,1.2],['bench',3,-1.4,2.1,.52,1.04],['drum',0,1.45,.76,.76,.94]]){
      const p=local(dx,dz);
      // Basic fixture colliders are axis-aligned. A quarter turn swaps
      // width and depth, otherwise the counter blocks its own approach.
      addBound({id:key+'-'+label,...p,w:turn?d:w,d:turn?w:d,y:height(p.x,p.z),h,rotation:0});
    }
  }
  // Sites are hundreds of metres apart. Reuse one cast and one set of props.
  const root=new THREE.Group(),counters=['#da5640','#23877f','#485999'].map(stall),bench=seat();
  const drum=prop([['round','#b94536',0,.46,0,.34,.84,.34],
    ...[.13,.64,.84].map(y=>['round','#f0b95a',0,y,0,.36,.055,.36]),
    ['round','#ffe7bc',0,.895,0,.35,.04,.35]]);
  const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.17),
    new THREE.MeshBasicMaterial({color:'#ffcb48',toneMapped:false}));
  root.add(...counters,bench,drum,marker);
  scene.add(root);
  root.visible=false;
  const actors=['#e78039','#55bcb2','#fae0a0','#7274ac','#c84f61'].map((shirt,i)=>{
    const p=person(shirt,i%2?'#77523f':'#293d50',['#91513a','#cf8550','#e7af7d'][i%3]);
    root.add(p.group);
    return {p,market:true,lines:[],stunnedUntil:0};
  });
  const reader=actors[3].p;
  const hats=actors.map(({p},i)=>{
    const hat=prop([['round','#e5bc74',0,1.83,0,.226,.025,.226],
      ['round','#efcf8b',0,1.885,0,.141,.105,.141],
      ['round',i%2?'#2a6271':'#a84d39',0,1.862,0,.146,.042,.146]]);
    p.group.add(hat);
    return hat;
  });
  for(const leg of reader.legs)leg.visible=false;
  const seatedLegs=[];
  for(const x of [-.12,.12])seatedLegs.push(['box','#77523f',x,.61,.21,.17,.17,.44],
    ['box','#77523f',x,.33,.42,.15,.5,.16],['box','#282727',x,.08,.49,.18,.15,.28]);
  const legs=prop(seatedLegs);
  root.add(legs);
  const bag=prop([['box','#b27b42',0,0,0,.29,.32,.21],['fruit','#ed9425',0,.16,0,.12,.12,.1]]);
  actors[2].p.arms[1].add(bag);
  bag.position.y=-.72;
  const book=prop([['box','#2d7871',0,0,0,.43,.04,.29],['box','#fff4cc',0,.03,0,.4,.035,.26]]);
  reader.group.add(book);
  book.position.set(0,1.01,.43);
  book.rotation.x=-.5;
  let active=null,lastBeat=-1;
  const weather={rain:false,night:false};
  function placeAt(object,x,z,dy=0){
    const point=active.local(x,z);
    object.position.set(point.x,height(point.x,point.z)+dy,point.z);
    object.rotation.y=active.yaw;
  }
  function activate(site){
    active=site;
    root.visible=Boolean(site);
    for(const [i,n] of actors.entries()){
      n.p.group.visible=Boolean(site);
      if(site)Object.assign(n,site.event.cast[i]);
    }
    if(!site)return;
    const counter=counters[site.index%counters.length];
    for(const model of counters)model.visible=model===counter;
    hats.forEach((hat,i)=>{hat.visible=(site.index+i)%3===0;});
    placeAt(counter,-3,-.55);
    placeAt(bench,3,-1.4);
    placeAt(drum,0,1.45);
    placeAt(legs,2.76,-1.4);
    placeAt(reader.group,2.76,-1.4,-.32);
    placeAt(actors[0].p.group,0,2.04);
    placeAt(actors[1].p.group,-3,-1.37);
    placeAt(actors[4].p.group,3.47,.15);
    actors[0].p.group.rotation.y+=Math.PI;
    actors[4].p.group.rotation.y-=2.69;
    reader.group.rotation.y+=.18;
  }
  activate(null);
  function update(player,time,still,inside,rain=false,night=false,conversation=null){
    const next=inside?null:sites.find(s=>(s.x-player.x)**2+(s.z-player.z)**2<145**2);
    if((next??null)!==active)activate(next??null);
    if(!active)return;
    weather.rain=rain;
    weather.night=night;
    const t=still?0:time, phase=(t+active.index)%18;
    const walk=Math.min(1,phase/4,(18-phase)/4);
    const shopper=actors[2].p, walking=phase<4||phase>14;
    placeAt(shopper.group,-3,2.6-walk*2.04);
    shopper.group.rotation.y+=Math.PI*(Math.min(1,phase/.65)+Math.max(0,Math.min(1,(phase-13.35)/.65)));
    bag.visible=phase>=8||phase<1;
    const tick=Math.floor(t*3);
    if(!still && tick!==lastBeat && tick%8!==6)beat(audio,player.distanceTo(drum.position),tick%4===0);
    lastBeat=tick;
    const chatting=phase>5 && phase<12;
    for(let i=0;i<actors.length;i++){
      const actor=actors[i],{p,role}=actor;
      actor.favour=role===active.event.target;
      // Let the standing companion look up from the chat to greet a visitor.
      if(i===4){
        const pos=p.group.position;
        const greet=conversation===actor || (!inside && player.distanceToSquared(pos)<5);
        const yaw=greet?Math.atan2(player.x-pos.x,player.z-pos.z):active.yaw-2.69;
        const diff=yaw-p.group.rotation.y;
        p.group.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(still?1:.085);
      }
      for(let j=0;j<2;j++){
        const sign=j?1:-1,stride=walking?sign*Math.sin(t*6)*.36:0;
        p.legs[j].rotation.x=i===2?stride:0;
        let swing;
        if(i===0)swing=-.98+sign*.38*Math.cos(3*Math.PI*t);
        if(i===1)swing=-.45+sign*.36*Math.sin(t*3)-(phase>6&&phase<8 ? .78 : 0);
        if(i===2)swing=walking?-stride:-.52;
        if(i===3)swing=chatting && j===1 ? -1.1+.25*Math.sin(3*t):-.95;
        if(i===4)swing=j===0||chatting ? -.24:-.72+.41*Math.sin(3*t);
        p.arms[j].rotation.x=swing;
      }
      if(actor.favour)marker.position.copy(p.group.position).y+=2.18+.07*Math.sin(3*t);
    }
    marker.visible=Boolean(active.event.target);
  }
  function talk(npc){
    if(!active)return;
    const {line,reward}=active.event.talk(npc.role,weather);
    npc.lines=[line];
    if(reward)pay(active.key,reward);
  }
  return {sites,actors,update,talk,probe:()=>sites.map(s=>({
    name:s.place,x:s.x,z:s.z,yaw:s.yaw,target:s.event.target,step:s.event.step,
    cast:s===active?actors.map(a=>({name:a.name,role:a.role,...a.p.group.position})):[],
  }))};
}
