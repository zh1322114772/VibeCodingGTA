import { extractUrbanBlockFaces, selectFurnishedEmptyBlockFaces } from './urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths } from './urban-a13-layout.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { ROAD_EDGES, worldElevation } from './manifest.mjs';
import { planPortYardDetails } from './port-yard-details.mjs';
import {
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
  planUrbanPublicSurfaceTiles,
} from './urban-public-surface.mjs';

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
    const pathPlansByFace = new Map(publicFaceCandidates.filter(face => !urbanA13Faces.has(face.id)).map(face => [face.id,
      planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
    const urbanA13FacesForLayout = designedFaces.filter(face => urbanA13Faces.has(face.id));
    const a13Layout = planUrbanA13AccessPaths(urbanA13FacesForLayout, {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      groundHeightAt: worldElevation,
      maxFeaturesPerFace: 128,
      residualAreaPerFeature: 360,
    });
    for (const [faceId, pathPlan] of a13Layout.pathPlansByFace) pathPlansByFace.set(faceId, pathPlan);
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
      reservedFeaturesByFace: a13Layout.reservedFeaturesByFace,
    });
    const furnishingPlanningMs = performance.now() - furnishingStartedAt;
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
      a13ReservedBeds: a13Layout.reservedBedCount,
      a13BedReservationMs: a13Layout.bedReservationMs,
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
