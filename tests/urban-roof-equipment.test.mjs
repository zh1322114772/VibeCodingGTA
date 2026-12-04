import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS, roofSilhouetteAllowance } from '../src/world/buildings.mjs';
import { createUrbanRoofEquipment } from '../src/world/urban-roof-equipment.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from '../src/world/urban-building-massing.mjs';

const eligible = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile'].includes(parcel.hub)
  && ['art-deco', 'office-tower'].includes(parcel.kit) && parcel.height >= 18);

test('Downtown and Neon Mile tall roofs gain varied, deterministic skyline equipment', () => {
  assert.ok(eligible.length >= 200);
  const equipped = eligible.filter(parcel => createUrbanRoofEquipment(parcel).length > 0);
  assert.ok(equipped.length / eligible.length >= .72);
  for (const parcel of equipped) {
    const parts = createUrbanRoofEquipment(parcel);
    const roof = urbanBuildingDimensionsAt(parcel.kit, .999, urbanBuildingVariantForParcel(parcel));
    assert.deepEqual(parts, createUrbanRoofEquipment(parcel));
    assert.ok(parts.length >= 4);
    for (const part of parts) {
      assert.ok(part.width > 0 && part.height > 0 && part.depth > 0);
      assert.ok(Math.abs(part.localX) + part.width / 2 <= parcel.width * roof.width / 2 - .12 + 1e-6);
      assert.ok(Math.abs(part.localZ) + part.depth / 2 <= parcel.depth * roof.depth / 2 - .12 + 1e-6);
      assert.ok(part.baseY >= .28);
      assert.ok(part.baseY + part.height <= roofSilhouetteAllowance(parcel) - .06 + 1e-6);
      assert.match(part.color, /^#[0-9a-f]{6}$/i);
      assert.ok(['box', 'cylinder'].includes(part.shape));
    }
  }
  assert.ok(equipped.some(parcel => createUrbanRoofEquipment(parcel).some(part => part.shape === 'cylinder')));

  for (const hub of ['downtown', 'neon-mile']) {
    const district = eligible.filter(parcel => parcel.hub === hub);
    const districtEquipped = district.filter(parcel => createUrbanRoofEquipment(parcel).length);
    assert.ok(districtEquipped.length / district.length >= .72, `${hub} equipment coverage`);
    const profiles = new Set(districtEquipped.map(parcel => createUrbanRoofEquipment(parcel)[0].role));
    assert.ok(profiles.size >= 2, `${hub} should show more than one roof profile`);
    for (const kit of ['art-deco', 'office-tower']) {
      assert.ok(districtEquipped.some(parcel => parcel.kit === kit), `${hub} ${kit} roofs are represented`);
    }
  }
});

test('residential and non-metropolitan roofs keep their own designs', () => {
  assert.deepEqual(createUrbanRoofEquipment({ kit: 'apartment', hub: 'neon-mile' }), []);
  assert.deepEqual(createUrbanRoofEquipment({ kit: 'office-tower', hub: 'palm-heights' }), []);
  assert.deepEqual(createUrbanRoofEquipment(null), []);
});

test('supported rooftop equipment rejects incomplete building geometry', () => {
  assert.throws(() => createUrbanRoofEquipment({ id: 'bad', hub: 'downtown', kit: 'office-tower',
    width: 0, depth: 12, height: 30 }), RangeError);
});

test('roof equipment stays inside all four parcel-specific roof footprints', () => {
  const covered = new Set();
  for (let index = 0; index < 200; index += 1) {
    const parcel = { id: `equipment-variant-${index}`, hub: 'downtown', kit: 'office-tower', width: 24, depth: 20, height: 30, palette: 0 };
    const variant = urbanBuildingVariantForParcel(parcel);
    const parts = createUrbanRoofEquipment(parcel);
    if (!parts.length) continue;
    covered.add(variant);
    const roof = urbanBuildingDimensionsAt(parcel.kit, .999, variant);
    for (const part of parts) {
      assert.ok(Math.abs(part.localX) + part.width / 2 <= parcel.width * roof.width / 2 - .12 + 1e-6);
      assert.ok(Math.abs(part.localZ) + part.depth / 2 <= parcel.depth * roof.depth / 2 - .12 + 1e-6);
    }
  }
  assert.deepEqual(covered, new Set([0, 1, 2, 3]));
});
