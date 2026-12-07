import assert from 'node:assert/strict';
import { ROAD_EDGES, WORLD_MANIFEST, isLegacyGroundWorldArea, isWorldLand, legacyToWorld, worldElevation, worldToLegacy } from '../src/world/manifest.mjs';
import { ROAD_SURFACE_LIFT, roadHalfWidth, roadSurfaceOffsets } from '../src/world/road-surface.mjs';
import { buildRenderedTerrainHeightGrid, sampleClippedTriangulatedGridHeight, sampleTriangulatedGridHeight } from '../src/world/terrain-surface.mjs';
import { blendLegacyEdgeElevation } from '../src/world/terrain-edge.mjs';

const smallGrid = buildRenderedTerrainHeightGrid({
  minX: 0,
  minZ: -1,
  maxX: 2,
  maxZ: 1,
  cellsX: 2,
  cellsZ: 1,
  includeVertex: x => x < 2,
  heightAt: (x, z) => x + z,
});
assert.ok(smallGrid.values instanceof Float32Array);
assert.deepEqual(smallGrid.grid, { columns: 3, rows: 2, minX: 0, minZ: -1, stepX: 1, stepZ: 2 });
assert.deepEqual(Array.from(smallGrid.values), [-1, 0, 0, 1, 2, 0]);
assert.equal(sampleTriangulatedGridHeight(smallGrid.values, smallGrid.grid, 0.5, 0), 0.5);
assert.throws(() => buildRenderedTerrainHeightGrid({
  minX: 1, minZ: 0, maxX: 0, maxZ: 1, cellsX: 1, cellsZ: 1, heightAt: () => 0,
}), /finite bounds/);
assert.throws(() => buildRenderedTerrainHeightGrid({
  minX: 0, minZ: 0, maxX: 1, maxZ: 1, cellsX: 1, cellsZ: 1, heightAt: () => Number.NaN,
}), /must be finite/);

const GRID_CELLS = 400;
const ridgeHeight = (x, z) => {
  const smoothstep = (value, low, high) => {
    const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  };
  const rise = smoothstep(z, 850, 930);
  const fall = 1 - smoothstep(z, 944, 1005);
  const cross = smoothstep(1 - Math.abs(x + 300) / 120, 0, 1);
  return Math.max(0, 16 * rise * fall * cross);
};
const { values: heights, grid: terrainGrid } = buildRenderedTerrainHeightGrid({
  minX: WORLD_MANIFEST.envelope.minX,
  minZ: WORLD_MANIFEST.envelope.minZ,
  maxX: WORLD_MANIFEST.envelope.maxX,
  maxZ: WORLD_MANIFEST.envelope.maxZ,
  cellsX: GRID_CELLS,
  cellsZ: GRID_CELLS,
  includeVertex: isWorldLand,
  heightAt: (worldX, worldZ) => {
    const local = worldToLegacy(worldX, worldZ);
    return blendLegacyEdgeElevation(local.x, local.z, worldElevation(worldX, worldZ), ridgeHeight(local.x, local.z));
  },
});
assert.ok(heights instanceof Float32Array);
assert.deepEqual(terrainGrid, {
  columns: GRID_CELLS + 1,
  rows: GRID_CELLS + 1,
  minX: WORLD_MANIFEST.envelope.minX,
  minZ: WORLD_MANIFEST.envelope.minZ,
  stepX: (WORLD_MANIFEST.envelope.maxX - WORLD_MANIFEST.envelope.minX) / GRID_CELLS,
  stepZ: (WORLD_MANIFEST.envelope.maxZ - WORLD_MANIFEST.envelope.minZ) / GRID_CELLS,
});
function groundY(x, z) {
  const world = legacyToWorld(x, z);
  if (isLegacyGroundWorldArea(world.x, world.z)) return ridgeHeight(x, z);
  const sampled = sampleClippedTriangulatedGridHeight(heights, terrainGrid, world.x, world.z, {
    isInside: (sampleX, sampleZ) => isWorldLand(sampleX, sampleZ)
      && !isLegacyGroundWorldArea(sampleX, sampleZ),
    heightAtBoundary: (sampleX, sampleZ) => {
      const local = worldToLegacy(sampleX, sampleZ);
      return blendLegacyEdgeElevation(local.x, local.z, worldElevation(sampleX, sampleZ), ridgeHeight(local.x, local.z));
    },
  });
  return sampled ?? blendLegacyEdgeElevation(x, z, worldElevation(world.x, world.z), ridgeHeight(x, z));
}

