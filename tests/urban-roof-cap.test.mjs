import test from 'node:test';
import assert from 'node:assert/strict';
import { urbanRoofCapDimensions, urbanRoofCrownTiers } from '../src/world/urban-roof-cap.mjs';

const URBAN_KITS = ['office-tower', 'art-deco', 'midrise-commercial', 'apartment'];

test('urban roof caps closely follow the final massing tier with matching full/proxy dimensions', () => {
  for (const kit of URBAN_KITS) {
    const parcel = { kit, width: 40, depth: 30 };
    const topTier = { width: 13.6, depth: 11.7 };
    const fullDetailCap = urbanRoofCapDimensions(parcel, topTier);
    const proxyCap = urbanRoofCapDimensions(parcel, { ...topTier });

    assert.deepEqual(fullDetailCap, proxyCap);
    assert.ok(Math.abs(fullDetailCap.width - topTier.width - .12) < 1e-9);
    assert.ok(Math.abs(fullDetailCap.depth - topTier.depth - .12) < 1e-9);
    assert.equal(fullDetailCap.thickness, .2);
    assert.equal(fullDetailCap.centerYOffset, .1);
    assert.ok(fullDetailCap.width < parcel.width);
    assert.ok(fullDetailCap.depth < parcel.depth);
  }
});

test('non-urban roof kits retain their existing cap sizing path', () => {
  assert.equal(urbanRoofCapDimensions(
    { kit: 'detached-house', width: 16, depth: 14 },
    { width: 12, depth: 10 },
  ), null);
});

test('urban roof cap inputs reject invalid footprints', () => {
  assert.throws(() => urbanRoofCapDimensions(null, { width: 8, depth: 8 }), TypeError);
  assert.throws(() => urbanRoofCapDimensions({ kit: 'office-tower', width: 0, depth: 8 }, { width: 8, depth: 8 }), RangeError);
  assert.throws(() => urbanRoofCapDimensions({ kit: 'office-tower', width: 8, depth: 8 }, { width: 9, depth: 8 }), RangeError);
});

test('office and art-deco crown tiers stay inside the final massing tier and stack flush', () => {
  for (const kit of ['office-tower', 'art-deco']) {
    const parcel = { kit, width: 40, depth: 30 };
    const topTier = { width: 13.6, depth: 11.7 };
    const cap = urbanRoofCapDimensions(parcel, topTier);
    const tiers = urbanRoofCrownTiers(parcel, topTier);
    assert.equal(tiers.length, kit === 'office-tower' ? 2 : 3);

    let previousTop = cap.thickness;
    for (const tier of tiers) {
      assert.ok(tier.width <= topTier.width);
      assert.ok(tier.depth <= topTier.depth);
      assert.ok(Math.abs(tier.centerYOffset - tier.height / 2 - previousTop) < 1e-9);
      previousTop = tier.centerYOffset + tier.height / 2;
    }
    assert.ok(previousTop < 2.1, 'crown remains within the authored roof silhouette allowance');
  }
});
