import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findLandSideBoundaryPoint,
  sampleClippedTriangulatedGridHeight,
  sampleTriangulatedGridHeight,
} from '../src/world/terrain-surface.mjs';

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

test('shore boundary points stay on land instead of inheriting zero-height water', () => {
  const isLand = x => x < .5;
  const landHeight = (x, z) => isLand(x) ? 300 + z : 0;
  const point = findLandSideBoundaryPoint(
    { x: 0, z: 0, inside: true },
    { x: 1, z: 0, inside: false },
    isLand,
  );

  assert.ok(point);
  assert.equal(isLand(point.x), true);
  assert.ok(landHeight(point.x, point.z) > 299.9);
  assert.equal(isLand(.75), false, 'the lake water mask remains unchanged');

  const reversed = findLandSideBoundaryPoint(
    { x: 1, z: 0, inside: false },
    { x: 0, z: 0, inside: true },
    isLand,
  );
  assert.ok(reversed);
  assert.equal(isLand(reversed.x), true);
  assert.ok(landHeight(reversed.x, reversed.z) > 299.9);
  assert.equal(findLandSideBoundaryPoint({ x: 0, z: 0, inside: true }, { x: 1, z: 0, inside: true }, isLand), null);
});

test('terrain sampling matches the clipped mesh beside zero-height water cells', () => {
  const heights = [300, 0, 301, 0];
  const firstTriangle = sampleClippedTriangulatedGridHeight(heights, grid, .25, .25, {
    isInside: x => x < .5,
    heightAtBoundary: (_x, z) => 300 + z,
  });
  const secondTriangle = sampleClippedTriangulatedGridHeight(heights, grid, .7, .7, {
    isInside: x => x < .75,
    heightAtBoundary: (_x, z) => 300 + z,
  });

  assert.ok(Math.abs(firstTriangle - 300.25) < 1e-3,
    'the first clipped triangle should preserve its land-side elevation');
  assert.ok(Math.abs(secondTriangle - 300.7) < 1e-3,
    'the second clipped triangle should preserve its land-side elevation');
  assert.equal(sampleClippedTriangulatedGridHeight(heights, grid, .8, .2, {
    isInside: x => x < .5,
    heightAtBoundary: () => 300,
  }), null, 'the water side should stay outside the rendered terrain mesh');
});

test('precomputed terrain vertex masks preserve clipped sampling and shore interpolation', () => {
  const heights = [300, 0, 301, 0];
  const inside = x => x < .5;
  const sample = (x, z, vertexInsideMask) => sampleClippedTriangulatedGridHeight(heights, grid, x, z, {
    isInside: inside,
    vertexInsideMask,
    heightAtBoundary: (_x, boundaryZ) => 300 + boundaryZ,
  });
  const mask = Uint8Array.from([1, 0, 1, 0]);

  for (const point of [[.25, .25], [.7, .7], [.8, .2]]) {
    assert.equal(sample(...point, mask), sample(...point),
      `mask and exact predicate agree at ${point.join(', ')}`);
  }
});
