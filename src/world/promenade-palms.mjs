import { createRoadCorridorIndex, isRoadCorridorClear } from './road-surface.mjs';

// The old fixed-width centreline test missed the outer lanes of wide roads.
export function createRoadsideClearance(edges) {
  const ground = edges.filter(edge => !edge.bridge);
  const index = createRoadCorridorIndex(ground);
  return (x,z,radius) => isRoadCorridorClear(ground,x,z,radius,index);
}

export function planPromenadePalms(clear) {
  const sites = [];
  function row(first, last, spacing, z, scale) {
    for (let x = first; x <= last; x += spacing) {
      // Move along the planting strip only. Leave gaps at wide junctions.
      for (const offset of [0,-3,3,-6,6]) {
        const candidate = x+offset;
        if (candidate < first || candidate > last || !clear(candidate,z)) continue;
        if (sites.some(site => Math.hypot(candidate-site.x,z-site.z) < 8)) continue;
        sites.push({ x:candidate, z, scale });
        break;
      }
    }
  }
  row(-112,112,14,-26,.82);
  row(-112,112,14,22,.72);
  row(-430,430,22,-130,.9);
  row(-430,430,22,-152,.72);
  return sites;
}

// Two tiers of tapered, folded fronds. The crown is centred on the trunk
// in local space so wind and per-tree scales animate the entire tree together.
export function palmCrownGeometry(THREE) {
  const positions = [], colors = [], indices = [];
  for (let i=0; i<10; i++) {
    const angle = i*Math.PI/5;
    const raised = i%2 === 1;
    const span = raised ? 1.65 : 2.35;
    const c = Math.cos(angle), s = Math.sin(angle);
    const color = new THREE.Color(raised ? '#538d54' : '#347759');
    for (let j=0; j<=5; j++) {
      const t = j/5, reach = t*span;
      const width = .02 + .34*Math.sin(Math.PI*t);
      const height = 3.98 + t*(raised ? 2.3 : 1.65) - t*t*(raised ? 1.85 : 2.48);
      const base = positions.length/3;
      for (const side of [-1,0,1]) {
        const light = (side === 0 ? 1.22 : .82) * (.87 + .25*t);
        positions.push(reach*c-side*width*s, height-Math.abs(side)*width*.45, reach*s+side*width*c);
        colors.push(color.r*light,color.g*light,color.b*light);
      }
      if (!j) continue;
      for (const a of [base-3,base-2]) indices.push(a,a+1,a+3, a+1,a+4,a+3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
