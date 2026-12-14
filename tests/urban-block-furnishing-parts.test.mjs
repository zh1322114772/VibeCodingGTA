import test from 'node:test';
import assert from 'node:assert/strict';
import { urbanBlockFurnishingParts } from '../src/world/urban-block-furnishing-parts.mjs';

const feature = (kind, width = 3.2, depth = 3.2, height = 4.6) => ({ kind, width, depth, height });

test('all authored furnishing component transforms retain their detailed multi-part shapes', () => {
  const expectedCounts = { fountain: 3, sculpture: 2, raisedBed: 9, landscapeBed: 13, gardenIsland: 15, tree: 1, bench: 4, lamp: 2 };
  for (const [kind, count] of Object.entries(expectedCounts)) {
    const parts = urbanBlockFurnishingParts(feature(kind));
    assert.equal(parts.length, count, `${kind} keeps all authored pieces`);
    assert.ok(parts.every(part => ['box', 'cylinder', 'foliage'].includes(part.geometry)
      || part.geometry.startsWith('tree:')));
    assert.ok(parts.every(part => typeof part.material === 'string'));
    assert.ok(parts.every(part => part.position.length === 3 && part.position.every(Number.isFinite)));
    assert.ok(parts.every(part => part.scale.length === 3 && part.scale.every(value => Number.isFinite(value) && value > 0)));
    assert.ok(Object.isFrozen(parts) && parts.every(part => Object.isFrozen(part.position) && Object.isFrozen(part.scale)));
  }
});

test('urban furnishing trees use the streamed species models with deterministic district variety', () => {
  const downtown = Array.from({ length: 16 }, (_, seed) => urbanBlockFurnishingParts({
    ...feature('tree'), district: 'downtown', seed,
  })[0]);
  const neon = Array.from({ length: 16 }, (_, seed) => urbanBlockFurnishingParts({
    ...feature('tree'), district: 'neon-mile', seed,
  })[0]);
  const geometryIds = [...downtown, ...neon].map(part => part.geometry.slice('tree:'.length));
  const supportedSpecies = new Set([
    'oak', 'flowering-tree', 'broadleaf-shade', 'cypress', 'ornamental-palm', 'fan-palm',
  ]);

  assert.ok(downtown.every(part => supportedSpecies.has(part.geometry.slice('tree:'.length))));
  assert.ok(neon.every(part => supportedSpecies.has(part.geometry.slice('tree:'.length))));
  assert.equal(new Set(downtown.map(part => part.geometry)).size, 4,
    'Downtown uses four supported tree species');
  assert.equal(new Set(neon.map(part => part.geometry)).size, 4,
    'Neon Mile uses four supported tree species');
  assert.ok(new Set(geometryIds).size >= 6, 'the two districts retain distinct planting character');
  assert.ok(new Set(downtown.map(part => part.scale[1])).size >= 4,
    'tree height varies deterministically across planted sites');
  assert.equal(
    JSON.stringify(urbanBlockFurnishingParts({ ...feature('tree'), district: 'downtown', seed: 19 })),
    JSON.stringify(urbanBlockFurnishingParts({ ...feature('tree'), district: 'downtown', seed: 19 })),
    'the same planted tree seed produces the same model and dimensions',
  );
});

test('garden islands contain mature canopy and layered planting within the raised edge', () => {
  const width = 10.2, depth = 8.2;
  const parts = urbanBlockFurnishingParts(feature('gardenIsland', width, depth, 6.8));
  const canopy = parts.filter(part => part.geometry === 'foliage');
  const trunk = parts.find(part => part.geometry === 'cylinder');
  assert.equal(canopy.length, 9, 'each island combines a tree canopy with a planted understory');
  assert.ok(trunk, 'each island has a visible tree trunk');
  assert.ok(Math.max(...canopy.map(part => part.position[1] + part.scale[1])) >= 6.6,
    'the canopy rises above the low planting so the island reads at street distance');
  assert.ok(new Set(canopy.map(part => part.material)).size > 1,
    'the tree and understory use varied foliage tones');
  for (const part of parts) {
    const extentX = part.geometry === 'foliage' ? part.scale[0] : part.scale[0] / 2;
    const extentZ = part.geometry === 'foliage' ? part.scale[2] : part.scale[2] / 2;
    assert.ok(Math.abs(part.position[0]) + extentX <= width / 2,
      'the canopy, planting, and edging fit the island width');
    assert.ok(Math.abs(part.position[2]) + extentZ <= depth / 2,
      'the canopy, planting, and edging fit the island depth');
  }
});

