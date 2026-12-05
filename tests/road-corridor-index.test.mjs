import assert from 'node:assert/strict';
import { ROAD_EDGES, WORLD_MANIFEST } from '../src/world/manifest.mjs';
import { createRoadCorridorIndex, isRoadCorridorClear, roadHalfWidth } from '../src/world/road-surface.mjs';

const roads = [
  { id: 'horizontal', kind: 'local', points: [[-20, 0], [20, 0]] },
  { id: 'diagonal', pavedWidthM: 10, points: [[0, 0], [20, 20]] },
  { id: 'large', points: [[-1000, 400], [1000, 400]] },
  { id: 'invalid-coordinate', points: [[NaN, 10], [15, 10]] },
];
const index = createRoadCorridorIndex(roads, { cellSize: 8 });

function compare(roadArray, roadIndex, points, margins = [0, 0.5, 4]) {
  for (const [x, z] of points) for (const margin of margins) {
    const expected = isRoadCorridorClear(roadArray, x, z, margin);
    assert.equal(isRoadCorridorClear(roadArray, x, z, margin, roadIndex), expected,
      `indexed result differs at (${x}, ${z}) margin ${margin}`);
  }
}

// Inclusive exact corridor boundary and points either side of it, including a diagonal.
const horizontalHalfWidth = roadHalfWidth(roads[0]);
const diagonalBoundary = Math.sqrt(2) * (roadHalfWidth(roads[1]) + 0.5);
compare(roads, index, [
  [0, 0], [0, horizontalHalfWidth], [0, horizontalHalfWidth + 1e-8],
  [10, 10 + diagonalBoundary], [10, 10 + diagonalBoundary + 1e-8],
  [-24, 0], [24, 0], [0, -4], [0, 4], [3000, 3000], [1e100, -1e100],
]);
assert.equal(isRoadCorridorClear(roads, 0, horizontalHalfWidth, 0, index), false,
  'points exactly on the corridor edge must remain blocked');

// A mismatched array reference must use the exhaustive input array.
const otherRoads = [{ id: 'other', points: [[100, 100], [120, 100]] }];
assert.equal(isRoadCorridorClear(otherRoads, 110, 100, 0, index), false);
assert.equal(isRoadCorridorClear(otherRoads, 110, 100, 0), false);
assert.equal(isRoadCorridorClear(otherRoads, 0, 0, 0, index), true);

// Broken width metadata remains an exhaustive-time error rather than failing index construction.
const invalidRoads = [{ pavedWidthM: NaN, points: [[0, 0], [1, 0]] }];
const invalidIndex = createRoadCorridorIndex(invalidRoads);
assert.throws(() => isRoadCorridorClear(invalidRoads, 0, 0, 0, invalidIndex), /paved width/i);

// Compare deterministic canonical-world points and road endpoints against the exhaustive helper.
const canonicalIndex = createRoadCorridorIndex(ROAD_EDGES);
const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
const canonicalPoints = [];
for (let i = 0; i < 250; i += 1) {
  const xMix = ((i * 7919) % 1009) / 1009;
  const zMix = ((i * 3571 + 113) % 1013) / 1013;
  canonicalPoints.push([minX + (maxX - minX) * xMix, minZ + (maxZ - minZ) * zMix]);
}
for (const edge of ROAD_EDGES) {
  const halfWidth = roadHalfWidth(edge);
  for (let i = 1; i < edge.points.length; i += 1) {
    const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
    const length = Math.hypot(bx - ax, bz - az) || 1;
    const x = (ax + bx) / 2, z = (az + bz) / 2;
    const nx = -(bz - az) / length, nz = (bx - ax) / length;
    canonicalPoints.push([x, z], [x + nx * halfWidth, z + nz * halfWidth],
      [x + nx * (halfWidth + 1e-7), z + nz * (halfWidth + 1e-7)]);
  }
}
compare(ROAD_EDGES, canonicalIndex, canonicalPoints, [0, 0.5, 4.5]);

console.log(`Indexed road corridor matches exhaustive checks for ${canonicalPoints.length + 11} points and 3 margins.`);
