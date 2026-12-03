import test from 'node:test';
import assert from 'node:assert/strict';
import { createEntryPathMask } from '../src/world/entry-path-mask.mjs';

test('path mask follows parcel rotation and leaves unrelated world placements alone', () => {
  const mask = createEntryPathMask([{ id: 'parcel-v2-demo', center: [100, 200], depth: 16, rotation: 0 }]);
  assert.equal(mask(100, 188), true);
  assert.equal(mask(103, 188), false);
  assert.equal(mask(100, 180), false);
  const rotated = createEntryPathMask([{ id: 'parcel-v2-demo', center: [100, 200], depth: 16, rotation: Math.PI / 2 }]);
  assert.equal(rotated(112, 200), true);
  assert.equal(rotated(100, 188), false);
  assert.equal(createEntryPathMask([{ id: 'parcel-v1-demo', center: [100, 200], depth: 16, rotation: 0 }])(100, 188), false);
});
