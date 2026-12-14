// Install only in an isolated test page before loading Three.js. Observe the
// real scene and map draw calls without adding instrumentation to game frames.
export function observeCityScene() {
  const scenes = [];
  const observer = window.__THREE_DEVTOOLS__ = new EventTarget();
  observer.addEventListener('observe', ({detail}) => {
    if (detail?.isScene) scenes.push(detail);
  });

  window.captureCityMaps = async function(site) {
    const game = window.__VIBE_DEBUG__;
    const { player,mapOpen } = game.snapshot();
    if (!mapOpen) throw Error('Open the atlas at default zoom first');
    const undo = [], traces = {};
    for (const id of ['minimap','world-map-canvas']) {
      const canvas = document.getElementById(id);
      const ctx = canvas.getContext('2d');
      const rect = canvas.getBoundingClientRect();
      const trace = traces[id] = { buildings:[], roads:[], width:canvas.width,height:canvas.height,
        scale:Math.max(rect.width/canvas.width,rect.height/canvas.height) };
      let path = [], closed = false;
      for (const name of ['beginPath','moveTo','lineTo','closePath','stroke','rotate']) {
        const original = ctx[name];
        undo.push(()=>{ delete ctx[name]; });
        ctx[name] = function(...args) {
          if (name==='beginPath') { path=[]; closed=false; }
          if (name==='moveTo') path=[args];
          if (name==='lineTo') path.push(args);
          if (name==='closePath') closed=true;
          if (name==='closePath' && path.length===4) trace.buildings.push(path);
          if (name==='stroke' && !closed && path.length>=2) trace.roads.push(path);
          if (name==='rotate') trace.angle=args[0];
          return original.apply(ctx,args);
        };
      }
    }
    try {
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    } finally { for (const restore of undo) restore(); }
    const radar = traces.minimap, atlas = traces['world-map-canvas'];
    const heading = { radar:radar.angle, atlas:atlas.angle };
    if (!site) return heading;

    const shells = [], edges = [];
    for (const scene of scenes) scene.traverseVisible(node=>{
      if (node.name?.startsWith('regional-road-') && node.geometry) {
        if (node.matrixWorld.elements.some((v,i)=>v!==(i%5===0?1:0))) throw Error('Unexpected road transform');
        const a=node.geometry.attributes.position.array;
        for(let i=0;i<a.length;i+=3) {
          const x=a[i],z=a[i+2];
          if (Math.hypot(x-site.road.x,z-site.road.z) < site.width) edges.push([x,z]);
        }
      }
      if (node.userData?.buildingLod!=='full') return;
      for(const mesh of node.userData.regionalBuildingMeshes ?? []) {
        if (mesh.matrixWorld.elements.some((v,i)=>v!==(i%5===0?1:0))) throw Error('Unexpected shell transform');
        if (!mesh.visible || !mesh.isInstancedMesh || !mesh.parent) continue;
        const m = mesh.instanceMatrix.array;
        for(let i=0; i<mesh.count; i++) {
          const k=i*16, x=m[k+12], z=m[k+14], distance=Math.hypot(x-site.x,z-site.z);
          if (distance>90 || Math.min(Math.abs(m[k]),Math.abs(m[k+2]))<.25) continue;
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
          const {min,max}=mesh.geometry.boundingBox;
          const corners=[[min.x,min.z],[max.x,min.z],[max.x,max.z],[min.x,max.z]]
            .map(([u,v])=>[x+m[k]*u+m[k+8]*v,z+m[k+2]*u+m[k+10]*v]);
          shells.push({ x,z,distance,corners });
        }
      }
    });
    const building = shells.sort((a,b)=>a.distance-b.distance)[0];
    if (!building) throw Error('Missing rotated shell at '+site.name);
    // Find the two actual pavement-edge vertices of this sampled road row.
    const [left,right]=[-1,1].map(side=>{
      const x=site.road.x+side*site.dz*site.width/2;
      const z=site.road.z-side*site.dx*site.width/2;
      const point=edges.find(([a,b])=>Math.hypot(a-x,b-z)<.005);
      if (!point) throw Error('Missing paved edge at '+site.name);
      return point;
    });
    const road=[(left[0]+right[0])/2,(left[1]+right[1])/2];
    const result={site:site.name,position:player.position,roadId:site.id,road,building,heading};
    for(const [id,trace] of Object.entries(traces)) {
      const {width,height,scale}=trace;
      if (!(scale>0) || !trace.buildings.length || !trace.roads.length) throw Error('No visible map trace for '+id);
      const ppm=Math.min(width-96,height-72)/10000;
      const project=([x,z])=>trace===radar
        ? [158+(x-player.position.x)*1.12,158-(z-player.position.z)*1.12]
        : [width/2+(1000+x)*ppm,height/2+(1300-z)*ppm];
      const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
      const corners=building.corners.map(project);
      // Compare all four corners against a single painted quadrilateral.
      let cornerError=Infinity;
      for (const path of trace.buildings) {
        if (distance(corners[0],path[0])>100) continue;
        for (const sign of [-1,1]) for(let offset=0;offset<4;offset++) {
          const error=Math.max(...corners.map((p,i)=>distance(p,path[(offset+sign*i+4)%4])));
          cornerError=Math.min(cornerError,error);
        }
      }
      const [x,z]=project(road);
      let roadError=Infinity;
      for(const path of trace.roads) for(let i=1;i<path.length;i++) {
        const [u,v]=path[i-1],dx=path[i][0]-u,dz=path[i][1]-v;
        const length=Math.hypot(dx,dz);
        if (!length || Math.abs((dx*site.dx-dz*site.dz)/length)<.99999) continue;
        const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
        roadError=Math.min(roadError,Math.hypot(x-u-dx*t,z-v-dz*t));
      }
      if (!Number.isFinite(cornerError+roadError)) throw Error("No matching paths at "+site.name);
      result[id]={width,height,scale,cornerPixels:cornerError*scale,roadPixels:roadError*scale};
    }
    return result;
  };
}

