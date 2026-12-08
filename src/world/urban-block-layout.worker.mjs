import { extractUrbanBlockFaces, selectFurnishedEmptyBlockFaces } from './urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { ROAD_EDGES, worldElevation } from './manifest.mjs';
import { planPortYardDetails } from './port-yard-details.mjs';
import {
  URBAN_A13_LANDSCAPE_FACE_IDS,
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  planUrbanPublicAccessPaths,
  planUrbanPublicSurfaceTiles,
} from './urban-public-surface.mjs';

function expandedFeatureFootprint(feature, padding = .85) {
  const width = feature.width + padding, depth = feature.depth + padding;
  const cosine = Math.cos(feature.rotation), sine = Math.sin(feature.rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [feature.position.x + cosine * x + sine * z,
      feature.position.z - sine * x + cosine * z];
  });
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index], b = polygon[previous];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

self.addEventListener('message', ({ data }) => {
  try {
    const planningStartedAt = performance.now();
    const courtyardCenters = Array.isArray(data?.courtyardCenters) ? data.courtyardCenters : [];
    const extractionStartedAt = performance.now();
    const originalFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
    const designedFaces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
    const faceExtractionMs = performance.now() - extractionStartedAt;
    const classificationStartedAt = performance.now();
    const authoredCourtyardFaceIds = designedFaces.filter(face => courtyardCenters.some(center =>
      pointInPolygon(center, face.polygon))).map(face => face.id);
    const authoredFaceSet = new Set(authoredCourtyardFaceIds);
    const pavedUses = new Set(['forecourt', 'ground-hardscape', 'civic', 'service']);
    const publicFaceCandidates = designedFaces.filter(face => !authoredFaceSet.has(face.id)
      && (pavedUses.has(face.use) || face.use === 'park'
        || (face.use === 'building' && face.parcelCount > 0)));
    const classificationMs = performance.now() - classificationStartedAt;
    const pathPlanningStartedAt = performance.now();
    const urbanA13Faces = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);
    const pathPlansByFace = new Map(publicFaceCandidates.map(face => [face.id,
      planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
    const urbanA13FacesForLayout = designedFaces.filter(face => urbanA13Faces.has(face.id));
    const preliminaryFurnishingStartedAt = performance.now();
    const preliminaryA13Furnishings = planUrbanBlockFurnishings(urbanA13FacesForLayout, {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      excludedFaceIds: authoredCourtyardFaceIds,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 128,
      pathPlansByFace,
    });
    const preliminaryFurnishingMs = performance.now() - preliminaryFurnishingStartedAt;
    for (const face of urbanA13FacesForLayout) {
      const features = preliminaryA13Furnishings.filter(feature => feature.id.startsWith(`${face.id}:`));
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
    const furnishingStartedAt = performance.now();
    const urbanBlockFurnishingPlan = planUrbanBlockFurnishings(designedFaces, {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      excludedFaceIds: authoredCourtyardFaceIds,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 128,
      residualAreaPerFeature: 360,
      pathPlansByFace,
    });
    const furnishingPlanningMs = preliminaryFurnishingMs + performance.now() - furnishingStartedAt;
    const urbanBlockFaces = selectFurnishedEmptyBlockFaces(originalFaces, designedFaces, urbanBlockFurnishingPlan);
    const surfacePlanningStartedAt = performance.now();
    const urbanPublicSurfacePlans = urbanBlockFaces
      .filter(face => !authoredFaceSet.has(face.id)
        && (pavedUses.has(face.use) || (pathPlansByFace.get(face.id)?.routes?.length ?? 0) > 0))
      .map(face => ({
        faceId: face.id,
        use: face.use,
        tiles: pavedUses.has(face.use) ? planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS }) : [],
        pathRoutes: pathPlansByFace.get(face.id)?.routes ?? [],
        pathQuads: pathPlansByFace.get(face.id)?.quads ?? [],
      }));
    const surfacePlanningMs = performance.now() - surfacePlanningStartedAt;
    const portYardStartedAt = performance.now();
    const portYardDetailPlan = planPortYardDetails(urbanBlockFaces, {
      parcels: BUILDING_PARCELS,
      groundHeightAt: worldElevation,
    });
    const portYardPlanningMs = performance.now() - portYardStartedAt;
    const planningMetrics = {
      totalMs: performance.now() - planningStartedAt,
      faceExtractionMs,
      classificationMs,
      pathPlanningMs,
      pathCandidateFaces: publicFaceCandidates.length,
      plannedPathRoutes: [...pathPlansByFace.values()].reduce((sum, plan) => sum + plan.routes.length, 0),
      plannedInteriorPathSegments: [...pathPlansByFace.values()]
        .reduce((sum, plan) => sum + plan.networkSegments.length, 0),
      plannedPathQuads: [...pathPlansByFace.values()].reduce((sum, plan) => sum + plan.quads.length, 0),
      furnishingPlanningMs,
      surfacePlanningMs,
      portYardPlanningMs,
    };
    self.postMessage({ urbanBlockFaces, urbanBlockFurnishingPlan, authoredCourtyardFaceIds,
      urbanPublicSurfacePlans, portYardDetailPlan, planningMetrics });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
});
