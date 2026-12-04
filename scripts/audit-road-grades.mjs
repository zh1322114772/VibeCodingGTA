import {
  ROAD_EDGES,
  WORLD_MANIFEST,
  isLegacyGroundWorldArea,
  isWorldLand,
  legacyToWorld,
  worldElevation,
  worldToLegacy,
} from '../src/world/manifest.mjs';
import { blendLegacyEdgeElevation } from '../src/world/terrain-edge.mjs';
import { sampleClippedTriangulatedGridHeight } from '../src/world/terrain-surface.mjs';
import { bridgeDeckHeightAtPoint } from '../src/world/road-surface.mjs';

const GRID_CELLS = 400;
const side = GRID_CELLS + 1;
const step = (WORLD_MANIFEST.envelope.maxX - WORLD_MANIFEST.envelope.minX) / GRID_CELLS;
const heights = new Float32Array(side * side);

const smoothstep = (value, low, high) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};
const ridgeHeight = (x, z) => {
  const rise = smoothstep(z, 850, 930);
  const fall = 1 - smoothstep(z, 944, 1005);
  const cross = smoothstep(1 - Math.abs(x + 300) / 120, 0, 1);
  return Math.max(0, 16 * rise * fall * cross);
};

for (let iz = 0; iz <= GRID_CELLS; iz += 1) {
  for (let ix = 0; ix <= GRID_CELLS; ix += 1) {
    const x = WORLD_MANIFEST.envelope.minX + ix * step;
    const z = WORLD_MANIFEST.envelope.minZ + iz * step;
    const local = worldToLegacy(x, z);
    heights[iz * side + ix] = blendLegacyEdgeElevation(
      local.x, local.z, worldElevation(x, z), ridgeHeight(local.x, local.z),
    );
  }
}

const terrainGrid = {
  columns: side,
  rows: side,
  minX: WORLD_MANIFEST.envelope.minX,
  minZ: WORLD_MANIFEST.envelope.minZ,
  stepX: step,
  stepZ: step,
};
const renderedGround = (x, z) => {
  const local = worldToLegacy(x, z);
  const world = legacyToWorld(local.x, local.z);
  if (isLegacyGroundWorldArea(world.x, world.z)) return ridgeHeight(local.x, local.z);
  const sampled = sampleClippedTriangulatedGridHeight(heights, terrainGrid, x, z, {
    isInside: (sampleX, sampleZ) => isWorldLand(sampleX, sampleZ)
      && !isLegacyGroundWorldArea(sampleX, sampleZ),
    heightAtBoundary: (sampleX, sampleZ) => {
      const sampleLocal = worldToLegacy(sampleX, sampleZ);
      return blendLegacyEdgeElevation(sampleLocal.x, sampleLocal.z, worldElevation(sampleX, sampleZ),
        ridgeHeight(sampleLocal.x, sampleLocal.z));
    },
  });
  return sampled ?? worldElevation(x, z);
};

const grades = ROAD_EDGES.map(edge => {
  const bridge = Boolean(edge.bridge);
  let maximum = 0;
  let at = null;
  let totalLength = 0;
  let staysOnLand = bridge ? null : true;
  let surfaceProfileValid = true;
  const surfaceHeight = (x, z) => {
    if (!bridge) return renderedGround(x, z);
    return bridgeDeckHeightAtPoint(edge, x, z, worldElevation, 0.1);
  };
  for (let index = 1; index < edge.points.length; index += 1) {
    const [ax, az] = edge.points[index - 1];
    const [bx, bz] = edge.points[index];
    const length = Math.hypot(bx - ax, bz - az);
    totalLength += length;
    const samples = Math.max(1, Math.ceil(length / 2));
    let previousX = ax, previousZ = az, previousY = surfaceHeight(ax, az);
    if (!Number.isFinite(previousY)) surfaceProfileValid = false;
    for (let sample = 1; sample <= samples; sample += 1) {
      const fraction = sample / samples;
      const x = ax + (bx - ax) * fraction;
      const z = az + (bz - az) * fraction;
      if (!bridge && !isWorldLand(x, z)) staysOnLand = false;
      const y = surfaceHeight(x, z);
      if (!Number.isFinite(y) || !Number.isFinite(previousY)) {
        surfaceProfileValid = false;
        previousX = x;
        previousZ = z;
        previousY = y;
        continue;
      }
      const grade = Math.abs(y - previousY) / Math.hypot(x - previousX, z - previousZ);
      if (grade > maximum) {
        maximum = grade;
        at = { x: +x.toFixed(2), z: +z.toFixed(2) };
      }
      previousX = x;
      previousZ = z;
      previousY = y;
    }
  }
  const bridgeEndpointsOnLand = bridge
    ? [edge.points[0], edge.points[edge.points.length - 1]].every(([x, z]) => isWorldLand(x, z))
    : null;
  return {
    id: edge.id,
    roadClass: edge.roadClass,
    surface: bridge ? 'rendered-bridge-deck' : 'rendered-land-clipped-terrain',
    bridge,
    bridgeEndpointsOnLand,
    surfaceProfileValid,
    lengthM: +totalLength.toFixed(1),
    maxGradePercent: +(maximum * 100).toFixed(2),
    staysOnLand,
    at,
  };
});

grades.sort((a, b) => b.maxGradePercent - a.maxGradePercent);
const byClass = grades.reduce((groups, grade) => {
  (groups[grade.roadClass] ??= []).push(grade);
  return groups;
}, {});
const gradeLimitPercent = roadClass => roadClass === 'highway' || roadClass === 'ramp' ? 8
  : roadClass === 'mountain' || roadClass === 'scenic' ? 15 : 12;
const aboveTarget = grades.filter(grade => !grade.surfaceProfileValid
  || grade.maxGradePercent > gradeLimitPercent(grade.roadClass));
const offLand = grades.filter(grade => !grade.bridge && !grade.staysOnLand);
const invalidBridgeEndpoints = grades.filter(grade => grade.bridge && !grade.bridgeEndpointsOnLand);
console.log(JSON.stringify({
  method: 'at-grade centerlines use 25 m rendered terrain triangles; bridge centerlines use the rendered deck profile; samples at <=2 m',
  roadCount: grades.length,
  bridgeCount: grades.filter(grade => grade.bridge).length,
  worstOverall: grades.slice(0, 30),
  aboveTarget,
  offLand,
  invalidBridgeEndpoints,
  invalidSurfaceProfiles: grades.filter(grade => !grade.surfaceProfileValid),
  classMaxima: Object.fromEntries(Object.entries(byClass).map(([roadClass, values]) => [
    roadClass,
    {
      maxGradePercent: values[0].maxGradePercent,
      edge: values[0].id,
      targetMaxPercent: gradeLimitPercent(roadClass),
      edgesOverTarget: values.filter(value => value.maxGradePercent > gradeLimitPercent(roadClass)).length,
    },
  ])),
}, null, 2));
if (aboveTarget.length || offLand.length || invalidBridgeEndpoints.length) process.exitCode = 1;
