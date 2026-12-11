import test from 'node:test';
import assert from 'node:assert/strict';
import { createUrbanFacadeRelief } from '../src/world/urban-facade-relief.mjs';
import { urbanBuildingProfile, urbanBuildingVariantForParcel } from '../src/world/urban-building-massing.mjs';

test('urban-core facade relief wraps all four walls with deterministic bands and piers', () => {
  const parcel = {
    id: 'parcel-v2-neon-mile-arts-10', hub: 'neon-mile', kit: 'office-tower',
    width: 18, depth: 16, height: 28,
  };
  const details = createUrbanFacadeRelief(parcel);
  assert.deepEqual(details, createUrbanFacadeRelief(parcel));
  assert.deepEqual(new Set(details.filter(detail => detail.kind === 'cornice').map(detail => detail.yaw)),
    new Set([0, Math.PI, Math.PI / 2, -Math.PI / 2]));
  assert.equal(details.filter(detail => detail.kind === 'floor-band').length, 4 * 8);
  assert.ok(details.filter(detail => detail.kind === 'pier').length >= 4 * urbanBuildingProfile(parcel.kit, urbanBuildingVariantForParcel(parcel)).length * 2);
  assert.ok(details.filter(detail => detail.kind === 'cornice').every(detail => detail.sx < parcel.width + .28));
  assert.ok(details.every(detail => detail.y >= 0 && detail.y + detail.sy / 2 <= parcel.height + .01));
});

test('facade relief follows each of the four deterministic massing variants', () => {
  const parcels = Array.from({ length: 80 }, (_, index) => ({
    id: `relief-variant-${index}`, hub: 'downtown', kit: 'office-tower', width: 24, depth: 18, height: 32,
  }));
  const seen = new Set();
  for (const parcel of parcels) {
    const variant = urbanBuildingVariantForParcel(parcel);
    seen.add(variant);
    const details = createUrbanFacadeRelief(parcel);
    const roof = urbanBuildingProfile(parcel.kit, variant).at(-1);
    assert.ok(details.filter(detail => detail.kind === 'cornice').every(detail => detail.sx <= parcel.width * roof.width + .28 + 1e-6));
    assert.deepEqual(details, createUrbanFacadeRelief(parcel));
  }
  assert.deepEqual(seen, new Set([0, 1, 2, 3]));
});

test('Neon Mile pilaster rhythms vary deterministically while retaining facade relief', () => {
  const parcels = Array.from({ length: 64 }, (_, index) => ({
    id: `neon-rhythm-${index}`, hub: 'neon-mile', kit: 'art-deco',
    width: 18, depth: 16, height: 24,
  }));
  const rhythms = new Set();
  const dimensions = new Set();
  const frontGaps = [];
  for (const parcel of parcels) {
    const details = createUrbanFacadeRelief(parcel);
    const piers = details.filter(detail => detail.kind === 'pier' && detail.yaw === 0);
    const variant = urbanBuildingVariantForParcel(parcel);
    const firstSection = urbanBuildingProfile(parcel.kit, variant)[0];
    const firstTierY = (firstSection.start + firstSection.end) * parcel.height / 2;
    const firstTier = piers.filter(detail => Math.abs(detail.y - firstTierY) < 1e-6).sort((a, b) => a.localX - b.localX);
    const gaps = firstTier.slice(1).map((detail, index) => detail.localX - firstTier[index].localX);
    rhythms.add(gaps.map(gap => gap.toFixed(2)).join('|'));
    for (const gap of gaps) frontGaps.push(gap);
    for (const detail of firstTier) dimensions.add(`${detail.sx.toFixed(2)}:${detail.sz.toFixed(2)}`);
    assert.deepEqual(details, createUrbanFacadeRelief(parcel));
    assert.equal(details.filter(detail => detail.kind === 'floor-band').length, 4 * Math.floor((parcel.height - 1 - 3.2) / 3.2 + 1));
    assert.ok(piers.length >= urbanBuildingProfile(parcel.kit, urbanBuildingVariantForParcel(parcel)).length * 3,
      'each eligible front tier retains at least three pilasters');
    assert.ok(firstTier.every(detail => detail.sx >= .38 && detail.sz >= .3),
      'Neon Mile Art Deco pilasters retain a substantial physical width and projection');
  }
  assert.ok(rhythms.size >= 2, `frontage pilaster rhythms vary across parcels (${rhythms.size})`);
  assert.ok(dimensions.size >= 8, `frontage pilaster dimensions vary across parcels (${dimensions.size})`);
  assert.ok(Math.max(...frontGaps) - Math.min(...frontGaps) >= .6,
    'Art Deco frontage spacing changes by at least 0.6 m across the sample');

  const deco = createUrbanFacadeRelief({ id: 'same-frontage-style', hub: 'neon-mile', kit: 'art-deco', width: 18, depth: 16, height: 24 })
    .find(detail => detail.kind === 'pier' && detail.yaw === 0);
  const office = createUrbanFacadeRelief({ id: 'same-frontage-style', hub: 'neon-mile', kit: 'office-tower', width: 18, depth: 16, height: 24 })
    .find(detail => detail.kind === 'pier' && detail.yaw === 0);
  assert.ok(deco.sx > office.sx && deco.sz > office.sz,
    'Art Deco piers are broader and project farther than office-tower piers');
});

test('facade relief is limited to Downtown and Neon Mile urban building kits', () => {
  assert.deepEqual(createUrbanFacadeRelief({ hub: 'port-azure', kit: 'office-tower', width: 20, depth: 16, height: 30 }), []);
  assert.deepEqual(createUrbanFacadeRelief({ hub: 'neon-mile', kit: 'detached-house', width: 12, depth: 10, height: 8 }), []);
  assert.throws(() => createUrbanFacadeRelief({ hub: 'downtown', kit: 'apartment', width: 12, depth: 10, height: 5 }), RangeError);
});
