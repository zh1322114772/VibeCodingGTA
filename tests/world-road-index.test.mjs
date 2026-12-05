import assert from 'node:assert/strict';
import { ROAD_EDGES, WORLD_MANIFEST, isWorldRoad } from '../src/world/manifest.mjs';

function exhaustiveIsWorldRoad(x, z, halfWidth = 8) {
  for (const edge of ROAD_EDGES) {
    const minX = Math.min(...edge.points.map(([pointX]) => pointX));
    const maxX = Math.max(...edge.points.map(([pointX]) => pointX));
    const minZ = Math.min(...edge.points.map(([, pointZ]) => pointZ));
    const maxZ = Math.max(...edge.points.map(([, pointZ]) => pointZ));
    if (x < minX - halfWidth || x > maxX + halfWidth || z < minZ - halfWidth || z > maxZ + halfWidth) continue;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1];
      const [bx, bz] = edge.points[i];
      const dx = bx - ax;
      const dz = bz - az;
      const lengthSquared = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared));
      if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) <= halfWidth) return true;
    }
  }
  return false;
}

function assertParity(points, widths, label) {
  for (const [x, z] of points) for (const halfWidth of widths) {
    assert.equal(isWorldRoad(x, z, halfWidth), exhaustiveIsWorldRoad(x, z, halfWidth),
      `${label}: parity mismatch at (${x}, ${z}), halfWidth=${halfWidth}`);
  }
}

const boundaryPoints = [];
let segmentCount = 0;
for (const edge of ROAD_EDGES) {
  for (const [x, z] of edge.points) boundaryPoints.push([x, z]);
  for (let i = 1; i < edge.points.length; i += 1) {
    segmentCount += 1;
    // A deterministic spread of segments catches both short street and long highway cases.
    if (segmentCount % 13 !== 0) continue;
    const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz) || 1;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const nx = -dz / length, nz = dx / length;
    boundaryPoints.push([mx, mz]);
    for (const width of [0, 1.5, 8, 12, 250]) {
      boundaryPoints.push([mx + nx * width, mz + nz * width]);
      boundaryPoints.push([mx + nx * (width + 1e-7), mz + nz * (width + 1e-7)]);
    }
  }
}
assertParity(boundaryPoints, [0, 1.5, 8, 12], 'canonical endpoints/boundaries');

const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
const randomPoints = Array.from({ length: 300 }, (_, i) => [
  minX + (maxX - minX) * (((i * 7919 + 29) % 1009) / 1009),
  minZ + (maxZ - minZ) * (((i * 3571 + 113) % 1013) / 1013),
]);
randomPoints.push([minX - 1000, minZ - 1000], [maxX + 1000, maxZ + 1000], [0, 0]);
assertParity(randomPoints, [0, 1.5, 8, 12, 250, 5000], 'canonical randomized/exterior');

// These values retain the old function's permissive JavaScript arithmetic semantics via fallback.
const unusualPoints = [
  [NaN, 0], [0, NaN], [Infinity, 0], [-Infinity, 0],
  [Number.MAX_SAFE_INTEGER * 2, -Number.MAX_SAFE_INTEGER * 2],
  [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
];
assertParity(unusualPoints, [8, -1, NaN, Infinity, -Infinity], 'unusual inputs');

console.log(`World road index matches the exhaustive oracle for ${boundaryPoints.length + randomPoints.length + unusualPoints.length} points, varied widths, and ${segmentCount} canonical segments.`);
