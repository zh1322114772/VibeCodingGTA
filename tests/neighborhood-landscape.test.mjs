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

test('residential yard planting is deterministic and keeps the entry lane open', () => {
  const sites = residentialYardPlanting(parcel);
  assert.deepEqual(sites, residentialYardPlanting(parcel));
  assert.equal(sites.length, 32);
  assert.equal(sites.filter(site => site.role === 'side-hedge').length, 14);
  assert.equal(sites.filter(site => site.role === 'street-hedge').length, 18);
  assert.ok(sites.every(site => site.kind === 'shrub'));
  assert.ok(sites.every(site => Number.isFinite(site.localX) && Number.isFinite(site.localZ)));
  assert.ok(sites.every(site => site.scale.every(value => value > 0)));

  const streetHedge = sites.filter(site => site.role === 'street-hedge');
  assert.ok(streetHedge.every(site => Math.abs(site.localX) >= 1.65));
  assert.ok(streetHedge.every(site => site.localZ === 13));
  assert.ok(sites.filter(site => site.role === 'side-hedge')
    .every(site => Math.abs(site.localX) > parcel.width / 2));
});

test('non-residential building kits do not receive house planting', () => {
  assert.deepEqual(residentialYardPlanting({ ...parcel, kit: 'office-tower' }), []);
  assert.deepEqual(residentialYardPlanting(null), []);
});
