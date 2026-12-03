import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { shouldUseCommercialFacadeBay } from '../src/world/commercial-facade-bays.mjs';

const suitableParcels = BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile'].includes(parcel.hub)
  && ['midrise-commercial', 'office-tower', 'apartment'].includes(parcel.kit));

test('commercial upper-floor bay windows are deterministic and vary across urban facades', () => {
  let candidates = 0;
  let bays = 0;
  for (const parcel of suitableParcels) {
    const columns = Math.max(2, Math.min(5, Math.floor(parcel.width / (5 + parcel.palette * .16))));
    const depthColumns = Math.max(2, Math.min(5, Math.floor(parcel.depth / (5 + parcel.palette * .16))));
    const floors = Math.max(1, Math.min(8, Math.floor((parcel.height - .8) / 3.2)));
    for (let face = 0; face < 4; face += 1) {
      const count = face < 2 ? columns : depthColumns;
      for (let floor = 0; floor < floors; floor += 1) {
        for (let window = 0; window < count; window += 1) {
          candidates += floor > 0 ? 1 : 0;
          const selected = shouldUseCommercialFacadeBay(parcel, face, floor, window);
          assert.equal(selected, shouldUseCommercialFacadeBay(parcel, face, floor, window));
          bays += selected ? 1 : 0;
        }
      }
    }
  }
  assert.ok(suitableParcels.length >= 100);
  assert.ok(candidates > 5_000);
  assert.ok(bays / candidates >= .17 && bays / candidates <= .23,
    'bay windows should break up, but not dominate, the repeated upper-floor window pattern');
});

test('ground-floor shop windows and unsupported kits do not get commercial bay projections', () => {
  const parcel = suitableParcels[0];
  assert.equal(shouldUseCommercialFacadeBay(parcel, 0, 0, 0), false);
  assert.equal(shouldUseCommercialFacadeBay({ kit: 'detached-house' }, 0, 1, 0), false);
  assert.equal(shouldUseCommercialFacadeBay({ kit: 'art-deco' }, 0, 1, 0), false);
});

test('commercial bay layout rejects unstable parcel and window indices', () => {
  assert.throws(() => shouldUseCommercialFacadeBay({ id: '', palette: 0, kit: 'apartment' }, 0, 1, 0), RangeError);
  assert.throws(() => shouldUseCommercialFacadeBay({ id: 'valid', palette: 0, kit: 'apartment' }, 4, 1, 0), RangeError);
});
