import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the little fixtures into one shared surface per prop.
export function prop(parts) {
  const shapes=parts.map(([shape,color,x,y,z,w,h,d,tilt=0])=>{
    const mesh=shape==='fruit'?new THREE.IcosahedronGeometry(1,0):
      shape==='round'?new THREE.CylinderGeometry(1,1,1,16):new THREE.BoxGeometry();
    const geo=mesh.index ? mesh.toNonIndexed() : mesh;
    geo.deleteAttribute('uv');
    geo.scale(w,h,d).rotateX(tilt).translate(x,y,z);
    const rgb=new THREE.Color(color), colors=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    return geo;
  });
  const geometry=mergeGeometries(shapes);
  shapes.forEach(g=>g.dispose());
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true}));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
