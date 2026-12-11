import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS, roofSilhouetteAllowance } from '../src/world/buildings.mjs';
import { createUrbanRooftopCrown } from '../src/world/urban-rooftop-crowns.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from '../src/world/urban-building-massing.mjs';

const eligible = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile'].includes(parcel.hub)
  && ['art-deco', 'office-tower'].includes(parcel.kit) && parcel.height >= 10);

test('Art Deco and office-tower roofs receive deterministic stepped crowns', () => {
  const crowned = eligible.filter(parcel => createUrbanRooftopCrown(parcel).length > 0);
  assert.ok(eligible.length >= 100);
  assert.ok(crowned.length / eligible.length >= .65);
  for (const parcel of crowned) {
    const tiers = createUrbanRooftopCrown(parcel);
    const roof = urbanBuildingDimensionsAt(parcel.kit, .999, urbanBuildingVariantForParcel(parcel));
    assert.deepEqual(tiers, createUrbanRooftopCrown(parcel));
    assert.ok(parcel.kit === 'art-deco' ? [3, 4].includes(tiers.length) : [2, 3].includes(tiers.length));
    let previousTop = parcel.height;
    for (const tier of tiers) {
      assert.ok(tier.width > 0 && tier.width < parcel.width * roof.width);
      assert.ok(tier.depth > 0 && tier.depth < parcel.depth * roof.depth);
      assert.ok(tier.baseY >= previousTop - 1e-6);
      previousTop = tier.baseY + tier.height;
      assert.ok(previousTop <= parcel.height + roofSilhouetteAllowance(parcel) + 1e-6,
        `${parcel.id} crown must fit the roof clearance envelope`);
      assert.match(tier.color, /^#[0-9a-f]{6}$/i);
    }
  }
  for (const hub of ['downtown', 'neon-mile']) {
    const district = eligible.filter(parcel => parcel.hub === hub);
    const districtCrowned = district.filter(parcel => createUrbanRooftopCrown(parcel).length > 0);
    const profiles = new Set(districtCrowned.map(parcel => `${parcel.kit}:${createUrbanRooftopCrown(parcel)
      .map(tier => (tier.width / parcel.width).toFixed(2)).join(',')}`));
    assert.ok(districtCrowned.length / district.length >= .6, `${hub} roofs meet the coverage gate`);
    assert.ok(profiles.size >= 4, `${hub} uses several stable crown profiles`);
    for (const kit of ['art-deco', 'office-tower']) {
      const kitProfiles = new Set(districtCrowned.filter(parcel => parcel.kit === kit)
        .map(parcel => createUrbanRooftopCrown(parcel).map(tier => (tier.width / parcel.width).toFixed(2)).join(',')));
      assert.ok(kitProfiles.size >= 2, `${hub} ${kit} roofs vary their profiles`);
    }
  }
});

test('residential and unsupported roofs keep their own silhouette families', () => {
  assert.deepEqual(createUrbanRooftopCrown({ kit: 'detached-house' }), []);
  assert.deepEqual(createUrbanRooftopCrown({ kit: 'rural' }), []);
  assert.deepEqual(createUrbanRooftopCrown({ kit: 'hangar' }), []);
});

test('midrise commercial and apartment roofs keep a valid single-tier profile', () => {
  const lowerRise = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile'].includes(parcel.hub)
    && ['midrise-commercial', 'apartment'].includes(parcel.kit) && parcel.height >= 10);
  assert.ok(lowerRise.length > 0);
  const crowned = lowerRise.filter(parcel => createUrbanRooftopCrown(parcel).length > 0);
  assert.ok(crowned.length > 0);
  for (const parcel of lowerRise) {
    const tiers = createUrbanRooftopCrown(parcel);
    assert.ok(tiers.length <= 1);
    assert.deepEqual(tiers, createUrbanRooftopCrown(parcel));
    for (const tier of tiers) {
      assert.ok(tier.baseY + tier.height <= parcel.height + roofSilhouetteAllowance(parcel) + 1e-6);
    }
  }
});

test('roof crowns fit the top footprint for all four massing variants', () => {
  const covered = new Set();
  for (let index = 0; index < 100; index += 1) {
    const parcel = { id: `crown-variant-${index}`, kit: 'art-deco', width: 24, depth: 20, height: 30, palette: 0 };
    const variant = urbanBuildingVariantForParcel(parcel);
    const tiers = createUrbanRooftopCrown(parcel);
    if (!tiers.length) continue;
    covered.add(variant);
    const roof = urbanBuildingDimensionsAt(parcel.kit, .999, variant);
    assert.ok(tiers.every(tier => tier.width <= parcel.width * roof.width + 1e-6
      && tier.depth <= parcel.depth * roof.depth + 1e-6));
  }
  assert.deepEqual(covered, new Set([0, 1, 2, 3]));
});

test('Neon Mile crown silhouettes add a fourth repeatable profile without losing tiers', () => {
  const profiles = new Set();
  const parcels = Array.from({ length: 128 }, (_, index) => ({
    id: `neon-roof-rhythm-${index}`, hub: 'neon-mile', kit: 'art-deco',
    width: 20, depth: 18, height: 30, palette: index % 4,
  }));
  for (const parcel of parcels) {
    const tiers = createUrbanRooftopCrown(parcel);
    assert.deepEqual(tiers, createUrbanRooftopCrown(parcel));
    if (!tiers.length) continue;
    assert.ok(tiers.length >= 3, 'eligible Deco fronts retain a three-tier minimum crown');
    profiles.add(tiers.map(tier => `${(tier.width / parcel.width).toFixed(3)}:${(tier.depth / parcel.depth).toFixed(3)}`).join('|'));
  }
  assert.ok(profiles.size >= 4, `crown silhouettes vary across eligible parcels (${profiles.size})`);
});

test('urban roof-crown layout rejects invalid supported parcels', () => {
  assert.throws(() => createUrbanRooftopCrown({ id: 'bad', kit: 'office-tower',
    width: 0, depth: 12, height: 30 }), RangeError);
});
