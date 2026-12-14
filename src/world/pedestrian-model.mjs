import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One draw per moving part, with vertex colours multiplied by instance
// clothing and skin tones. Forward is local -Z for a background walker.
function combine(pieces){
  const parts=pieces.map(([shape,tint,x,y,z,w,h,d])=>{
    const source=shape==='round'?new THREE.SphereGeometry(1,9,7):
      shape==='hair'?new THREE.SphereGeometry(1,10,5,0,Math.PI*2,0,1.23):
      shape==='taper'?new THREE.CylinderGeometry(1,.85,1,8):new THREE.BoxGeometry();
    const mesh=source.toNonIndexed();
    mesh.scale(w,h,d);
    mesh.translate(x,y,z);
    const colors=new Float32Array(mesh.attributes.position.count*3);
    const color=new THREE.Color(tint);
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
    mesh.setAttribute('color',new THREE.BufferAttribute(colors,3));
    return mesh;
  });
  const geometry=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return geometry;
}

export function pedestrianModels(){
  const neutral='#ffffff',hair='#503934';
  const plain=[
    ['taper',neutral,0,-.165,0,.075,.14,.07],
    ['round',neutral,0,.005,0,.14,.175,.137],
    ['hair',hair,0,.016,.008,.151,.186,.15],
    ['round',hair,0,.038,.077,.134,.141,.082],
    ['round','#e0b8a0',0,-.018,-.134,.023,.025,.024],
    ['box','#8e5547',0,-.07,-.123,.05,.01,.01],
  ];
  for(const side of [-1,1]){
    plain.push(['round','#231c1b',side*.054,.019,-.125,.014,.017,.012],
      ['round',neutral,side*.134,-.008,.003,.022,.035,.024]);
  }
  const heads=[
    combine(plain),
    combine([...plain,['round',hair,0,.103,.171,.085,.089,.095]]),
    combine([...plain,['hair','#48808a',0,.035,0,.164,.186,.164],
      ['round','#36636c',0,.1,-.113,.154,.017,.135]]),
  ];
  const body=combine([
    ['taper',neutral,0,.111,0,.229,.575,.147],
    ['taper','#d5d5d5',0,-.166,0,.20,.056,.13],
    ['taper','#808080',0,.392,0,.113,.046,.09],
    ['box','#cecece',.101,.235,-.135,.083,.096,.018],
  ]);
  const arms=combine([
    ['round',neutral,0,.164,0,.079,.092,.079],
    ['taper',neutral,0,-.041,0,.076,.447,.076],
    ['taper','#484546',0,-.255,0,.069,.034,.069],
    ['round',neutral,0,-.325,0,.061,.078,.059],
  ]);
  const legs=combine([
    ['taper',neutral,0,-.011,0,.087,.724,.09],
    ['round','#989898',0,-.386,-.038,.087,.075,.16],
  ]);
  arms.translate(0,-.246,0);
  legs.translate(0,-.362,0);
  return {heads,body,arms,legs};
}

export function walkerPool(models,material,capacity,variant){
  const pool={};
  for(const part of ['body','heads','arms','legs']){
    const geometry=part==='heads'?models.heads[variant%models.heads.length]:models[part];
    const paired=part==='arms'||part==='legs';
    const mesh=new THREE.InstancedMesh(geometry,material,capacity*(paired?2:1));
    mesh.count=0;
    pool[part]=mesh;
  }
  return pool;
}
