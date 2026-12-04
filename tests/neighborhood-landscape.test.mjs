import test from 'node:test';
import assert from 'node:assert/strict';
import { residentialYardPlanting } from '../src/world/neighborhood-landscape.mjs';

const parcel = Object.freeze({
  id: 'parcel-v2-palm-terrace-12-1',
  kit: 'detached-house',
  width: 16,
  depth: 18,
  palette: 3,
  frontageSetback: 22,
  frontageWidth: 28,
});

test('residential planting is deterministic and composes the frontage around a clear route', () => {
  const sites = residentialYardPlanting(parcel);
  assert.deepEqual(sites, residentialYardPlanting(parcel));
  assert.equal(sites.filter(site => site.role === 'side-hedge').length, 14);
  assert.equal(sites.filter(site => site.role === 'entry-bed').length, 12);
  assert.ok(sites.filter(site => site.role === 'street-hedge').length >= 12);
  assert.ok(sites.every(site => ['shrub', 'flower'].includes(site.kind)));
  assert.ok(sites.every(site => Number.isFinite(site.localX) && Number.isFinite(site.localZ)));
  assert.ok(sites.every(site => site.scale.every(value => value > 0)));

  const entryBeds = sites.filter(site => site.role === 'entry-bed');
  assert.ok(entryBeds.some(site => site.localX < 0));
  assert.ok(entryBeds.some(site => site.localX > 0));
  // Model the largest plant footprint as a circle. Keep its edge 0.4 m clear
  // of the 1.4 m wide paved entry walk, from the facade to the frontage.
  for (const site of entryBeds) {
    const footprintRadius = Math.max(...site.scale) * 0.5;
    assert.ok(Math.abs(site.localX) - footprintRadius >= 1.1,
      `${site.role} at x=${site.localX} crowds the 1.4 m entry route`);
  }

  const streetHedge = sites.filter(site => site.role === 'street-hedge');
  assert.ok(streetHedge.every(site => Math.abs(site.localX) >= 1.65));
  assert.ok(streetHedge.every(site => site.localZ >= 13 && site.localZ <= 13.42));
  assert.ok(sites.filter(site => site.role === 'side-hedge')
    .every(site => Math.abs(site.localX) > parcel.width / 2));
});

test('different residential parcels vary their plant palette while retaining frontage coverage', () => {
  const first = residentialYardPlanting(parcel);
  const second = residentialYardPlanting({ ...parcel, id: `${parcel.id}-neighbor`, palette: 5 });
  assert.notDeepEqual(first, second);

  for (const sites of [first, second]) {
    const front = sites.filter(site => site.role === 'street-hedge' || site.role === 'entry-bed');
    assert.ok(front.some(site => site.localX < -4));
    assert.ok(front.some(site => site.localX > 4));
    assert.ok(front.some(site => Math.abs(site.localX) < 4));
    assert.ok(front.every(site => site.localZ >= parcel.depth / 2));
  }
});

test('unsupported building kits do not receive residential planting', () => {
  assert.deepEqual(residentialYardPlanting({ ...parcel, kit: 'office-tower' }), []);
  assert.deepEqual(residentialYardPlanting(null), []);
});
