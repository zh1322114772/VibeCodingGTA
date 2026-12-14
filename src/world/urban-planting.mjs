/** Low, walk-through planting. Positions are local to the court or meadow. */
function noise(x, z, salt) {
  const n = Math.sin(x * 12.9898 + z * 78.233 + salt * 31.31) * 43758.5453;
  return n - Math.floor(n);
}

function distanceToPath(x, z, path) {
  let gap = Infinity;
  for (let i = 1; i < path.points.length; ++i) {
    const [ax, az] = path.points[i-1], [bx, bz] = path.points[i];
    const dx = bx-ax, dz = bz-az;
    const t = Math.max(0, Math.min(1, ((x-ax)*dx + (z-az)*dz) / (dx*dx + dz*dz || 1)));
    gap = Math.min(gap, Math.hypot(x-ax-t*dx, z-az-t*dz) - path.width/2);
  }
  return gap;
}

function nearFixture(x, z, item) {
  const c = Math.cos(item.yaw ?? 0), s = Math.sin(item.yaw ?? 0);
  const dx = x-item.x, dz = z-item.z;
  return Math.abs(c*dx-s*dz) < item.width/2+.75 && Math.abs(s*dx+c*dz) < item.depth/2+.75;
}

// Follow both branches of Lantern Court. Alternate drifts of coral, cream
// and lavender with taller grass along the outside of the bend.
export function courtBorders(park, clear) {
  const plants = [];
  for (let row = 0; row < 44; row++) {
    for (let col = 0; col < 31; col++) {
      const x = 10 + col*.76 + noise(col,row,1)*.24;
      const z = 5 + row*.7 + noise(col,row,2)*.25;
      const gap = Math.min(...park.paths.map(path=>distanceToPath(x,z,path)));
      const wave = Math.sin(z*.77 + x*.38) + .6*Math.cos(x*1.12-z*.21);
      if (gap < .58 || gap > 1.95 + wave*.92 || wave < -.95) continue;
      if (park.colliders.some(item=>nearFixture(x,z,item))
          || park.trees.some(tree=>Math.hypot(x-tree.x,z-tree.z)<1.15)
          || !clear(x,z,.55)) continue;
      const grass = noise(col,row,3)<(gap>1.4 ? .64 : .27);
      const variant = grass ? 2 : [1,5,2,3][Math.floor(z/4 + x/6)%4];
      const scale = (grass ? .46 : 1.28) * (.88 + .36*noise(col,row,4));
      plants.push({x,z,grass,variant,scale});
    }
  }
  return plants;
}

// Meadow quads are merged rectangles of previously cleared 2 m cells.
// Keep the whole clump inside its cell and leave breaks between drifts.
export function meadowPlants(quad) {
  const [[x0,z0],,[x1,z1]] = quad.points;
  const plants = [];
  for (let x=x0+1; x<x1; x+=2) for (let z=z0+1; z<z1; z+=2) {
    const wave = Math.sin(x*.42+z*.21)+Math.cos(z*.73-x*.18);
    if (wave < .48) continue;
    const angle = noise(x,z,1)*Math.PI*2;
    const count = wave > 1.25 ? 3 : 2;
    for(let i=0;i<count;i++){
      const a = angle + i*2*Math.PI/count;
      const grass = i===0 || noise(x,z,i+2)<.18;
      plants.push({
        x:x+Math.cos(a)*.43, z:z+Math.sin(a)*.43, angle:a, grass,
        variant:grass ? 2 : Math.sin(x*.14+z*.16)>.3 ? 3 : wave>1.1 ? 4 : 5,
        scale:(grass ? .38 : .24) * (.8+.45*noise(x,z,i+6)),
      });
    }
  }
  return plants;
}