function barycentricY(point, a, b, c) {
  const denominator = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
  const u = ((b.z - c.z) * (point.x - c.x) + (c.x - b.x) * (point.z - c.z)) / denominator;
  const v = ((c.z - a.z) * (point.x - c.x) + (a.x - c.x) * (point.z - c.z)) / denominator;
  return u * a.y + v * b.y + (1 - u - v) * c.y;
}

let samples = 0, maximum = 0, maxSample = null;
const groups = { coast: 0, slope: 0, ordinary: 0 };
for (const edge of ROAD_EDGES.filter(road => !road.bridge)) {
  const centerline = [];
  for (let index = 1; index < edge.points.length; index += 1) {
    const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
    const length = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(length / 4));
    for (let k = 0; k < steps; k += 1) centerline.push([ax + (bx - ax) * k / steps, az + (bz - az) * k / steps]);
  }
  centerline.push(edge.points.at(-1));
  const halfWidth = roadHalfWidth(edge), offsets = roadSurfaceOffsets(halfWidth, 3);
  const rows = centerline.map(([x, z], index) => {
    const previous = centerline[Math.max(0, index - 1)], next = centerline[Math.min(centerline.length - 1, index + 1)];
    const dx = next[0] - previous[0], dz = next[1] - previous[1], length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length, nz = dx / length;
    return offsets.map(offset => {
      const worldX = x + nx * offset, worldZ = z + nz * offset, local = worldToLegacy(worldX, worldZ);
      return { x: local.x, z: local.z, y: groundY(local.x, local.z) + ROAD_SURFACE_LIFT };
    });
  });
  for (let i = 1; i < rows.length; i += 1) for (let j = 1; j < offsets.length; j += 1) {
    const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j], d = rows[i][j - 1];
    // Match appendRoadQuad's (a,b,c), (a,c,d) index order and sample the interiors.
    for (const [p, tri] of [
      [{ x: (a.x + b.x + c.x) / 3, z: (a.z + b.z + c.z) / 3 }, [a, b, c]],
      [{ x: (a.x + c.x + d.x) / 3, z: (a.z + c.z + d.z) / 3 }, [a, c, d]],
    ]) {
      const road = barycentricY(p, ...tri), ground = groundY(p.x, p.z), separation = Math.abs(road - ground);
      samples += 1;
      if (separation > maximum) { maximum = separation; maxSample = { edge: edge.id, x: p.x, z: p.z, road, ground, separation }; }
      const isCoast = edge.roadClass === 'scenic'
        || ['ocean-drive', 'starfish-key', 'west-cape', 'port-azure'].includes(edge.from)
        || ['ocean-drive', 'starfish-key', 'west-cape', 'port-azure'].includes(edge.to);
      const slope = Math.abs(groundY(a.x, a.z) - groundY(c.x, c.z)) / Math.hypot(c.x - a.x, c.z - a.z);
      groups[isCoast ? 'coast' : slope > 0.015 ? 'slope' : 'ordinary'] += 1;
    }
  }
}
console.log(JSON.stringify({ samples, groups, maximumSeparationM: maximum, maxSample }, null, 2));
assert.ok(samples >= 100, `expected >=100 road/terrain samples, got ${samples}`);
assert.ok(groups.coast > 0 && groups.slope > 0, 'sample set must include coasts and slopes');
assert.ok(maximum <= 0.08, `road-to-rendered-ground separation ${maximum.toFixed(4)} m exceeds 0.08 m at ${JSON.stringify(maxSample)}`);
