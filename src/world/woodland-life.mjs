import * as THREE from 'three';
import {findClearing} from '../systems/street-life.mjs';
import {worldToLegacy} from './manifest.mjs';
import {DESTINATIONS} from './destinations.mjs';
import {prop} from './scene-prop.mjs';

function doe(){
  const body=new THREE.Group(),neck=new THREE.Group(),legs=[];
  const coat='#ae693e', dark='#492e28', cream='#f6dbb1';
  body.add(prop([['fruit',coat,0,.83,0,.245,.32,.64],
    ['fruit',cream,0,.77,-.44,.19,.19,.19],['fruit',dark,0,.98,-.52,.076,.08,.15]]));
  const face=[['fruit',coat,0,.24,.1,.144,.34,.145],
    ['fruit',coat,0,.5,.18,.15,.16,.21],['fruit',cream,0,.46,.325,.098,.095,.13],
    ['fruit',dark,0,.47,.435,.075,.065,.053]];
  for(const x of [-1,1]){
    face.push(['fruit',coat,x*.115,.676,.12,.069,.146,.061],
      ['fruit',dark,x*.118,.535,.235,.03,.034,.033]);
    for(const z of [-1,1]){
      const limb=prop([['fruit',coat,0,-.165,0,.084,.26,.09],
        ['box',coat,0,-.54,0,.058,.4,.062],['box',dark,0,-.747,.015,.072,.095,.107]]);
      limb.position.set(x*.13,.8,z*.34);
      body.add(limb);
      legs.push({limb,side:x*z});
    }
  }
  neck.add(prop(face));
  neck.position.set(0,.94,.37);
  body.add(neck);
  return {body,neck,legs};
}

// Fold distance onto a bounded path so even a startled pair stays inside
// its checked clearing. Ease out at the turns.
export function grazePose(phase,side){
  const travel=Math.sin(phase);
  return {x:2.35*travel,z:side*1.26+.34*Math.cos(phase),
    yaw:Math.atan2(2.35*Math.cos(phase),-.34*travel)};
}

export function createWoodlandLife({scene,clear,height}){
  const glades=[];
  for(const name of ['Pinewood Campground','Fern Hollow Picnic Area','Pinewood Ranger Station',
    'North Range Trailhead','Reedbank Picnic Point','Terrace Gardens','Golden Valley Farmstand','Orchard House']){
    const anchor=worldToLegacy(...DESTINATIONS.find(d=>d.name===name).center);
    const point=findClearing(anchor,(x,z)=>clear(x,z,3.45,.84),glades.length+1);
    if(point)glades.push({...point,name,deer:!['Terrace Gardens','Golden Valley Farmstand','Orchard House'].includes(name)});
  }
  const group=new THREE.Group(),herd=[doe(),doe()];
  herd[1].body.scale.setScalar(.72);
  group.add(...herd.map(a=>a.body));
  const wing=new THREE.CircleGeometry(.069,6);
  const material=new THREE.MeshBasicMaterial({color:'#ffa637',side:THREE.DoubleSide});
  const wings=new THREE.InstancedMesh(wing,material,32),dummy=new THREE.Object3D();
  wings.frustumCulled=false;
  group.add(wings);
  scene.add(group);
  let active=null,phase=0,alert=0;
  function update(player,dt,t,still,night,rain,inside){
    const site=inside?null:glades.find(s=>(player.x-s.x)**2+(player.z-s.z)**2<100**2);
    group.visible=!!site;
    if(!site){active=null;return;}
    if(active!==site){phase=0;alert=0;active=site;}
    const distance=Math.hypot(player.x-site.x,player.z-site.z);
    if(!still){
      alert=distance<7?1:Math.max(0,alert-dt*.6);
      phase+=dt*(.22+alert*.7);
    }
    for(const [i,a] of herd.entries()){
      a.body.visible=site.deer;
      if(!site.deer)continue;
      const pose=grazePose(phase+i*1.5,i?1:-1),x=site.x+pose.x,z=site.z+pose.z;
      a.body.position.set(x,height(x,z),z);
      a.body.rotation.y=pose.yaw;
      a.neck.rotation.x=alert>.3?.05:1.23+Math.cos(phase*3+i)*.83;
      for(const {limb,side} of a.legs)limb.rotation.x=side*Math.sin(phase*13+i)*(.18+alert*.32);
    }
    wings.visible=!rain&&distance<38;
    if(!wings.visible)return;
    const time=still?0:t;
    material.color.set(night>.7?'#dfff88':'#ffa637');
    for(let i=0;i<16;i++){
      const angle=i*5+time*.66,x=site.x+2.65*Math.sin(angle),z=site.z+2.1*Math.cos(angle*1.4);
      const y=height(x,z)+.8+.45*Math.sin(i+time*2);
      for(let j=0;j<2;j++){
        dummy.position.set(x+(j?1:-1)*.045,y,z);
        dummy.rotation.set(.5,(j?1:-1)*Math.sin(time*17+i),angle);
        dummy.scale.setScalar(night>.7?.36+.19*Math.cos(i+time*3):1);
        dummy.updateMatrix();
        wings.setMatrixAt(i*2+j,dummy.matrix);
      }
    }
    wings.instanceMatrix.needsUpdate=true;
  }
  return {update,probe:()=>({glades,active:active?.name,alert,phase})};
}
