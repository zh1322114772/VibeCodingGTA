import { createHash } from 'node:crypto';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { createDowntownCivicPlazaPlan } from '../src/world/downtown-civic-plaza.mjs';
import { createDowntownMarketCommonsPlan } from '../src/world/downtown-market-commons.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { legacyToWorld, ROAD_EDGES, worldElevation, worldToLegacy } from '../src/world/manifest.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
} from '../src/world/urban-public-surface.mjs';

function expandedFeatureFootprint(feature, padding = .85) {
  const width = feature.width + padding, depth = feature.depth + padding;
  const cosine = Math.cos(feature.rotation), sine = Math.sin(feature.rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [feature.position.x + cosine * x + sine * z,
      feature.position.z - sine * x + cosine * z];
  });
}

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
const totalStartedAt = performance.now();
const pathPlanningStartedAt = performance.now();
const pathPlansByFace = new Map(publicFaces.map(face => [face.id,
  planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
const targetIds = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);
const targetFaces = designedFaces.filter(face => targetIds.has(face.id));
const preliminaryStartedAt = performance.now();
const commonOptions = {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  excludedFaceIds: [...authoredIds],
  groundHeightAt: worldElevation,
  includeOccupiedResiduals: true,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
};
const preliminaryFeatures = planUrbanBlockFurnishings(targetFaces, {
  ...commonOptions,
  pathPlansByFace,
});
const preliminaryFurnishingMs = performance.now() - preliminaryStartedAt;
for (const face of targetFaces) {
  const features = preliminaryFeatures.filter(feature => feature.id.startsWith(`${face.id}:`));
  pathPlansByFace.set(face.id, planUrbanPublicAccessPaths(face, {
    parcels: BUILDING_PARCELS,
    interiorSpacing: face.regionId === 'neon-mile'
      ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
    interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
    obstacles: features.filter(feature => feature.blocksMovement !== false)
      .map(feature => expandedFeatureFootprint(feature)),
  }));
}
const pathPlanningMs = performance.now() - pathPlanningStartedAt;
const options = {
  ...commonOptions,
  pathPlansByFace,
};
const start = performance.now();
const plan = planUrbanBlockFurnishings(designedFaces, options);
const elapsedMs = performance.now() - start;
const totalMs = performance.now() - totalStartedAt;
const byKind = {};
const byRegion = {};
for (const feature of plan) {
  byKind[feature.kind] = (byKind[feature.kind] ?? 0) + 1;
  byRegion[feature.district] = (byRegion[feature.district] ?? 0) + 1;
}
const planSha256 = createHash('sha256').update(JSON.stringify(plan)).digest('hex');
const expectedPlanSha256 = '8cdfb629ccef6267f1172321722f7a7c1afae4693e30f34116d1caeea4157bbd';
const matchesBaseline = planSha256 === expectedPlanSha256;
console.log(JSON.stringify({
  totalMs: +totalMs.toFixed(1),
  pathPlanningMs: +pathPlanningMs.toFixed(1),
  preliminaryFurnishingMs: +preliminaryFurnishingMs.toFixed(1),
  furnishingPlanningMs: +elapsedMs.toFixed(1),
  designedFaces: designedFaces.length,
  authoredFaceCount: authoredIds.size,
  pathPlanCount: pathPlansByFace.size,
  plannedInteriorPathSegments: [...pathPlansByFace.values()].reduce((sum, plan) => sum + plan.networkSegments.length, 0),
  plannedPathQuads: [...pathPlansByFace.values()].reduce((sum, plan) => sum + plan.quads.length, 0),
  a13UrbanReviewFaces: targetFaces.map(face => {
    const features = plan.filter(feature => feature.id.startsWith(`${face.id}:`));
    const openArea = face.area - (face.parcelFootprintAreaM2 ?? 0);
    const bedArea = features.filter(feature => feature.kind === 'landscapeBed')
      .reduce((sum, feature) => sum + feature.width * feature.depth, 0);
    return {
      id: face.id,
      beds: features.filter(feature => feature.kind === 'landscapeBed').length,
      bedAreaCoverage: +(bedArea / openArea).toFixed(3),
      trees: features.filter(feature => feature.kind === 'tree').length,
      amenities: features.filter(feature => ['bench', 'lamp', 'sculpture'].includes(feature.kind)).length,
      pathSegments: pathPlansByFace.get(face.id)?.networkSegments.length ?? 0,
      pathQuads: pathPlansByFace.get(face.id)?.quads.length ?? 0,
    };
  }),
  featureCount: plan.length,
  byKind,
  byRegion,
  planSha256,
  matchesBaseline,
}, null, 2));
if (!matchesBaseline) process.exitCode = 1;
