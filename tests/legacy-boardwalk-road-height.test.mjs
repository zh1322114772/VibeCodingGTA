import assert from 'node:assert/strict';
import {
  LEGACY_BOARDWALK_SURFACES,
  pointInRoadSurfaceQuad,
  REGIONAL_SIDEWALK_LIFT,
  legacyBoardwalkSurfaceHeight,
  regionalRoadMarkingHeight,
  regionalRoadSurfaceHeight,
  regionalWalkableSurfaceHeight,
  splitBoardwalkQuad,
} from '../src/world/road-surface.mjs';

const close = (actual, expected, message) => {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${message}: expected ${expected}, got ${actual}`);
};

assert.deepEqual(LEGACY_BOARDWALK_SURFACES, [
  { centerX: 0, centerY: -0.025, centerZ: -145, width: 1080, height: 0.16, depth: 42, top: 0.055 },
  { centerX: 0, centerY: 0.015, centerZ: -146, width: 1020, height: 0.12, depth: 9, top: 0.075 },
]);
assert.ok(Object.isFrozen(LEGACY_BOARDWALK_SURFACES));
assert.ok(LEGACY_BOARDWALK_SURFACES.every(Object.isFrozen));

// The outer legacy slab has a top at y=.055; the inset slab tops at y=.075.
close(regionalRoadSurfaceHeight(520, -145, 0), 0.075, 'outer slab pavement clearance');
close(regionalRoadMarkingHeight(520, -145, 0), 0.095, 'outer slab marking clearance');
close(regionalRoadSurfaceHeight(0, -146, 0), 0.095, 'inset slab pavement clearance');
close(regionalRoadMarkingHeight(0, -146, 0), 0.115, 'inset slab marking clearance');

// Slab edges are inclusive, matching their BoxGeometry footprint.
const across = [[100,0,-170],[112,0,-170],[130,50,-120],[118,50,-120]];
const strips = splitBoardwalkQuad(across);
assert.equal(strips.length,5);
for (const poly of strips) {
  for (const [x,y,z] of poly) {
    close(y,z+170,'interpolated terrain');
    if (z>=-166 && z<=-124) {
      const top=z>=-150.5 && z<=-141.5 ? .075 : .055;
      close(regionalRoadSurfaceHeight(x,z,0),top+.02,'cut pavement');
      close(regionalRoadMarkingHeight(x,z,0),top+.04,'cut marking');
    }
  }
}
const signedArea = poly => poly.reduce((sum,[x,,z],i)=>{
  const [u,,v]=poly[(i+1)%poly.length];
  return sum+(x*v-z*u)/2;
},0);
for(const quad of [across,[[532,0,-132],[546,0,-129],[545,0,-121],[530,0,-122]]]) {
  const areas=splitBoardwalkQuad(quad).map(signedArea);
  assert.ok(areas.every(area=>area>0));
  close(areas.reduce((a,b)=>a+b),signedArea(quad),'preserve asphalt area');
}
assert.equal(splitBoardwalkQuad(across.map(([x,y,z])=>[x+500,y,z])),null);
for (const [x, z] of [[540, -145], [-540, -145], [0, -166], [0, -124]]) {
  close(regionalRoadSurfaceHeight(x, z, 0), 0.075, `outer boundary ${x},${z}`);
  close(regionalRoadMarkingHeight(x, z, 0), 0.095, `outer marking boundary ${x},${z}`);
}
for (const [x, z] of [[510, -146], [-510, -146], [0, -150.5], [0, -141.5]]) {
  close(regionalRoadSurfaceHeight(x, z, 0), 0.095, `inset boundary ${x},${z}`);
  close(regionalRoadMarkingHeight(x, z, 0), 0.115, `inset marking boundary ${x},${z}`);
}

// Just outside the inset, the outer slab still raises the road; just outside
// the outer slab, the normal terrain-relative lift applies.
close(regionalRoadSurfaceHeight(510.0001, -146, 0), 0.075, 'outside inset width');
close(regionalRoadMarkingHeight(510.0001, -146, 0), 0.095, 'outside inset width marking');
close(regionalRoadSurfaceHeight(516.6, -141.4, 0), 0.075, 'reported Cycle 304 point');
close(regionalRoadMarkingHeight(516.6, -141.4, 0), 0.095, 'reported point marking');
close(regionalRoadSurfaceHeight(540.0001, -145, 0), 0.035, 'outside outer width');
close(regionalRoadMarkingHeight(540.0001, -145, 0), 0.055, 'outside outer width marking');
close(regionalRoadSurfaceHeight(0, -166.0001, 0), 0.035, 'outside outer depth');
close(regionalRoadMarkingHeight(0, -123.9999, 0), 0.055, 'outside outer depth marking');

// Terrain that already rises above the boardwalk keeps the normal road lifts.
close(regionalRoadSurfaceHeight(0, -146, 0.2), 0.235, 'high terrain pavement');
close(regionalRoadMarkingHeight(0, -146, 0.2), 0.255, 'high terrain marking');
close(legacyBoardwalkSurfaceHeight(520, -145, 0), 0.055, 'walkable outer slab top');
close(legacyBoardwalkSurfaceHeight(0, -146, 0), 0.075, 'walkable inset top');
close(legacyBoardwalkSurfaceHeight(600, -145, 0.2), 0.2, 'terrain outside boardwalk');

// Grounded support follows the highest rendered surface at road and sidewalk points.
close(REGIONAL_SIDEWALK_LIFT, 0.11, 'shared sidewalk lift');
close(regionalWalkableSurfaceHeight(516.6, -141.4, 0, { onRoad: true }), 0.075,
  'reported point follows raised asphalt');
close(regionalWalkableSurfaceHeight(520, -145, 0, { onSidewalk: true }), 0.11,
  'outer slab sidewalk support');
close(regionalWalkableSurfaceHeight(0, -146, 0, { onSidewalk: true }), 0.11,
  'inset slab sidewalk support');
close(regionalWalkableSurfaceHeight(520, -145, 0), 0.055,
  'outer slab pedestrian support');
close(regionalWalkableSurfaceHeight(0, -146, 0), 0.075,
  'inset slab pedestrian support');
close(regionalWalkableSurfaceHeight(600, -145, 0, { onSidewalk: true }), 0.11,
  'ordinary terrain sidewalk support');
close(regionalWalkableSurfaceHeight(600, -145, 0), 0,
  'ordinary terrain support');

const sidewalkQuad = [[0, 0], [4, 1], [3, 5], [-1, 4]];
assert.equal(pointInRoadSurfaceQuad(1.5, 2.5, sidewalkQuad), true, 'quad interior');
assert.equal(pointInRoadSurfaceQuad(0, 0, sidewalkQuad), true, 'quad boundary');
assert.equal(pointInRoadSurfaceQuad(4, 5, sidewalkQuad), false, 'outside sidewalk quad');
assert.equal(pointInRoadSurfaceQuad(0, 0, [[0, 0], [1, 1], [2, 2], [3, 3]]), false,
  'degenerate sidewalk quad');

for (const value of [Number.NaN, Infinity, -Infinity]) {
  assert.throws(() => legacyBoardwalkSurfaceHeight(value, 0, 0), RangeError);
  assert.throws(() => legacyBoardwalkSurfaceHeight(0, value, 0), RangeError);
  assert.throws(() => legacyBoardwalkSurfaceHeight(0, 0, value), RangeError);
  assert.throws(() => regionalRoadSurfaceHeight(value, 0, 0), RangeError);
  assert.throws(() => regionalRoadSurfaceHeight(0, value, 0), RangeError);
  assert.throws(() => regionalRoadSurfaceHeight(0, 0, value), RangeError);
  assert.throws(() => regionalRoadMarkingHeight(value, 0, 0), RangeError);
  assert.throws(() => regionalRoadMarkingHeight(0, value, 0), RangeError);
  assert.throws(() => regionalRoadMarkingHeight(0, 0, value), RangeError);
  assert.throws(() => regionalWalkableSurfaceHeight(value, 0, 0), RangeError);
  assert.throws(() => regionalWalkableSurfaceHeight(0, value, 0), RangeError);
  assert.throws(() => regionalWalkableSurfaceHeight(0, 0, value), RangeError);
  assert.throws(() => pointInRoadSurfaceQuad(value, 0, sidewalkQuad), RangeError);
}

console.log('Legacy boardwalk road-height checks passed.');
