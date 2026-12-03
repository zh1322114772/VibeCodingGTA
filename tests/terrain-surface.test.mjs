import assert from 'node:assert/strict';
import test from 'node:test';
import { sampleTriangulatedGridHeight } from '../src/world/terrain-surface.mjs';

const grid = { columns: 2, rows: 2, minX: 0, minZ: 0, stepX: 1, stepZ: 1 };

test('terrain sampling follows the rendered B-C diagonal on both triangles', () => {
  const heights = [0, 10, 20, 30];
  assert.equal(sampleTriangulatedGridHeight(heights, grid, .25, .25), 7.5);
  assert.equal(sampleTriangulatedGridHeight(heights, grid, .75, .75), 22.5);
  assert.equal(sampleTriangulatedGridHeight(heights, grid, .5, .5), 15);
});

test('terrain sampling reads interleaved mesh heights and handles grid edges', () => {
  const positions = [0, 2, 0, 1, 4, 0, 0, 6, 1, 1, 8, 1];
  const packed = { ...grid, stride: 3, offset: 1 };
  assert.equal(sampleTriangulatedGridHeight(positions, packed, 1, 1), 8);
  assert.equal(sampleTriangulatedGridHeight(positions, packed, -0.01, .5), null);
  assert.equal(sampleTriangulatedGridHeight(positions, packed, .5, .5), 5);
});

test('terrain sampling rejects incomplete data and invalid grids', () => {
  assert.equal(sampleTriangulatedGridHeight([0, 1, 2], grid, .5, .5), null);
  assert.equal(sampleTriangulatedGridHeight([0, 1, 2, 3], { ...grid, stepX: 0 }, .5, .5), null);
  assert.equal(sampleTriangulatedGridHeight([0, 1, 2, 3], grid, NaN, .5), null);
});