/** A single reusable, vertex-coloured garden clump for close-up courtyard paths. */
export function gardenFlowerGeometry(THREE) {
  const vertices = [], colors = [];
  function triangle(a,b,c,tint) {
    vertices.push(...a,...b,...c);
    colors.push(...tint,...tint,...tint);
  }
  const around = (x,y,z,a,r) => [x+Math.cos(a)*r,y,z+Math.sin(a)*r];
  for (let i=0;i<13;i++) {
    const a=i*2.4, r=.62+.17*(i%3), h=.35+.14*(i%4);
    const base=[0,.03,0], tip=around(0,h,0,a,r), ridge=around(0,h*.88,0,a,r*.55);
    triangle(base,around(0,h*.5,0,a-.42,r*.61),ridge,[.12,.55,.09]);
    triangle(ridge,around(0,h*.5,0,a-.42,r*.61),tip,[.19,.72,.14]);
    triangle(base,ridge,around(0,h*.5,0,a+.42,r*.61),[.09,.42,.07]);
    triangle(ridge,tip,around(0,h*.5,0,a+.42,r*.61),[.14,.62,.11]);
  }
  for (const [x,z,h] of [[-.35,-.12,1.35],[.28,.13,1.05],[.04,-.3,.85]]) {
    const stem=[.15,.55,.08];
    for(const [dx,dz] of [[.035,0],[0,.035]]) {
      triangle([x-dx,0,z-dz],[x+dx,0,z+dz],[x,h,z],stem);
    }
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const middle=[x,h+.06,z];
      const left=around(x,h,z,a-.52,.125), right=around(x,h,z,a+.52,.125);
      const tip=around(x,h+.17+.07*Math.sin(i*3.7),z,a,.41);
      triangle(middle,left,right,[1,.71,.12]);
      triangle(left,around(x,h+.09,z,a-.31,.35),tip,[1,.8,.8]);
      triangle(left,tip,right,[1,1,1]);
      triangle(right,tip,around(x,h+.09,z,a+.31,.35),[1,.93,.87]);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// Bed outlines are convex and may arrive in either winding. In Three's XZ
// plane a negative signed area gives an upward-facing cap.
export function appendGardenBed(walls, soil, center, points, height, terrain) {
  const area = points.reduce((sum,p,i)=>{
    const q=points[(i+1)%points.length];
    return sum+(p.x-center.x)*(q.z-center.z)-(q.x-center.x)*(p.z-center.z);
  },0);
  const ring = area>0 ? points.slice().reverse() : points;
  const outer = walls.positions.length/3, cap = soil.positions.length/3;
  soil.positions.push(center.x,terrain(center.x,center.z)+height-.05,center.z);
  for(const {x,z} of ring){
    const dx=center.x-x, dz=center.z-z;
    const scale=Math.min(.15,.12/Math.max(.001,Math.hypot(dx,dz)));
    const ix=x+scale*dx, iz=z+scale*dz, ground=terrain(x,z), top=ground+height;
    // Duplicate corners at the rim for crisp normals between top and sides.
    walls.positions.push(x,ground-.04,z, x,top,z, x,top,z, ix,top,iz,
      ix,top,iz, ix,top-.05,iz);
    soil.positions.push(ix,top-.05,iz);
  }
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    for(const offset of [0,2,4]){
      const a=outer+6*i+offset,b=outer+6*j+offset;
      walls.indices.push(a,b,b+1,a,b+1,a+1);
    }
    soil.indices.push(cap,cap+i+1,cap+j+1);
  }
}

// Replaces a detached sphere at each bloom site. Local Y runs from soil
// level to the heart of the flower. The two crossed stem faces remain
// visible edge-on and the material supplies the individual petal colour.
export function urbanBloomGeometry(THREE) {
  const vertices=[], colors=[];
  function face(a,b,c,color) {
    vertices.push(...a,...b,...c);
    colors.push(...color,...color,...color);
  }
  const green=[.11,.64,.12];
  for(const [dx,dz] of [[.06,0],[0,.06]]){
    face([-dx,0,-dz],[dx,0,dz],[dx,1,dz],green);
    face([-dx,0,-dz],[dx,1,dz],[-dx,1,-dz],green);
  }
  const radial=(a,r,h)=>[Math.cos(a)*r,h,Math.sin(a)*r];
  for(let i=0;i<4;i++){
    const angle=i*2.4, height=.26+i*.11;
    const base=[0,height,0], tip=radial(angle,.98,height+.28);
    face(base,radial(angle-.48,.55,height+.19),tip,[.18,.75,.12]);
    face(base,tip,radial(angle+.48,.55,height+.19),green);
  }
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const a=radial(angle-.393,.27,1), b=radial(angle+.393,.27,1);
    const left=radial(angle-.28,.88,1.11), right=radial(angle+.28,.88,1.11);
    const tip=radial(angle,1,1.16);
    face([0,1.09,0],a,b,[1,.62,.08]);
    face(a,left,tip,[1,.88,.91]);
    face(a,tip,b,[1,1,1]);
    face(b,tip,right,[1,.95,.93]);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}
