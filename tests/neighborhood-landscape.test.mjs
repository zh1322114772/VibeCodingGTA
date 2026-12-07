import test from 'node:test';
import assert from 'node:assert/strict';
import { residentialYardPlanting, ruralParcelPlanting } from '../src/world/neighborhood-landscape.mjs';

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

test('planned residential streets meet the frontage and street-edge continuity targets', () => {
  const parcels = Array.from({ length: 100 }, (_, index) => ({
    ...parcel,
    id: `seeded-residential-${index}`,
    width: 16 + (index % 5),
    frontageWidth: 20 + (index % 4) * 4,
    palette: index % 8,
  }));
  const withFrontageLayer = parcels.filter(item => residentialYardPlanting(item)
    .some(site => site.role === 'street-hedge' || site.role === 'entry-bed'));
  const frontageShare = withFrontageLayer.length / parcels.length;
  assert.ok(frontageShare >= 0.7,
    `${Math.round(frontageShare * 100)}% of planned residential lots have a frontage layer`);

  // Four contiguous lots cover a 100 m review segment. Project the street-edge
  // shrub footprints onto the frontage and reject any featureless run of 30 m.
  const segmentParcels = Array.from({ length: 4 }, (_, index) => ({
    ...parcel,
    id: `street-segment-${index}`,
    frontageWidth: 28,
    width: 16,
  }));
  const intervals = [];
  for (let index = 0; index < segmentParcels.length; index += 1) {
    const centerX = -42 + index * 28;
    for (const site of residentialYardPlanting(segmentParcels[index])) {
      if (site.role !== 'street-hedge') continue;
      const radius = Math.max(...site.scale) * 0.5;
      intervals.push([centerX + site.localX - radius, centerX + site.localX + radius]);
    }
  }
  intervals.sort((left, right) => left[0] - right[0]);
  let rightEdge = -50;
  let longestGap = 0;
  for (const [left, right] of intervals) {
    longestGap = Math.max(longestGap, left - rightEdge);
    rightEdge = Math.max(rightEdge, right);
  }
  longestGap = Math.max(longestGap, 50 - rightEdge);
  assert.ok(longestGap < 30, `street-edge featureless run is ${longestGap.toFixed(1)} m`);
});

test('unsupported building kits do not receive residential planting', () => {
  assert.deepEqual(residentialYardPlanting({ ...parcel, kit: 'office-tower' }), []);
  assert.deepEqual(residentialYardPlanting(null), []);
});

test('rural lots get a deterministic, broken field-edge windbreak', () => {
  const rural = { ...parcel, id: 'golden-valley-rural-7', kit: 'rural', width: 52, depth: 58 };
  const sites = ruralParcelPlanting(rural);
  assert.deepEqual(sites, ruralParcelPlanting(rural));
  assert.ok(sites.length >= 12 && sites.length <= 36,
    `expected a light boundary planting, got ${sites.length} sites`);
  assert.ok(sites.every(site => site.kind === 'shrub' && site.role === 'rural-boundary'));
  assert.ok(sites.every(site => Number.isFinite(site.localX) && Number.isFinite(site.localZ)));
  assert.ok(sites.every(site => site.scale.every(value => value > 0)));

  const sideRows = sites.filter(site => Math.abs(site.localX) > rural.width / 2);
  assert.ok(sideRows.some(site => site.localX < 0));
  assert.ok(sideRows.some(site => site.localX > 0));
  assert.ok(sideRows.every(site => site.localZ < rural.depth / 2));
  const rearGroups = sites.filter(site => site.localZ > rural.depth / 2);
  assert.ok(rearGroups.length >= 3);
  assert.ok(rearGroups.every(site => Math.abs(site.localX) < rural.width / 2));

  const changed = ruralParcelPlanting({ ...rural, id: `${rural.id}-next`, palette: 6 });
  assert.notDeepEqual(sites, changed);
  assert.deepEqual(ruralParcelPlanting({ ...rural, kit: 'detached-house' }), []);
  assert.deepEqual(ruralParcelPlanting({ ...rural, width: NaN }), []);
});
