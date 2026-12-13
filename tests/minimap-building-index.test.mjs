import assert from 'node:assert/strict';
import test from 'node:test';
import { createMinimapBuildingIndex } from '../src/ui/minimap-building-index.mjs';
import { rotatedFootprintCorners } from '../src/world/map-geometry.mjs';

test('local radar query covers its full radius on both sides of a cell boundary', () => {
  const bounds = [
    { id: 'west', x: 62, z: 0, w: 4, d: 4 },
    { id: 'east', x: 194, z: 0, w: 4, d: 4 },
    { id: 'north', x: 128, z: -70, w: 4, d: 4 },
    { id: 'south', x: 128, z: 70, w: 4, d: 4 },
    { id: 'outside', x: 210, z: 0, w: 4, d: 4 },
  ];
  const index = createMinimapBuildingIndex(bounds, { cellSize: 64 });
  const output = [];

  assert.deepEqual(index.query(128, 0, 72, output).map(item => item.id),
    ['west', 'east', 'north', 'south']);
  assert.strictEqual(index.query(128, 0, 72, output), output,
    'the caller can reuse its result array without per-frame allocation');
});

test('local radar index transforms legacy bounds and preserves insertion order', () => {
  const bounds = [
    { id: 'first', x: 10, z: 20, w: 8, d: 6 },
    { id: 'second', x: 14, z: 18, w: 8, d: 6 },
  ];
  const index = createMinimapBuildingIndex(bounds, {
    localToWorld: (x, z) => ({ x: x + 1000, z: 500 - z }),
  });

  assert.deepEqual(index.query(1012, 482, 8).map(item => item.id), ['first', 'second']);
  assert.deepEqual(index.query(1000, 482, 8).map(item => item.id), ['first']);
});

test('local radar index includes visible component footprints beyond the parent parcel bounds', () => {
  const porch = {
    id: 'deep-porch', x: 0, z: 0, width: 10, depth: 10, rotation: 0,
    w: 10, d: 12.8,
    mapFootprints: [{ x: 0, z: 5.7, width: 4, depth: 1.7, rotation: 0 }],
  };
  const index = createMinimapBuildingIndex([porch]);

  assert.deepEqual(index.query(0, 12.96, 6.5).map(item => item.id), ['deep-porch'],
    'the porch reaches the query even though the aggregate AABB stops short');
});

test('rotated regional footprint corners stay queryable across a spatial cell boundary', () => {
  const building = {
    id: 'regional-boundary-corner', x: 63.5, z: 0, w: 20, d: 20,
    mapFootprints: [{ x: 63.5, z: 0, width: 10, depth: 2, rotation: Math.PI / 4 }],
  };
  // Regional bounds are authored in the reflected legacy scene. Convert every
  // corner to source-world coordinates just as the atlas/minimap integration does.
  const localToWorld = (x, z) => ({ x, z: 500 - z });
  const index = createMinimapBuildingIndex([building], { localToWorld, cellSize: 64 });
  const localCorner = rotatedFootprintCorners(63.5, 0, 10, 2, Math.PI / 4)
    .find(point => point.x > 64 && point.z < 0);
  assert.ok(localCorner, 'the rotated corner crosses the local grid boundary');
  const worldCorner = localToWorld(localCorner.x, localCorner.z);

  assert.deepEqual(index.query(worldCorner.x, worldCorner.z, 0.25).map(item => item.id),
    ['regional-boundary-corner'],
    'the transformed rotated corner is present in the adjacent source-world cell');
  assert.deepEqual(index.query(worldCorner.x + 0.5, worldCorner.z + 0.5, 0.1), [],
    'a point outside the transformed footprint AABB is excluded');
});

test('local radar skips invalid bounds and rejects invalid query values', () => {
  const index = createMinimapBuildingIndex([
    { x: 0, z: 0, w: 8, d: 8 },
    { x: 1, z: 1, w: Number.NaN, d: 2 },
    null,
  ]);
  assert.equal(index.size, 1);
  assert.throws(() => index.query(0, 0, -1), RangeError);
  assert.throws(() => index.query(Number.NaN, 0, 1), RangeError);
});