// Fixed survey positions and cross sections on the reference road graph.
export const mapSites = [
  {
    "name": "downtown",
    "id": "local-downtown-bayview-market-link",
    "x": -146.8287037037037,
    "z": 113.84259259259261,
    "width": 7.6,
    "road": {
      "x": -148.17460317460313,
      "z": 115.07936507936506
    },
    "dx": 0.736327520755393,
    "dz": -0.6766252893427916
  },
  {
    "name": "boundary",
    "id": "local-palm-heights-ridge-view-spur",
    "x": 805.8680555555557,
    "z": 515.6597222222222,
    "width": 7.6,
    "road": {
      "x": 805.8680555555557,
      "z": 515.6597222222222
    },
    "dx": 0.8661984040900045,
    "dz": -0.4997002348928101
  },
  {
    "name": "neon",
    "id": "local-neon-mile-cinema-street",
    "x": 966.5277777777778,
    "z": -603.2986111111111,
    "width": 7.6,
    "road": {
      "x": 966.5277777777778,
      "z": -603.2986111111111
    },
    "dx": 0.3157015481316317,
    "dz": -0.9488585418845588
  },
  {
    "name": "rural",
    "id": "local-golden-valley-field-lane-33",
    "x": -2890,
    "z": 1560,
    "width": 8.4,
    "road": {
      "x": -2891.777777777778,
      "z": 1560.888888888889
    },
    "dx": 0.8944271909999159,
    "dz": -0.4472135954999579
  }
];

export async function checkMapSites(page, sites, directory) {
  const shots = async name => page.screenshot({ path:directory+'/'+name+'.jpg',type:'jpeg',quality:90 });
  const output=[];
  for(const site of sites) {
    const ready = await page.evaluate(({x,z,dx,dz})=>{
      const game=window.__VIBE_DEBUG__;
      game.setRainy(false);
      game.setHour(12);
      game.look(Math.atan2(dx,dz),.18);
      return !!game.teleport(x,z,true);
    }, site);
    if (!ready) throw Error('Could not reach '+site.name);
    await page.waitForTimeout(1800);
    await page.waitForFunction(()=>{
      const s=window.__VIBE_DEBUG__.streamingStats();
      return !s.pendingChunkCount && !s.pendingLodTransitionCount && !s.pendingIncrementalBuildCount;
    },null,{timeout:25000});
    await shots(site.name+'-radar');
    await page.keyboard.press('m');
    try {
      await page.waitForFunction(()=>window.__VIBE_DEBUG__.snapshot().mapOpen);
      await shots(site.name+'-atlas');
      output.push(await page.evaluate(site=>window.captureCityMaps(site),site));
    } catch (e) {
      output.push({site:site.name,error:e.message.slice(0,180)});
    } finally { await page.keyboard.press('m'); }
  }
  return output;
}

