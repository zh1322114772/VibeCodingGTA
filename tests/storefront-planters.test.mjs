import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { blocksWalking } from '../src/world/building-collision.mjs';
import { createStorefrontPlanters } from '../src/world/storefront-planters.mjs';

test('commercial storefronts receive layered planted beds outside the entry and sidewalk paths', () => {
  const commercial = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
    && ['art-deco', 'midrise-commercial'].includes(parcel.kit));
  assert.ok(commercial.length >= 250, 'the denser district should preserve its planted storefront frontages');
  for (const parcel of commercial) {
    const planters = createStorefrontPlanters(parcel);
    assert.equal(planters.length, 4, `${parcel.id} should receive entry and street-edge planting beds`);
    assert.deepEqual(planters, createStorefrontPlanters(parcel));
    assert.equal(planters[0].localX, -planters[1].localX);
    assert.equal(planters[2].localX, -planters[3].localX);
    assert.deepEqual(planters.map(bed => bed.role), [
      'entry-left', 'entry-right', 'street-edge-left', 'street-edge-right',
    ]);
    for (const bed of planters) {
      const innerEdge = Math.abs(bed.localX) - bed.width / 2;
      assert.ok(innerEdge >= 1.45, `${parcel.id} bed must leave the 1.4 m center entry path clear`);
      assert.ok(bed.localZ + bed.depth / 2 <= parcel.depth / 2 + 3.2 - .6,
        `${parcel.id} bed must stay behind the sidewalk edge`);
      assert.ok(bed.height > .3 && bed.height < .5);
      assert.match(bed.stoneColor, /^#[0-9a-f]{6}$/i);
      assert.match(bed.foliageColor, /^#[0-9a-f]{6}$/i);
      assert.match(bed.bloomColor, /^#[0-9a-f]{6}$/i);
    }
  }
  assert.equal(createStorefrontPlanters({ kit: 'detached-house' }).length, 0);
});

test('storefront planter variation is deterministic across stone, foliage, and flowers', () => {
  const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
    && ['art-deco', 'midrise-commercial'].includes(parcel.kit));
  for (const field of ['stoneColor', 'foliageColor', 'bloomColor']) {
    assert.ok(new Set(parcels.map(parcel => createStorefrontPlanters(parcel)[0][field])).size >= 4,
      `${field} should vary across the district`);
  }
});

test('storefront planter layout rejects invalid frontage dimensions', () => {
  assert.throws(() => createStorefrontPlanters({ id: 'bad', kit: 'art-deco', width: 0, depth: 10 }), RangeError);
});

test('raised planters are collidable while a player-sized entry route stays clear', () => {
  const parcel = BUILDING_PARCELS.find(item => item.hub === 'neon-mile' && item.kit === 'art-deco');
  const planters = createStorefrontPlanters(parcel);
  const [centerX, centerZ] = parcel.center;
  const cosine = Math.cos(parcel.rotation), sine = Math.sin(parcel.rotation);
  const toWorld = (localX, localZ) => ({
    x: centerX + cosine * localX + sine * localZ,
    z: centerZ - sine * localX + cosine * localZ,
  });
  for (const bed of planters) {
    const center = toWorld(bed.localX, bed.localZ);
    const planter = { id: `parcel-v2-planter-${parcel.id}`, x: center.x, z: center.z,
      width: bed.width, depth: bed.depth, rotation: parcel.rotation };
    assert.equal(blocksWalking(planter, center.x, center.z, .1), true);
  }
  const entry = toWorld(0, parcel.depth / 2 + 1.55);
  assert.ok(planters.every(bed => {
    const center = toWorld(bed.localX, bed.localZ);
    const planter = { id: `parcel-v2-planter-${parcel.id}`, x: center.x, z: center.z,
      width: bed.width, depth: bed.depth, rotation: parcel.rotation };
    return !blocksWalking(planter, entry.x, entry.z, .48);
  }), 'planters must leave room for the 0.96 m player capsule on the entry path');
});
