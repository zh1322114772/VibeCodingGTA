import { createHash } from 'node:crypto';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { createDowntownCivicPlazaPlan } from '../src/world/downtown-civic-plaza.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { legacyToWorld, ROAD_EDGES } from '../src/world/manifest.mjs';
import { planUrbanPublicAccessPaths } from '../src/world/urban-public-surface.mjs';

function pointInPolygon([x, z], polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index], b = polygon[previous];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

const authoredPlans = [
  createDowntownCivicPlazaPlan(),
  createNeonMileGardenPlan(),
];
const authoredCenters = authoredPlans.map(plan => {
  const world = legacyToWorld(plan.center[0], plan.center[1]);
  return [world.x, world.z];
});
authoredCenters.push([627.1261623835549, 696.0544373099686]);
const designedFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
const authoredIds = new Set(designedFaces.filter(face => authoredCenters.some(center => pointInPolygon(center, face.polygon)))
  .map(face => face.id));
const pavedUses = new Set(['forecourt', 'ground-hardscape', 'civic', 'service']);
const candidates = designedFaces.filter(face => !authoredIds.has(face.id)
  && (pavedUses.has(face.use) || face.use === 'park' || (face.use === 'building' && face.parcelCount > 0)));
const start = performance.now();
const faceTimings = [];
const plans = candidates.map(face => {
  const faceStart = performance.now();
  const plan = planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS });
  faceTimings.push({ id: face.id, region: face.regionId, use: face.use, area: +face.area.toFixed(1),
    vertices: face.polygon.length, parcelCount: face.parcelCount, ms: +(performance.now() - faceStart).toFixed(1) });
  return [face.id, plan];
});
const elapsedMs = performance.now() - start;
const routes = plans.reduce((sum, [, plan]) => sum + plan.routes.length, 0);
const quads = plans.reduce((sum, [, plan]) => sum + plan.quads.length, 0);
const digest = createHash('sha256').update(JSON.stringify(plans)).digest('hex');
console.log(JSON.stringify({
  pathPlanningMs: +elapsedMs.toFixed(1),
  candidateFaces: candidates.length,
  plannedRoutes: routes,
  plannedQuads: quads,
  planSha256: digest,
  authoredFaceCount: authoredIds.size,
  slowFaces: faceTimings.sort((a, b) => b.ms - a.ms).slice(0, 10),
}, null, 2));
