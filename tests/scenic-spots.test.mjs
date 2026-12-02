import test from 'node:test';
import assert from 'node:assert/strict';
import { isWorldLand, isWorldRoad } from '../src/world/manifest.mjs';
import { EXTRA_SCENIC_SPOTS } from '../src/world/extra-scenic-spots.mjs';

const originalNames = new Set([
  'Ocean Drive', 'Pier Lights', 'Starfish Key', 'Starfish Light', 'East Channel Buoy',
  'Neon Mile', 'Downtown Vista', 'Port Azure', 'Palm Heights', 'San Amaro Airfield',
  'Northern Range', 'Ridge Lookout', 'Port Azure Bay Line',
]);

test('extra scenic discoveries are unique, land-accessible stops across all regions', () => {
  assert.equal(EXTRA_SCENIC_SPOTS.length, 14);
  assert.equal(new Set(EXTRA_SCENIC_SPOTS.map(spot => spot.name)).size, 14);
  assert.equal(new Set(EXTRA_SCENIC_SPOTS.map(spot => spot.regionId)).size, 14);
  for (const spot of EXTRA_SCENIC_SPOTS) {
    assert.equal(Object.isExtensible(spot), true, 'renderer must attach live marker references');
    assert.ok(spot.name && !originalNames.has(spot.name));
    assert.ok(isWorldLand(spot.x, spot.z), `${spot.name} must be on land`);
    assert.ok(isWorldRoad(spot.x, spot.z, 1), `${spot.name} must be reachable on a road`);
  }
});