export async function checkMapHeadings(page, directory) {
  const output=[];
  for (const mode of ['onFoot','car']) {
    for (let i=0;i<4;i++) {
      const angle=i*Math.PI/2;
      const move = async key => {
        const start = await page.evaluate(({mode,angle})=>{
          const d=window.__VIBE_DEBUG__, x=510,z=794;
          if (mode==='car') d.setVehiclePose({ x,z,yaw:angle+Math.PI });
          else { d.look(angle,.18); d.teleport(x,z,true); }
          return d.snapshot().player.position;
        },{mode,angle});
        await page.keyboard.down(key);
        try {
          await page.waitForFunction(({x,z})=>{
            const p=window.__VIBE_DEBUG__.snapshot().player.position;
            return Math.hypot(p.x-x,p.z-z)>=2;
          },start,{timeout:3500});
        } finally { await page.keyboard.up(key); }
        const end = await page.evaluate(()=>window.__VIBE_DEBUG__.snapshot().player.position);
        return { dx:end.x-start.x,dz:end.z-start.z };
      };
      const record={mode,angle};
      if (mode==='onFoot') {
        for (const k of ['a','d']) {
          const {dx,dz}=await move(k);
          record[k]=-dx*Math.cos(angle)+dz*Math.sin(angle);
        }
      }
      const {dx,dz}=await move('w');
      record.travel=Math.atan2(dx,dz);
      await page.screenshot({ path:directory+'/'+mode+i+'-radar.jpg',type:'jpeg',quality:85 });
      await page.keyboard.press('m');
      try {
        await page.waitForFunction(()=>window.__VIBE_DEBUG__.snapshot().mapOpen);
        const headings=await page.evaluate(()=>window.captureCityMaps(null));
        Object.assign(record,headings);
        await page.screenshot({ path:directory+'/'+mode+i+'-atlas.jpg',type:'jpeg',quality:85 });
      } finally { await page.keyboard.press('m'); }
      output.push(record);
    }
  }
  return output;
}

// Accept measured canvas positions only when all locations and both travel
// modes are present. Keep comparisons in CSS pixels at atlas zoom 1.
export function validateMapReview({zoom,sites,headings,errors}) {
  if (zoom!==1 || sites.length!==mapSites.length || headings.length!==8) throw Error('Incomplete default map review');
  if (errors.length) throw Error(errors.join('; '));
  for (const expected of mapSites) {
    const row=sites.find(s=>s.site===expected.name);
    if (!row || row.error || row.roadId!==expected.id) throw Error('Missing site '+expected.name);
    if (!(Math.hypot(row.position?.x-expected.x,row.position?.z-expected.z)<1)
        || row.building?.corners?.length!==4
        || !(Math.hypot(row.road?.[0]-expected.road.x,row.road?.[1]-expected.road.z)<.005))
      throw Error('Survey geometry mismatch at '+expected.name);
    for (const id of ['minimap','world-map-canvas']) {
      for (const key of ['cornerPixels','roadPixels']) {
        const value=row[id]?.[key];
        if (!Number.isFinite(value) || value<0 || value>1) throw Error([expected.name,id,key,value].join(' '));
      }
    }
  }
  for (const mode of ['onFoot','car']) for (let i=0;i<4;i++) {
    const angle=i*Math.PI/2;
    const row=headings.find(h=>h.mode===mode && h.angle===angle);
    if (!row) throw Error('Missing '+mode+' heading '+angle);
    for (const value of [row.travel,row.radar,row.atlas]) {
      if (!Number.isFinite(value) || Math.abs(Math.atan2(Math.sin(value-angle),Math.cos(value-angle)))>.01)
        throw Error('Heading mismatch '+mode+' '+angle);
    }
    if (mode==='onFoot' && !(row.a < -1 && row.d > 1)) throw Error('Strafe mismatch '+angle);
  }
  return true;
}

// Use a fresh Playwright page with default map state and an existing output folder.
export async function runMapReview(page, url, directory) {
  const errors=[];
  const onError=e=>errors.push(e.message);
  page.on('pageerror',onError);
  try {
    await page.setViewportSize({width:1920,height:1080});
    await page.addInitScript(observeCityScene);
    await page.goto(url);
    await page.getByRole('button',{name:/enter the city/i}).click();
    await page.waitForFunction(()=>window.__VIBE_DEBUG__?.readiness().urbanBlockLayoutReady,null,{timeout:30000});
    const sites=await checkMapSites(page,mapSites,directory);
    const headings=await checkMapHeadings(page,directory);
    const report={zoom:1,headingTestOrigin:{x:510,z:794},sites,headings,errors};
    validateMapReview(report);
    return report;
  } finally {
    page.off('pageerror',onError);
  }
}
