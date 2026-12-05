import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { createCommercialBalconies } from '../src/world/commercial-balconies.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from '../src/world/urban-building-massing.mjs';

const neonCommercial = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
  && ['art-deco', 'midrise-commercial'].includes(parcel.kit));

test('Neon Mile commercial facades receive deterministic upper-floor balconies', () => {
  const balconyBuildings = neonCommercial.filter(parcel => createCommercialBalconies(parcel).length > 0);
  assert.ok(neonCommercial.length >= 250, 'the denser district should retain its balcony-ready storefronts');
  assert.ok(balconyBuildings.length >= 100, 'dimensional balcony detail should break most storefront wall repeats');
  for (const parcel of balconyBuildings) {
    const balconies = createCommercialBalconies(parcel);
    assert.deepEqual(balconies, createCommercialBalconies(parcel));
    assert.ok(balconies.length >= 1 && balconies.length <= 2);
    for (const balcony of balconies) {
      const wall = urbanBuildingDimensionsAt(parcel.kit, balcony.localY / parcel.height, urbanBuildingVariantForParcel(parcel));
      assert.ok(Math.abs(balcony.localX) + balcony.width / 2 < parcel.width * wall.width / 2,
        `${parcel.id} balcony must fit its stepped frontage`);
      assert.equal(balcony.frontFaceOffset, parcel.depth * wall.depth / 2,
        `${parcel.id} balcony must touch the wall depth at its floor`);
      assert.ok(balcony.localY > 3 && balcony.localY + balcony.railHeight < parcel.height,
        `${parcel.id} balcony and rail must fit above the entrance floor`);
      assert.ok(balcony.depth >= .9 && balcony.depth < 1.2);
      assert.ok(balcony.doorWidth >= 1.6 && balcony.doorWidth <= 1.8);
      assert.ok(balcony.doorWidth < balcony.width);
      assert.equal(balcony.doorHeight, 2.2);
      assert.match(balcony.deckColor, /^#[0-9a-f]{6}$/i);
      assert.match(balcony.railColor, /^#[0-9a-f]{6}$/i);
    }
  }
});

test('residential and low-rise parcels do not receive commercial balcony hardware', () => {
  assert.deepEqual(createCommercialBalconies({ kit: 'detached-house' }), []);
  assert.deepEqual(createCommercialBalconies({ id: 'short-shop', kit: 'art-deco',
    width: 24, depth: 16, height: 8 }), []);
});

test('commercial balconies stay within all four deterministic wall profiles', () => {
  const covered = new Set();
  for (let index = 0; index < 400; index += 1) {
    const parcel = { id: `balcony-variant-${index}`, kit: 'art-deco', width: 24, depth: 18, height: 30 };
    const variant = urbanBuildingVariantForParcel(parcel);
    const balconies = createCommercialBalconies(parcel);
    if (!balconies.length) continue;
    covered.add(variant);
    for (const balcony of balconies) {
      const wall = urbanBuildingDimensionsAt(parcel.kit, balcony.localY / parcel.height, variant);
      assert.ok(Math.abs(balcony.localX) + balcony.width / 2 <= parcel.width * wall.width / 2 + 1e-6);
      assert.equal(balcony.frontFaceOffset, parcel.depth * wall.depth / 2);
    }
  }
  assert.deepEqual(covered, new Set([0, 1, 2, 3]));
});

test('commercial balcony layout rejects invalid parcel dimensions', () => {
  assert.throws(() => createCommercialBalconies({ id: 'bad', kit: 'midrise-commercial',
    width: 0, depth: 10, height: 18 }), RangeError);
});
