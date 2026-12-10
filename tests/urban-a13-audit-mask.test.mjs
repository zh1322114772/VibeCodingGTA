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

function referencePointInPolygon(x, z, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z)
        && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function referenceAuditMask(face, { cellSizeM, blockingLayers }) {
  const xs = face.polygon.map(point => point[0]), zs = face.polygon.map(point => point[1]);
  const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  const columns = Math.ceil((bounds.maxX - bounds.minX) / cellSizeM);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSizeM);
  const open = new Uint8Array(columns * rows), labels = new Uint8Array(columns * rows);
  let faceCellCount = 0;
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const x = bounds.minX + (column + .5) * cellSizeM, z = bounds.minZ + (row + .5) * cellSizeM;
    if (!referencePointInPolygon(x, z, face.polygon)) continue;
    open[row * columns + column] = 1;
    labels[row * columns + column] = 1;
    faceCellCount += 1;
  }
  for (let layerIndex = 0; layerIndex < blockingLayers.length; layerIndex += 1) {
    for (const polygon of blockingLayers[layerIndex]) {
      const px = polygon.map(point => point[0]), pz = polygon.map(point => point[1]);
      const minColumn = Math.max(0, Math.floor((Math.min(...px) - bounds.minX) / cellSizeM));
      const maxColumn = Math.min(columns - 1, Math.floor((Math.max(...px) - bounds.minX) / cellSizeM));
      const minRow = Math.max(0, Math.floor((Math.min(...pz) - bounds.minZ) / cellSizeM));
      const maxRow = Math.min(rows - 1, Math.floor((Math.max(...pz) - bounds.minZ) / cellSizeM));
      for (let row = minRow; row <= maxRow; row += 1) for (let column = minColumn; column <= maxColumn; column += 1) {
        const index = row * columns + column;
        const x = bounds.minX + (column + .5) * cellSizeM, z = bounds.minZ + (row + .5) * cellSizeM;
        if (!open[index] || !referencePointInPolygon(x, z, polygon)) continue;
        open[index] = 0;
        labels[index] = blockingLayers.length === 1 ? 2 : layerIndex === 0 ? 0 : layerIndex + 1;
      }
    }
  }
  return { bounds, columns, rows, open, labels, faceCellCount };
}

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

test('scanline rasterization exactly matches cell-center classification for concave and rotated polygons', () => {
  const rotate = (points, angle, center) => points.map(([x, z]) => {
    const dx = x - center[0], dz = z - center[1], cosine = Math.cos(angle), sine = Math.sin(angle);
    return [center[0] + cosine * dx - sine * dz, center[1] + sine * dx + cosine * dz];
  });
  const faces = [
    [[.2, .4], [18.7, .4], [18.7, 3.6], [11.3, 3.6], [11.3, 9.4], [6.1, 9.4], [6.1, 13.8], [.2, 13.8]],
    rotate(rectangle(-2.3, -1.7, 13.8, 11.2), Math.PI / 7, [4, 3]),
  ];
  const blockers = [
    [rectangle(2.1, 1.1, 8.6, 4.8), rectangle(9.1, 4.3, 15.2, 8.2)],
    [rotate(rectangle(1.6, 2.2, 7.4, 5.8), -Math.PI / 5, [4.5, 4]),
      [[5.7, 5.1], [10.9, 2.6], [12.5, 7.2], [8.4, 9.3]]],
  ];

  for (let index = 0; index < faces.length; index += 1) for (const cellSizeM of [.5, 1, 2.5, 3.2]) {
    const face = { polygon: faces[index] }, blockingLayers = [blockers[index], [rectangle(0, 0, 3.3, 2.2)]];
    const expected = referenceAuditMask(face, { cellSizeM, blockingLayers });
    const actual = buildUrbanA13AuditMask(face, { cellSizeM, blockingLayers });
    assert.deepEqual(actual.bounds, expected.bounds, `case ${index}, cell size ${cellSizeM}: bounds`);
    assert.equal(actual.columns, expected.columns);
    assert.equal(actual.rows, expected.rows);
    assert.equal(actual.faceCellCount, expected.faceCellCount);
    assert.deepEqual([...actual.open], [...expected.open], `case ${index}, cell size ${cellSizeM}: open cells`);
    assert.deepEqual([...actual.labels], [...expected.labels], `case ${index}, cell size ${cellSizeM}: blocker labels`);
  }
});
