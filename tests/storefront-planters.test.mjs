import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS, parcelIntersectsRoads } from '../src/world/buildings.mjs';
import { blocksWalking } from '../src/world/building-collision.mjs';
import { renderedLocalOffsetToWorld } from '../src/world/map-geometry.mjs';
import { createNeonMileForecourt, createStorefrontPlanters } from '../src/world/storefront-planters.mjs';

test('commercial storefronts receive layered planted beds outside the entry and sidewalk paths', () => {
  const commercial = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
    && ['art-deco', 'midrise-commercial'].includes(parcel.kit));
  assert.ok(commercial.length >= 250, 'the denser district should preserve its planted storefront frontages');
  let retainedBeds = 0;
  for (const parcel of commercial) {
    const planters = createStorefrontPlanters(parcel);
    retainedBeds += planters.length;
    assert.ok(planters.length <= 4, `${parcel.id} should keep its authored planter limit`);
    assert.deepEqual(planters, createStorefrontPlanters(parcel));
    assert.ok(planters.length >= 2, `${parcel.id} should retain planting where the road layout permits it`);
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
  assert.ok(retainedBeds >= commercial.length * 4 * .95,
    'road-safe filtering should preserve at least 95% of the intended Neon Mile beds');
  assert.equal(createStorefrontPlanters({ kit: 'detached-house' }).length, 0);
});

test('every rendered storefront planter clears the paved road corridor', () => {
  let total = 0;
  for (const parcel of BUILDING_PARCELS) {
    for (const bed of createStorefrontPlanters(parcel)) {
      total += 1;
      const offset = renderedLocalOffsetToWorld(parcel.rotation, bed.localX, bed.localZ);
      const center = [parcel.center[0] + offset.x, parcel.center[1] + offset.z];
      assert.equal(parcelIntersectsRoads({
        center,
        width: bed.width,
        depth: bed.depth,
        rotation: parcel.rotation,
      }, undefined, .5), false, `${parcel.id}-${bed.role} must clear every paved road`);
    }
  }
  assert.ok(total > 4_800, 'road clearance should preserve the broad planted frontage network');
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

test('Downtown and Neon Mile tower and apartment setbacks receive planted entrance courts', () => {
  const frontages = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile'].includes(parcel.hub)
    && ['office-tower', 'apartment'].includes(parcel.kit));
  assert.ok(frontages.length >= 250);
  let retainedBeds = 0;
  for (const parcel of frontages) {
    const beds = createStorefrontPlanters(parcel);
    retainedBeds += beds.length;
    assert.ok(beds.length >= 2 && beds.length <= 4, `${parcel.id} keeps safe parts of its entrance court`);
    assert.deepEqual(beds, createStorefrontPlanters(parcel));
    for (const bed of beds) {
      assert.ok(Math.abs(bed.localX) - bed.width / 2 >= 1.45,
        `${parcel.id} leaves the centered door approach clear`);
      assert.ok(bed.localZ + bed.depth / 2 <= parcel.depth / 2 + 3.2 - .6,
        `${parcel.id} stays clear of the sidewalk margin`);
    }
  }
  assert.ok(retainedBeds >= frontages.length * 4 * .95,
    'road-safe filtering should preserve at least 95% of Downtown and Neon Mile tower beds');
  assert.deepEqual(createStorefrontPlanters({ kit: 'office-tower', hub: 'port-azure',
    id: 'port-office', width: 20, depth: 18 }), []);
});

test('Neon Mile mixes three patterned public courts with planted lawn frontages', () => {
  const urbanFrontages = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
    && ['art-deco', 'midrise-commercial', 'office-tower', 'apartment'].includes(parcel.kit));
  const selected = urbanFrontages.map(parcel => [parcel, createNeonMileForecourt(parcel)])
    .filter(([, forecourt]) => forecourt);
  const share = selected.length / urbanFrontages.length;
  assert.ok(share >= .82 && share <= .87, `expected planted courts on towers/apartments and three quarters of shops, got ${share}`);
  const commercial = urbanFrontages.filter(parcel => ['art-deco', 'midrise-commercial'].includes(parcel.kit));
  const commercialCourtShare = commercial.filter(parcel => createNeonMileForecourt(parcel)).length / commercial.length;
  assert.ok(commercialCourtShare >= .71 && commercialCourtShare <= .79,
    `commercial frontage should retain an open planted share, got ${commercialCourtShare}`);
  assert.ok(urbanFrontages.filter(parcel => ['office-tower', 'apartment'].includes(parcel.kit))
    .every(parcel => createNeonMileForecourt(parcel)), 'tower and apartment entries should not open onto featureless turf');
  assert.ok(urbanFrontages.some(parcel => !createNeonMileForecourt(parcel)),
    'some commercial forecourts should remain planted open space');
  const treatments = new Set(selected.map(([, forecourt]) => forecourt.treatment));
  assert.deepEqual([...treatments].sort(), ['coral-shell-grid', 'limestone-ashlar', 'terracotta-running-bond']);
  for (const [parcel, forecourt] of selected) {
    assert.deepEqual(forecourt, createNeonMileForecourt(parcel));
    assert.ok(['coral-shell-grid', 'limestone-ashlar', 'terracotta-running-bond'].includes(forecourt.treatment));
    assert.equal(forecourt.stagger, forecourt.treatment !== 'limestone-ashlar');
    assert.match(forecourt.color, /^#[0-9a-f]{6}$/i);
    assert.equal(forecourt.pathHalfWidth, .7);
    assert.ok(forecourt.halfWidth <= Math.min(parcel.width, parcel.frontageWidth ?? parcel.width) / 2 - .55);
    assert.ok(forecourt.halfWidth > forecourt.pathHalfWidth);
    assert.ok(forecourt.startZ >= parcel.depth / 2);
    assert.ok(forecourt.endZ <= parcel.depth / 2 + 3.05);
    assert.ok(forecourt.tileWidth >= 1.7 && forecourt.tileWidth <= 2.79);
    assert.ok(forecourt.tileDepth >= .68 && forecourt.tileDepth <= 1.2);
  }
  assert.equal(createNeonMileForecourt({ hub: 'rural', kit: 'art-deco' }), null);
  assert.throws(() => createNeonMileForecourt({ hub: 'neon-mile', id: 'bad', kit: 'art-deco', width: 0, depth: 10 }), RangeError);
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