test('landscape beds layer low varied planting over mulch within compact edging', () => {
  const width = 8, depth = 4.5;
  const parts = urbanBlockFurnishingParts(feature('landscapeBed', width, depth, .2));
  const mulch = parts.find(part => part.material === 'mulch');
  const foliage = parts.filter(part => part.geometry === 'foliage');

  assert.ok(mulch, 'the bed uses a thin mulch surface');
  assert.equal(foliage.length, 8, 'the planting stays detailed with a restrained component count');
  assert.ok(new Set(foliage.map(part => part.material)).size > 1, 'leaf tones vary through the planting');
  assert.ok(Math.max(...foliage.map(part => part.position[1] + part.scale[1]))
    > Math.max(...foliage.map(part => part.position[1] - part.scale[1])) + .3,
  'the planting has a clear low and taller layer');
  for (const part of parts) {
    const extentX = part.geometry === 'foliage' ? part.scale[0] : part.scale[0] / 2;
    const extentZ = part.geometry === 'foliage' ? part.scale[2] : part.scale[2] / 2;
    assert.ok(Math.abs(part.position[0]) + extentX <= width / 2,
      'every plant and edging piece stays within the bed width');
    assert.ok(Math.abs(part.position[2]) + extentZ <= depth / 2,
      'every plant and edging piece stays within the bed depth');
  }
});

test('raised beds layer varied foliage over a soil insert within the planter footprint', () => {
  const width = 3.8, depth = 2.1;
  const parts = urbanBlockFurnishingParts(feature('raisedBed', width, depth, .65));
  const soil = parts.find(part => part.material === 'mulch');
  const foliage = parts.filter(part => part.geometry === 'foliage');

  assert.ok(soil, 'the bed has a visible soil layer inside its stone rim');
  assert.equal(foliage.length, 7, 'the bed uses a compact mix of taller and lower plants');
  assert.ok(new Set(foliage.map(part => part.material)).size > 1, 'leaf tones vary through the planting');
  const soilTop = soil.position[1] + soil.scale[1] / 2;
  assert.ok(foliage.every(part => part.position[1] + part.scale[1] > soilTop + .08),
    'every plant emerges visibly above the soil insert');
  assert.ok(Math.max(...foliage.map(part => part.position[1] + part.scale[1]))
    > Math.max(...foliage.map(part => part.position[1] - part.scale[1])) + .35,
  'the planting has clear height layers');
  for (const part of [...foliage, soil]) {
    const extentX = part.geometry === 'foliage' ? part.scale[0] : part.scale[0] / 2;
    const extentZ = part.geometry === 'foliage' ? part.scale[2] : part.scale[2] / 2;
    assert.ok(Math.abs(part.position[0]) + extentX <= width / 2,
      'every plant and soil insert stays within the bed width');
    assert.ok(Math.abs(part.position[2]) + extentZ <= depth / 2,
      'every plant and soil insert stays within the bed depth');
  }
});

test('furnishing component planner rejects unsupported and dimensionless features', () => {
  assert.throws(() => urbanBlockFurnishingParts(null), TypeError);
  assert.throws(() => urbanBlockFurnishingParts(feature('unknown')), TypeError);
  assert.throws(() => urbanBlockFurnishingParts(feature('tree', 0)), TypeError);
});

test('flower heads have grounded stems inside the original planting envelope',async()=>{
  const THREE=await import('three');
  const {urbanBloomGeometry}=await import('../src/world/urban-planting.mjs');
  const geometry=urbanBloomGeometry(THREE);
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const flowers=urbanBlockFurnishingParts(feature('flowerCluster',1.8,1.8,.82))
    .filter(p=>p.geometry==='bloom');
  assert.equal(flowers.length,5);
  assert.equal(new Set(flowers.map(f=>f.material)).size,3);
  for(const flower of flowers){
    const [x,y,z]=flower.position,[sx,sy,sz]=flower.scale;
    assert.equal(y+min.y*sy,0);
    assert.ok(y+max.y*sy<=.82);
    assert.ok(Math.abs(x)+sx*Math.max(-min.x,max.x)<.9);
    assert.ok(Math.abs(z)+sz*Math.max(-min.z,max.z)<.9);
  }
  geometry.dispose();
});

test('lamp posts meet the lamp head without floating above grade', () => {
  const [post, head] = urbanBlockFurnishingParts(feature('lamp'));
  assert.equal(post.position[1] - post.scale[1]/2, 0);
  assert.ok(post.position[1] + post.scale[1]/2 >= head.position[1] - head.scale[1]/2);
});
