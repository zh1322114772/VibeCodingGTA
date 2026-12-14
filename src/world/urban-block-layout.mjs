import { planCinemaApproach } from './cinema-approach.mjs';
import { LANDMARKS } from './landmarks.mjs';
import { createRoadPavingClipper } from './road-paving-clipper.mjs';
import { extractUrbanBlockFaceVariants, selectFurnishedEmptyBlockFaces } from './urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import {
  planUrbanA13AccessPaths,
  URBAN_A13_LAYOUT_FACE_IDS,
  URBAN_A13_REVIEW_FACE_IDS,
} from './urban-a13-layout.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { ROAD_EDGES, worldElevation } from './manifest.mjs';
import { planPortYardDetails } from './port-yard-details.mjs';
import { indexUrbanFeaturesByFace } from './urban-features-by-face.mjs';
import { planUrbanA13Faces } from './urban-a13-face-layout-pool.mjs';
import { planNeonMileMarqueePromenade } from './neon-mile-marquee-promenade.mjs';
import {
  MARQUEE_SQUARE_FACE_ID,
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

export async function planUrbanBlockLayout(data) {
    const planningStartedAt = performance.now();
    const courtyardCenters = Array.isArray(data?.courtyardCenters) ? data.courtyardCenters : [];
    const extractionStartedAt = performance.now();
    const { originalFaces, designedFaces } = extractUrbanBlockFaceVariants(ROAD_EDGES, { parcels: BUILDING_PARCELS });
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
    const urbanA13Faces = new Set(URBAN_A13_LAYOUT_FACE_IDS);
    const pathPlansByFace = new Map(publicFaceCandidates.filter(face => !urbanA13Faces.has(face.id)).map(face => [face.id,
      planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
    const urbanA13AccessFaces = designedFaces.filter(face => urbanA13Faces.has(face.id));
    // Marquee Square keeps its established 55 fixture placements and routes
    // the added interior promenade around them first. Run the common A13
    // residual garden/amenity pass on that completed path plan below.
    const reviewFaceIds = new Set(URBAN_A13_REVIEW_FACE_IDS);
    const urbanA13FacesForLayout = designedFaces.filter(face => reviewFaceIds.has(face.id));
    const a13Layout = planUrbanA13AccessPaths(urbanA13AccessFaces, {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      groundHeightAt: worldElevation,
      maxFeaturesPerFace: 128,
      residualAreaPerFeature: 360,
    });
    for (const [faceId, pathPlan] of a13Layout.pathPlansByFace) pathPlansByFace.set(faceId, pathPlan);
    const pathPlanningMs = performance.now() - pathPlanningStartedAt;
    const furnishingStartedAt = performance.now();
    // Reserved features already include the preserved Downtown fixtures.
    const urbanBlockFurnishingPlan = [...planUrbanBlockFurnishings(designedFaces, {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      excludedFaceIds: authoredCourtyardFaceIds,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 128,
      residualAreaPerFeature: 360,
      pathPlansByFace,
      reservedFeaturesByFace: a13Layout.reservedFeaturesByFace,
    })];
    const furnishingFeaturesByFace = indexUrbanFeaturesByFace(urbanBlockFurnishingPlan);
    const furnishingPlanningMs = performance.now() - furnishingStartedAt;
    const marqueePromenadeStartedAt = performance.now();
    const marqueeFace = designedFaces.find(face => face.id === MARQUEE_SQUARE_FACE_ID);
    const marqueePromenade = marqueeFace ? planNeonMileMarqueePromenade(marqueeFace, {
      parcels: BUILDING_PARCELS,
      features: urbanBlockFurnishingPlan,
    }) : null;
    const baseMarqueePathPlan = marqueeFace ? pathPlansByFace.get(marqueeFace.id) : null;
    if (baseMarqueePathPlan && marqueePromenade?.pathQuads.length) {
      const promenadeSegments = marqueePromenade.pathRoutes.map(route => ({
        id: route.id,
        a: route.points[0],
        b: route.points.at(-1),
        width: route.width,
      }));
      pathPlansByFace.set(marqueeFace.id, Object.freeze({
        ...baseMarqueePathPlan,
        connectorRoutes: Object.freeze([...(baseMarqueePathPlan.connectorRoutes ?? []), ...marqueePromenade.pathRoutes]),
        networkSegments: Object.freeze([...(baseMarqueePathPlan.networkSegments ?? []), ...promenadeSegments]),
        quads: Object.freeze([...(baseMarqueePathPlan.quads ?? []), ...marqueePromenade.pathQuads]),
      }));
    }
    const marqueePromenadePlanningMs = performance.now() - marqueePromenadeStartedAt;
    let a13MeadowCoverPlanningMs = 0;
    let a13ResidualGardenPlanningMs = 0;
    let a13ResidualGardenBeds = 0;
    let a13ResidualConnectorRoutes = 0;
    let a13ResidualConnectorQuads = 0;
    let a13ResidualConnectorCells = 0;
    let a13GapAmenityPlanningMs = 0;
    let a13GapAmenities = 0;
    let a13GapPlantingPlanningMs = 0;
    let a13GapPlantingRasterMs = 0;
    let a13GapPlantingFeatures = 0;
    let a13GapConnectorPlanningMs = 0;
    let a13GapConnectorRoutes = 0;
    let a13GapConnectorQuads = 0;
    let a13GroundcoverPlanningMs = 0;
    let a13GroundcoverClusters = 0;
    const a13FaceResults = await planUrbanA13Faces(urbanA13FacesForLayout, pathPlansByFace, furnishingFeaturesByFace);
    for (let faceIndex = 0; faceIndex < urbanA13FacesForLayout.length; faceIndex += 1) {
      const face = urbanA13FacesForLayout[faceIndex];
      const result = a13FaceResults[faceIndex];
      pathPlansByFace.set(face.id, result.pathPlan);
      urbanBlockFurnishingPlan.push(...result.addedFeatures);
      furnishingFeaturesByFace.set(face.id, result.faceFeatures);
      a13MeadowCoverPlanningMs += result.metrics.meadowCoverPlanningMs;
      a13ResidualGardenPlanningMs += result.metrics.residualGardenPlanningMs;
      a13ResidualGardenBeds += result.metrics.residualGardenBeds;
      a13ResidualConnectorRoutes += result.metrics.residualConnectorRoutes;
      a13ResidualConnectorQuads += result.metrics.residualConnectorQuads;
      a13ResidualConnectorCells += result.metrics.residualConnectorCells;
      a13GapAmenityPlanningMs += result.metrics.gapAmenityPlanningMs;
      a13GapAmenities += result.metrics.gapAmenities;
      a13GapPlantingPlanningMs += result.metrics.gapPlantingPlanningMs;
      a13GapPlantingRasterMs += result.metrics.gapPlantingRasterMs;
      a13GapPlantingFeatures += result.metrics.gapPlantingFeatures;
      a13GapConnectorPlanningMs += result.metrics.gapConnectorPlanningMs;
      a13GapConnectorRoutes += result.metrics.gapConnectorRoutes;
      a13GapConnectorQuads += result.metrics.gapConnectorQuads;
      a13GroundcoverPlanningMs += result.metrics.groundcoverPlanningMs;
      a13GroundcoverClusters += result.metrics.groundcoverClusters;
    }
    const urbanBlockFaces = selectFurnishedEmptyBlockFaces(originalFaces, designedFaces, urbanBlockFurnishingPlan);
    const surfacePlanningStartedAt = performance.now();
    const clipPaving = createRoadPavingClipper(ROAD_EDGES);
    const urbanPublicSurfacePlans = urbanBlockFaces
      .filter(face => !authoredFaceSet.has(face.id)
        && (pavedUses.has(face.use)
          || (pathPlansByFace.get(face.id)?.routes?.length ?? 0) > 0
          || (pathPlansByFace.get(face.id)?.connectorRoutes?.length ?? 0) > 0))
      .map(face => ({
        faceId: face.id,
        use: face.use,
        tiles: pavedUses.has(face.use) ? clipPaving(planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS })) : [],
        pathRoutes: [
          ...(pathPlansByFace.get(face.id)?.routes ?? []),
          ...(pathPlansByFace.get(face.id)?.connectorRoutes ?? []),
        ],
        pathQuads: clipPaving(pathPlansByFace.get(face.id)?.quads ?? []),
        landscapeQuads: pathPlansByFace.get(face.id)?.landscapeQuads ?? [],
      }));
    const cinema = planCinemaApproach(ROAD_EDGES, LANDMARKS.find(site => site.name === 'Sunset Cinema'));
    urbanBlockFurnishingPlan.push(...cinema.features);
    urbanPublicSurfacePlans.push(cinema.surface);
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
      plannedPathRoutes: [...pathPlansByFace.values()].reduce((sum, plan) =>
        sum + plan.routes.length + (plan.connectorRoutes?.length ?? 0), 0),
      plannedInteriorPathSegments: [...pathPlansByFace.values()]
        .reduce((sum, plan) => sum + plan.networkSegments.length, 0),
      plannedPathQuads: [...pathPlansByFace.values()].reduce((sum, plan) => sum + plan.quads.length, 0),
      a13LandscapeCoverQuads: [...pathPlansByFace.values()].reduce((sum, plan) => sum + (plan.landscapeQuads?.length ?? 0), 0),
      a13LandscapeCoverAreaM2: +[...pathPlansByFace.values()]
        .flatMap(plan => plan.landscapeQuads ?? []).reduce((sum, quad) => sum + quad.areaM2, 0).toFixed(1),
      a13MeadowCoverPlanningMs,
      a13ResidualGardenBeds,
      a13ResidualGardenPlanningMs,
      a13ResidualConnectorRoutes,
      a13ResidualConnectorQuads,
      a13ResidualConnectorCells,
      a13GapAmenities,
      a13GapAmenityPlanningMs,
      a13GapPlantingFeatures,
      a13GapPlantingPlanningMs,
      a13GapPlantingRasterMs,
      a13GapConnectorRoutes,
      a13GapConnectorQuads,
      a13GapConnectorPlanningMs,
      a13GroundcoverClusters,
      a13GroundcoverPlanningMs,
      furnishingPlanningMs,
      marqueePromenadePlanningMs,
      marqueePromenadeRoutes: marqueePromenade?.pathRoutes.length ?? 0,
      marqueePromenadeQuads: marqueePromenade?.pathQuads.length ?? 0,
      surfacePlanningMs,
      portYardPlanningMs,
    };
    return { urbanBlockFaces, urbanBlockFurnishingPlan, authoredCourtyardFaceIds,
      urbanPublicSurfacePlans, portYardDetailPlan, planningMetrics };
}
