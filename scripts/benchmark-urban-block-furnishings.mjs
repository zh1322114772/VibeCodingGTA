import { createHash } from 'node:crypto';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { createDowntownCivicPlazaPlan } from '../src/world/downtown-civic-plaza.mjs';
import { createDowntownMarketCommonsPlan } from '../src/world/downtown-market-commons.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { legacyToWorld, ROAD_EDGES, worldElevation, worldToLegacy } from '../src/world/manifest.mjs';
import { planUrbanPublicAccessPaths } from '../src/world/urban-public-surface.mjs';

function pointInPolygon([x, z], polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

const marketCenter = worldToLegacy(627.1261623835549, 696.0544373099686);
const marketEntrances = [
  worldToLegacy(759.0353711617465, 583.6444007612652),
  worldToLegacy(746.0929015337616, 701.1736516993677),
].map(point => [point.x - marketCenter.x, point.z - marketCenter.z]);
const authoredPlans = [createDowntownCivicPlazaPlan(), createNeonMileGardenPlan(),
  createDowntownMarketCommonsPlan({ center: [marketCenter.x, marketCenter.z], entrances: marketEntrances })];
const authoredCenters = authoredPlans.map(plan => {
  const point = legacyToWorld(plan.center[0], plan.center[1]);
  return [point.x, point.z];
});
const designedFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
const authoredIds = new Set(designedFaces.filter(face => authoredCenters.some(center => pointInPolygon(center, face.polygon)))
  .map(face => face.id));
const pavedUses = new Set(['forecourt', 'ground-hardscape', 'civic', 'service']);
const publicFaces = designedFaces.filter(face => !authoredIds.has(face.id)
  && (pavedUses.has(face.use) || face.use === 'park' || (face.use === 'building' && face.parcelCount > 0)));
const pathPlansByFace = new Map(publicFaces.map(face => [face.id,
  planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
const options = {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  excludedFaceIds: [...authoredIds],
  groundHeightAt: worldElevation,
  includeOccupiedResiduals: true,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
  pathPlansByFace,
};
const start = performance.now();
const plan = planUrbanBlockFurnishings(designedFaces, options);
const elapsedMs = performance.now() - start;
const byKind = {};
const byRegion = {};
for (const feature of plan) {
  byKind[feature.kind] = (byKind[feature.kind] ?? 0) + 1;
  byRegion[feature.district] = (byRegion[feature.district] ?? 0) + 1;
}
const planSha256 = createHash('sha256').update(JSON.stringify(plan)).digest('hex');
const expectedPlanSha256 = '8f7ce8474ceff0eb71cfc8ef2e8d59311ab306580bc35f7b27c4bc8e03c641e4';
const matchesBaseline = planSha256 === expectedPlanSha256;
console.log(JSON.stringify({
  furnishingPlanningMs: +elapsedMs.toFixed(1),
  designedFaces: designedFaces.length,
  authoredFaceCount: authoredIds.size,
  pathPlanCount: pathPlansByFace.size,
  featureCount: plan.length,
  byKind,
  byRegion,
  planSha256,
  matchesBaseline,
}, null, 2));
if (!matchesBaseline) process.exitCode = 1;
