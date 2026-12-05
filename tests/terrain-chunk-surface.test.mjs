import assert from 'node:assert/strict';
import { buildTerrainChunkSurface } from '../src/world/terrain-chunk-surface.mjs';

function makeGrid({ width, height, inside }) {
  const positions = [];
  const colors = [];
  const landMask = [];
  const coreMask = [];
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const index = z * width + x;
      positions.push(index + 0.25, index + 0.5, -index - 0.75);
      colors.push(index / 100, index / 200, index / 300);
      const isInside = inside(index, x, z);
      landMask.push(isInside);
      coreMask.push(false);
    }
  }
  return { sourcePositions: positions, sourceColors: colors, landMask, coreMask };
}

function midpointBoundary(a, b) {
  const mix = (left, right) => (left + right) / 2;
  return {
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    z: mix(a.z, b.z),
    color: a.color.map((value, index) => mix(value, b.color[index])),
    u: mix(a.u, b.u),
    v: mix(a.v, b.v),
  };
}

function drain(iterator) {
  const yields = [];
  let result;
  do {
    result = iterator.next();
    if (!result.done) yields.push(result.value);
  } while (!result.done);
  return { ...result, yields };
}

{
  const source = makeGrid({ width: 4, height: 4, inside: () => true });
  const { value, yields } = drain(buildTerrainChunkSurface({
    ...source,
    gridWidth: 4,
    column: 0,
    row: 0,
    cellsPerChunk: 2,
    stepX: 10,
    stepZ: 20,
    minX: 100,
    minZ: -50,
    boundaryPoint: midpointBoundary,
    rowsPerBatch: 1,
  }));
  const expectedSourceIndices = [0, 1, 2, 4, 5, 6, 8, 9, 10];
  const expectedPositions = expectedSourceIndices.flatMap(index => source.sourcePositions.slice(index * 3, index * 3 + 3));
  const expectedColors = expectedSourceIndices.flatMap(index => source.sourceColors.slice(index * 3, index * 3 + 3));
  assert.deepEqual(value.positions, expectedPositions, 'base vertices are copied first in row-major order');
  assert.deepEqual(value.colors, expectedColors, 'base colors follow the copied vertices');
  assert.deepEqual(value.uvs, [
    100 / 180, -50 / 180, 110 / 180, -50 / 180, 120 / 180, -50 / 180,
    100 / 180, -30 / 180, 110 / 180, -30 / 180, 120 / 180, -30 / 180,
    100 / 180, -10 / 180, 110 / 180, -10 / 180, 120 / 180, -10 / 180,
  ]);
  assert.deepEqual(value.indices, [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8]);
  assert.deepEqual(yields.map(({ phase }) => phase), ['copy', 'copy', 'copy', 'clip', 'clip']);
}

{
  const source = makeGrid({ width: 2, height: 2, inside: index => index === 0 || index === 2 });
  const boundaryPairs = [];
  const boundaryPoint = (a, b) => {
    boundaryPairs.push([a.sourceIndex, b.sourceIndex]);
    return midpointBoundary(a, b);
  };
  const { value, yields } = drain(buildTerrainChunkSurface({
    ...source,
    gridWidth: 2,
    column: 0,
    row: 0,
    cellsPerChunk: 1,
    stepX: 10,
    stepZ: 20,
    minX: 0,
    minZ: 0,
    boundaryPoint,
    rowsPerBatch: 1,
  }));
  assert.deepEqual(boundaryPairs, [[1, 0], [2, 1], [1, 2], [2, 3]], 'clipping follows source triangle edge order');
  assert.deepEqual(value.indices, [4, 5, 6, 4, 6, 7, 8, 9, 10], 'clipped polygons are triangulated as ordered fans');
  assert.deepEqual(value.positions.slice(12), [
    (source.sourcePositions[3] + source.sourcePositions[0]) / 2,
    (source.sourcePositions[4] + source.sourcePositions[1]) / 2,
    (source.sourcePositions[5] + source.sourcePositions[2]) / 2,
    ...source.sourcePositions.slice(0, 3),
    ...source.sourcePositions.slice(6, 9),
    (source.sourcePositions[6] + source.sourcePositions[3]) / 2,
    (source.sourcePositions[7] + source.sourcePositions[4]) / 2,
    (source.sourcePositions[8] + source.sourcePositions[5]) / 2,
    (source.sourcePositions[3] + source.sourcePositions[6]) / 2,
    (source.sourcePositions[4] + source.sourcePositions[7]) / 2,
    (source.sourcePositions[5] + source.sourcePositions[8]) / 2,
    ...source.sourcePositions.slice(6, 9),
    (source.sourcePositions[6] + source.sourcePositions[9]) / 2,
    (source.sourcePositions[7] + source.sourcePositions[10]) / 2,
    (source.sourcePositions[8] + source.sourcePositions[11]) / 2,
  ]);
  assert.deepEqual(yields.map(({ phase }) => phase), ['copy', 'copy', 'clip']);
}

console.log('terrain chunk surface tests passed');
