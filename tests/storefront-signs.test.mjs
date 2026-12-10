import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import {
  buildStorefrontSignGeometryData,
  buildStorefrontSignGeometryDataIncrementally,
  createStorefrontSign,
  createStorefrontSignAtlas,
  STOREFRONT_SIGN_LABELS,
} from '../src/world/storefront-signs.mjs';

test('commercial storefront signs are deterministic and add varied shop names', () => {
  const commercial = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
    && ['art-deco', 'midrise-commercial'].includes(parcel.kit));
  const signs = commercial.map(parcel => createStorefrontSign({
    ...parcel, x: parcel.center[0], z: parcel.center[1], y: 8,
  }));
  assert.ok(signs.length >= 250, 'the denser district should keep a varied sign on every commercial frontage');
  assert.equal(signs.length, commercial.length);
  assert.ok(signs.every(Boolean));
  assert.ok(new Set(signs.map(sign => STOREFRONT_SIGN_LABELS[sign.labelIndex])).size >= 24);
  for (let index = 0; index < commercial.length; index += 1) {
    const parcel = commercial[index];
    assert.deepEqual(signs[index], createStorefrontSign({
      ...parcel, x: parcel.center[0], z: parcel.center[1], y: 8,
    }));
    assert.ok(signs[index].width <= parcel.width);
    assert.equal(signs[index].height, .76);
  }
  assert.equal(createStorefrontSign({ kit: 'detached-house' }), null);
});

test('storefront sign geometry faces the parcel street frontage and uses its atlas cell', () => {
  const parcel = { id: 'neon-shop-1', kit: 'art-deco', x: 10, y: 4, z: 20,
    width: 30, depth: 20, rotation: Math.PI / 3, palette: 2 };
  const sign = createStorefrontSign(parcel);
  const geometry = buildStorefrontSignGeometryData([{ parcel, sign }]);
  assert.equal(geometry.positions.length, 12);
  assert.equal(geometry.uvs.length, 8);
  assert.deepEqual(geometry.indices, [0, 1, 2, 0, 2, 3]);
  assert.ok(geometry.positions.every(Number.isFinite));
  assert.ok(geometry.uvs.every(value => value >= 0 && value <= 1));
  const centerX = (geometry.positions[0] + geometry.positions[3] + geometry.positions[6] + geometry.positions[9]) / 4;
  const centerZ = (geometry.positions[2] + geometry.positions[5] + geometry.positions[8] + geometry.positions[11]) / 4;
  const outwardDistance = (centerX - parcel.x) * Math.sin(parcel.rotation)
    + (centerZ - parcel.z) * Math.cos(parcel.rotation);
  assert.ok(Math.abs(outwardDistance - (parcel.depth / 2 + .48)) < 1e-6,
    'rotated sign face should sit beyond the street-facing facade plane');
});

test('storefront sign atlas draws each original shop label into a bounded tile', () => {
  const canvas = { width: 0, height: 0 };
  const labels = [];
  const context = {
    canvas,
    fillRect() {},
    strokeRect() {},
    measureText(text) { return { width: text.length * 8 }; },
    fillText(text) { labels.push(text); },
  };
  const result = createStorefrontSignAtlas(context, 128);
  assert.equal(result.width, 1024);
  assert.equal(result.height, 512);
  assert.deepEqual(labels, STOREFRONT_SIGN_LABELS);
});

test('storefront sign layout rejects invalid commercial parcel geometry', () => {
  assert.throws(() => createStorefrontSign({ id: 'bad', kit: 'art-deco', x: 0, z: 0,
    width: 0, depth: 10, rotation: 0 }), RangeError);
  const parcel = { id: 'bad-uv', kit: 'midrise-commercial', x: 0, y: 0, z: 0,
    width: 12, depth: 12, rotation: 0 };
  assert.throws(() => buildStorefrontSignGeometryData([{ parcel,
    sign: { ...createStorefrontSign(parcel), labelIndex: -1 } }]), RangeError);
});

test('incremental storefront sign geometry preserves complete arrays and bounds each yielded batch', () => {
  const placements = Array.from({ length: 35 }, (_, index) => {
    const parcel = {
      id: `batch-shop-${index}`,
      x: index * 3.1,
      y: 2 + index * .1,
      z: -index * 2.3,
      width: 12 + index * .2,
      depth: 8 + index * .15,
      rotation: index * Math.PI / 23,
    };
    return { parcel, sign: createStorefrontSign({ ...parcel, kit: 'midrise-commercial' }) };
  });
  const expected = buildStorefrontSignGeometryData(placements);
  const builder = buildStorefrontSignGeometryDataIncrementally(placements, { batchSize: 6 });
  const progress = [];
  let result;
  do {
    result = builder.next();
    if (!result.done) progress.push(result.value);
  } while (!result.done);

  assert.deepEqual(progress.map(batch => batch.completed), [6, 12, 18, 24, 30, 35]);
  assert.ok(progress.every(batch => batch.total === placements.length && batch.batchSize === 6));
  assert.deepEqual(result.value, expected);
  assert.deepEqual(new Float32Array(result.value.positions), new Float32Array(expected.positions));
  assert.deepEqual(new Float32Array(result.value.uvs), new Float32Array(expected.uvs));
  assert.deepEqual(new Uint32Array(result.value.indices), new Uint32Array(expected.indices));
  assert.throws(() => buildStorefrontSignGeometryDataIncrementally(placements, { batchSize: 0 }).next(), RangeError);
});
