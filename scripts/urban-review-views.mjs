import { ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';

// Fixed stations on the road centreline, displaced onto the block-facing sidewalk.
export function reviewViews(road, first, side) {
  const views = [];
  let station = 0;
  for (let i=1; i<road.points.length && views.length<6; i++) {
    const [x,z]=road.points[i-1], [bx,bz]=road.points[i];
    const length=Math.hypot(bx-x,bz-z);
    if (!length) continue;
    const dx=(bx-x)/length, dz=(bz-z)/length;
    const lateral=side*(roadHalfWidth(road)+1.25);
    while (views.length<6 && first+20*views.length<=station+length) {
      const distance=first+20*views.length, along=distance-station;
      const point=worldToLegacy(x+dx*along-dz*lateral,z+dz*along+dx*lateral);
      // Angle into the block, alternating along-street and cross-street views.
      const forward=[.8,.35,-.65,.8,-.4,-.8][views.length];
      const yaw=Math.atan2(dx*forward-dz*side,-dz*forward-dx*side);
      views.push({road:road.id,station:distance,...point,yaw});
    }
    station+=length;
  }
  return views;
}

export const urbanReviewViews = [
  ...reviewViews(ROAD_EDGES.find(r=>r.id==='local-downtown-market-avenue'),38,-1),
  ...reviewViews(ROAD_EDGES.find(r=>r.id==='local-neon-mile-cinema-street'),145,1),
];
