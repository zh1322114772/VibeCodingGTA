import { createCrosswalksForPrefixes } from './crosswalks.mjs';
import { rotatedFootprintCorners } from './map-geometry.mjs';
import { roadHalfWidth } from './road-surface.mjs';

const faceId = 'sunset-cinema-forecourt';
const roadId = 'local-neon-mile-cinema-street';

// This landmark sits outside the enclosed street faces. Anchor its promenade
// to the actual zebra crossing and the north doors, in world metres.
export function planCinemaApproach(roads, cinema) {
  const road = roads.find(edge => edge.id === roadId);
  const prefix = 'local-neon-mile-';
  const crossing = createCrosswalksForPrefixes(roads, [prefix]).get(prefix)
    .filter(site => site.roadId === roadId).sort((a,b) => b.x - a.x)[0];
  const inset = roadHalfWidth(road) + 1;
  const start = [crossing.x + crossing.dz * inset, crossing.z - crossing.dx * inset];
  const [x,z] = cinema.center;
  const door = [x, z - cinema.depth / 2];
  const hub = [x, door[1] - 10];
  const angle = Math.atan2(hub[1] - start[1], hub[0] - start[0]);
  const length = Math.hypot(hub[0] - start[0], hub[1] - start[1]);
  const dx = Math.cos(angle), dz = Math.sin(angle);
  const point = (s,t) => [start[0] + s * dx - t * dz, start[1] + s * dz + t * dx];
  const features = [], tiles = [], pathQuads = [];
  const width = 5;
  // Short spans follow the terrain grid along the walk and across the plaza.
  for (let a = 0; a < length; a += 3) {
    const b = Math.min(a + 3, length);
    pathQuads.push([point(a,-width/2), point(b,-width/2), point(b,width/2), point(a,width/2)]);
  }
  for (let a = -16; a < 16; a += 4) {
    for (let b = -16; b < 0; b += 4) {
      tiles.push([[a,b],[a+4,b],[a+4,b+4],[a,b+4]].map(([u,v]) => [x+u,door[1]+v]));
    }
  }
  function place(kind, [x,z], w,d,h, rotation = 0) {
    const seed = features.length;
    features.push({
      id: faceId + ':furnishing:' + seed + ':' + kind, seed, kind, blocksMovement: true,
      district: 'neon-mile', material: 'neon-mile-' + kind, position: { x, y: 0, z },
      rotation, width: w, depth: d, height: h,
      footprint: rotatedFootprintCorners(x,z,w,d,rotation).map(p => [p.x,p.z]),
    });
  }
  for (const side of [-1,1]) {
    for (const s of [11,29,47]) {
      place('lamp', point(s, side*3.1), .65,.65,4.6);
      place('gardenIsland', point(s, side*8), 7,6,6.8,-angle);
      place('bench', point(s+4, side*3.5), 2.1,.85,.9,-angle + (side < 0 ? Math.PI : 0));
    }
    for (const offset of (side < 0 ? [4] : [4,12])) {
      place('raisedBed', [x+side*10, door[1]-offset], 5,2.1,.8);
      place('lamp', [x+side*6, door[1]-offset], .65,.65,4.6);
    }
    if (side > 0) place('bench', [x+side*11, door[1]-8], 2.4,.85,.9,side*Math.PI/2);
  }
  const pathRoutes = [{ id: faceId + ':walk', roadId, width, hub, points: [start,hub,door] }];
  return { features, surface: { faceId, use: 'forecourt', tiles, pathQuads, pathRoutes, landscapeQuads: [] } };
}
