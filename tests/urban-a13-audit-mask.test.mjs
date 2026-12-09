import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blockUrbanA13AuditMaskPolygon,
  buildUrbanA13AuditMask,
  measureUrbanA13OpenComponents,
} from '../src/world/urban-a13-audit-mask.mjs';

const rectangle = (minX, minZ, maxX, maxZ) => [
  [minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ],
];

test('A13 mask uses unsnapped face bounds and cell-center point-in-polygon samples', () => {
  const raster = buildUrbanA13AuditMask({ polygon: rectangle(.2, .2, 3.2, 2.2) }, { cellSizeM: 1 });
  assert.equal(raster.columns, 3);
  assert.equal(raster.rows, 2);
  assert.deepEqual(raster.pointAt(0, 0), [.7, .7]);
  assert.equal(raster.faceCellCount, 6);
  assert.deepEqual([...raster.open], [1, 1, 1, 1, 1, 1]);
});

test('all blocker layers remove cell centers and preserve ordered diagnostic labels', () => {
  const face = { polygon: rectangle(0, 0, 4, 3) };
  const parcels = [rectangle(0, 0, 1, 1)];
  const paths = [rectangle(1, 0, 2, 1)];
  const planted = [rectangle(2, 0, 3, 1)];
  const roads = [rectangle(3, 0, 4, 1)];
  const raster = buildUrbanA13AuditMask(face, {
    blockingLayers: [parcels, paths, planted, roads],
  });
  assert.equal(raster.faceCellCount, 12);
  assert.deepEqual([...raster.open.slice(0, 4)], [0, 0, 0, 0]);
  assert.deepEqual([...raster.labels.slice(0, 4)], [0, 2, 3, 4]);
  assert.equal(raster.open.reduce((sum, value) => sum + value, 0), 8);
});

test('single-layer blocking labels and component measurement use four-neighbor connectivity', () => {
  const raster = buildUrbanA13AuditMask({ polygon: rectangle(0, 0, 3, 3) }, {
    blockingLayers: [[rectangle(1, 1, 2, 2)]],
  });
  assert.equal(raster.labels[4], 2);
  const measured = measureUrbanA13OpenComponents(raster);
  assert.equal(measured.componentCount, 1);
  assert.equal(measured.largest.cellCount, 8);
  assert.equal(measured.largest.areaM2, 8);
  assert.deepEqual(measureUrbanA13OpenComponents(raster, { minimumAreaM2: 8 }).components, []);
});

test('diagonally touching open cells remain separate components', () => {
  const face = { polygon: rectangle(0, 0, 2, 2) };
  const raster = buildUrbanA13AuditMask(face, {
    blockingLayers: [[rectangle(1, 0, 2, 1), rectangle(0, 1, 1, 2)]],
  });
  const measured = measureUrbanA13OpenComponents(raster);
  assert.equal(measured.componentCount, 2);
  assert.equal(measured.largest.cellCount, 1);
});

test('blocking a planned footprint uses the same strict cell-center test as audit layers', () => {
  const raster = buildUrbanA13AuditMask({ polygon: rectangle(0, 0, 4, 3) }, {
    blockingLayers: [[], [], [], []],
  });
  const blocked = blockUrbanA13AuditMaskPolygon(raster, rectangle(1, 1, 2, 2));
  assert.equal(blocked, 1);
  assert.equal(raster.open[5], 0);
  assert.equal(measureUrbanA13OpenComponents(raster).largest.cellCount, 11);
});

test('invalid resolution and malformed raster inputs are rejected', () => {
  assert.throws(() => buildUrbanA13AuditMask({ polygon: rectangle(0, 0, 1, 1) }, { cellSizeM: 0 }), RangeError);
  assert.throws(() => measureUrbanA13OpenComponents({}), TypeError);
});
