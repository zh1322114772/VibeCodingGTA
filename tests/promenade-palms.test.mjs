import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ROAD_EDGES, legacyToWorld } from '../src/world/manifest.mjs';
import { isRoadCorridorClear } from '../src/world/road-surface.mjs';
import { createRoadsideClearance, planPromenadePalms, palmCrownGeometry } from '../src/world/promenade-palms.mjs';

test('promenade palms clear the full carriageway at crossings and on the waterfront bend', () => {
  const clear = createRoadsideClearance(ROAD_EDGES);
  const roads = ROAD_EDGES.filter(r=>!r.bridge);
  function available(x,z) {
    const p = legacyToWorld(x,z);
    return clear(p.x,p.z,1.5);
  }
  assert.equal(available(120,-130),false);
  assert.equal(available(70,22),false);
  const sites = planPromenadePalms(available);
  assert.ok(sites.length >= 90);
  assert.deepEqual(planPromenadePalms(available),sites);
  for (const site of sites) {
    const p = legacyToWorld(site.x,site.z);
    assert.ok(isRoadCorridorClear(roads,p.x,p.z,1.5));
    assert.ok(sites.every(s=>s===site || Math.hypot(s.x-site.x,s.z-site.z)>=8));
  }
});

test('wide roads reserve the outside lanes and ignore overhead bridge decks', () => {
  const ground = { points:[[0,0],[50,0]], pavedWidthM:16 };
  const clear = createRoadsideClearance([ground,{points:[[30,0],[30,90]],bridge:true}]);
  assert.equal(clear(30,7.8,.2),false);
  assert.equal(clear(30,9,.2),true);
  assert.equal(clear(55,0,.2),false);
});

test('the palm crown meets the trunk and has finite coloured normals', () => {
  const geo = palmCrownGeometry(THREE);
  const { position, normal, color } = geo.attributes;
  assert.equal(position.count,color.count);
  assert.ok(normal.array.every(Number.isFinite));
  assert.ok(geo.index.count/3 <= 200);
  for (let i=0;i<position.count;i+=18) {
    assert.ok(Math.hypot(position.getX(i),position.getZ(i))<.05);
    assert.ok(position.getY(i)<4);
  }
  geo.dispose();
});
