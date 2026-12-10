import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFacadePanelGeometryData,
  buildFacadePanelGeometryDataIncrementally,
  createBuildingFacadePanels,
} from '../src/world/facade-panels.mjs';
import { urbanBuildingProfile, urbanBuildingVariantForParcel } from '../src/world/urban-building-massing.mjs';

test('Art Deco parcels receive one facade panel per stepped wall and district-scale UV repeats', () => {
  const parcel = { x: 40, y: 3, z: -12, width: 24, depth: 18, height: 24, rotation: Math.PI / 2, style: 'artdeco', kit: 'art-deco' };
  const panels = createBuildingFacadePanels(parcel);
  assert.equal(panels.length, urbanBuildingProfile(parcel.kit, urbanBuildingVariantForParcel(parcel)).length * 4);
  assert.deepEqual(panels.slice(0, 4).map(panel => panel.width), [24, 24, 18, 18]);
  assert.ok(panels.every(panel => panel.y - panel.height / 2 >= parcel.y));
  assert.ok(panels.every(panel => panel.y + panel.height / 2 <= parcel.y + parcel.height));

  const geometry = buildFacadePanelGeometryData(panels);
  assert.equal(geometry.positions.length, panels.length * 4 * 3);
  assert.equal(geometry.uvs.length, panels.length * 4 * 2);
  assert.equal(geometry.indices.length, panels.length * 6);
  assert.equal(Math.max(...geometry.uvs.filter((_, index) => index % 2 === 0)), 3);
  assert.ok(Math.max(...geometry.uvs.filter((_, index) => index % 2 === 1)) > .7);
});

test('Art Deco facade panels follow all four parcel massing variants', () => {
  const seen = new Set();
  for (let index = 0; index < 80; index += 1) {
    const parcel = { id: `panel-variant-${index}`, x: 40, y: 3, z: -12, width: 24, depth: 18, height: 24, rotation: 0, style: 'artdeco', kit: 'art-deco' };
    const variant = urbanBuildingVariantForParcel(parcel);
    seen.add(variant);
    assert.equal(createBuildingFacadePanels(parcel).length, urbanBuildingProfile(parcel.kit, variant).length * 4);
    assert.deepEqual(createBuildingFacadePanels(parcel), createBuildingFacadePanels(parcel));
  }
  assert.deepEqual(seen, new Set([0, 1, 2, 3]));
});

test('regional non Art Deco buildings keep the shared facade material', () => {
  assert.deepEqual(createBuildingFacadePanels({ style: 'urban', kit: 'office-tower' }), []);
  assert.deepEqual(createBuildingFacadePanels({ style: 'desert', kit: 'art-deco' }), []);
});

test('facade panel geometry rejects invalid dimensions and offsets', () => {
  assert.throws(() => createBuildingFacadePanels({ style: 'artdeco', kit: 'art-deco', x: 0, y: 0, z: 0, width: 8, depth: 8, height: 10, rotation: 0 }, -0.1), RangeError);
  assert.throws(() => buildFacadePanelGeometryData([{ x: 0, y: 0, z: 0, yaw: 0, width: 8, height: -1 }]), RangeError);
});

test('incremental facade geometry preserves complete arrays and bounds each yielded batch', () => {
  const panels = Array.from({ length: 37 }, (_, index) => ({
    x: index * 1.25 - 9,
    y: index * .5,
    z: 18 - index * .75,
    yaw: index * Math.PI / 19,
    width: 2 + index * .3,
    height: 1 + index * .2,
  }));
  const expected = buildFacadePanelGeometryData(panels, 7.5, 11.25);
  const builder = buildFacadePanelGeometryDataIncrementally(panels, {
    tileWidth: 7.5,
    tileHeight: 11.25,
    batchSize: 7,
  });
  const progress = [];
  let result;
  do {
    result = builder.next();
    if (!result.done) progress.push(result.value);
  } while (!result.done);

  assert.deepEqual(progress.map(batch => batch.completed), [7, 14, 21, 28, 35, 37]);
  assert.ok(progress.every(batch => batch.total === panels.length && batch.batchSize === 7));
  assert.deepEqual(result.value, expected);
  assert.deepEqual(new Float32Array(result.value.positions), new Float32Array(expected.positions));
  assert.deepEqual(new Float32Array(result.value.uvs), new Float32Array(expected.uvs));
  assert.deepEqual(new Uint32Array(result.value.indices), new Uint32Array(expected.indices));
  assert.throws(() => buildFacadePanelGeometryDataIncrementally(panels, { batchSize: 0 }).next(), RangeError);
});
