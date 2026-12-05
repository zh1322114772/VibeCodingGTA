import assert from 'node:assert/strict';
import { createRegionalBuildingProxyFacades } from '../src/world/regional-building-proxy-facades.mjs';

const apartment = Object.freeze({
  id: 'proxy-apartment-1', hub: 'downtown', kit: 'apartment',
  x: 10, y: 4, z: 20, width: 30, depth: 18, height: 30,
  rotation: Math.PI / 2, palette: 1, style: 'urban',
});

const details = createRegionalBuildingProxyFacades(apartment);
assert.ok(details.length > 0, 'urban mid-distance shells retain windows');
assert.deepEqual(details, createRegionalBuildingProxyFacades(apartment), 'window placements are deterministic');
assert.ok(details.every(item => item.position.every(Number.isFinite)
  && item.scale.every(value => Number.isFinite(value) && value > 0)
  && Number.isFinite(item.yaw)));
assert.ok(details.every(item => item.position[1] > apartment.y && item.position[1] < apartment.y + apartment.height));
assert.ok(details.some(item => item.position[0] > apartment.x + apartment.depth / 3)
  && details.some(item => item.position[0] < apartment.x - apartment.depth / 3),
  'rotated facades transform window offsets with the parcel');

const artDeco = { ...apartment, kit: 'art-deco', style: 'artdeco' };
const artDecoSimplified = createRegionalBuildingProxyFacades(artDeco);
assert.ok(artDecoSimplified.length > 0, 'simplified Art Deco shells retain full window rhythm');
const coarse = createRegionalBuildingProxyFacades(artDeco, { coarse: true });
assert.ok(coarse.length > 0, 'coarse skyline structures retain sparse window rhythm');
assert.ok(coarse.length < details.length, 'coarse façade details use fewer instances');
assert.deepEqual(createRegionalBuildingProxyFacades({ ...apartment, kit: 'detached-house' }), []);
assert.throws(() => createRegionalBuildingProxyFacades(null), TypeError);
assert.throws(() => createRegionalBuildingProxyFacades({ ...apartment, width: 0 }), RangeError);

console.log('regional building proxy facade tests passed');
