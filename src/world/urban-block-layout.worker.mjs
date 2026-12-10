import { extractUrbanBlockFaceVariants, selectFurnishedEmptyBlockFaces } from './urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths } from './urban-a13-layout.mjs';
import {
  planUrbanA13MeadowCover,
  prepareUrbanA13MeadowCoverStaticQuery,
} from './urban-a13-meadow-cover.mjs';
import { planUrbanA13GroundcoverClusters } from './urban-a13-groundcover-clusters.mjs';
import { planUrbanA13GapAmenities } from './urban-a13-gap-amenities.mjs';
import { planUrbanA13GapConnectors } from './urban-a13-gap-connectors.mjs';
import { urbanA13GapConnectorTargetsForFace } from './urban-a13-gap-connector-targets.mjs';
import { planA13GapPlanting } from './urban-a13-gap-planting.mjs';
import { buildUrbanA13AuditMask } from './urban-a13-audit-mask.mjs';
import { rotatedFootprintCorners } from './map-geometry.mjs';
import {
  A13_RESIDUAL_GARDEN_CELL_SIZE,
  A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
  planUrbanA13ResidualGardenPlan,
} from './urban-a13-residual-gardens.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { ROAD_EDGES, worldElevation } from './manifest.mjs';
import { planPortYardDetails } from './port-yard-details.mjs';
import { appendUrbanFeaturesForFace, indexUrbanFeaturesByFace } from './urban-features-by-face.mjs';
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

function parcelFootprint(parcel) {
  const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
  return rotatedFootprintCorners(center[0], center[1], parcel.width ?? parcel.w,
    parcel.depth ?? parcel.d, parcel.rotation ?? 0).map(({ x, z }) => [x, z]);
}

function roadCorridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= Number.EPSILON) return rotatedFootprintCorners(a[0], a[1], width, width, 0)
    .map(({ x, z }) => [x, z]);
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function createRoadSurfacePolygons(roadEdges) {
  const polygons = [];
  for (const edge of roadEdges) {
    const points = edge.points ?? [];
    const sidewalkWidth = edge.sidewalk ? 2 * (edge.sidewalkWidthM ?? 2.5) : 0;
    const width = (edge.pavedWidthM ?? 7.6) + sidewalkWidth;
    for (let index = 1; index < points.length; index += 1)
      polygons.push(roadCorridor(points[index - 1], points[index], width));
  }
  return polygons;
}

const URBAN_A13_ROAD_SURFACES = createRoadSurfacePolygons(ROAD_EDGES);

function buildGapPlantingRaster(face, pathQuads, features) {
  const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)
    .map(parcelFootprint);
  const plantedSurfaces = features.filter(feature =>
    ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind)
      && Array.isArray(feature.footprint)).map(feature => feature.footprint);
  return buildUrbanA13AuditMask(face, {
    cellSizeM: 1,
    blockingLayers: [parcels, pathQuads, plantedSurfaces, URBAN_A13_ROAD_SURFACES],
  });
}

function groundcoverFeature(face, site) {
  const width = 1.8, depth = 1.8, rotation = (site.seed / 0x7fffffff) * Math.PI * 2;
  return Object.freeze({
    id: `${face.id}:furnishing:${site.id.slice(face.id.length + 1)}:flowerCluster`,
    groupId: site.groupId,
    seed: site.seed,
    kind: 'flowerCluster',
    blocksMovement: false,
    district: face.regionId,
    material: `${face.regionId}-flowerCluster`,
    position: Object.freeze({ x: site.x, y: worldElevation(site.x, site.z), z: site.z }),
    rotation,
    width,
    depth,
    height: .82,
    footprint: site.renderedFootprint,
  });
}

function residualGardenFeature(face, bed) {
  return Object.freeze({
    id: `${face.id}:furnishing:${bed.id.slice(face.id.length + 1)}:landscapeBed`,
    seed: bed.seed,
    role: bed.role,
    kind: 'landscapeBed',
    blocksMovement: true,
    district: face.regionId,
    material: `${face.regionId}-landscapeBed`,
    position: Object.freeze({ x: bed.x, y: worldElevation(bed.x, bed.z), z: bed.z }),
    rotation: bed.rotation,
    width: bed.width,
    depth: bed.depth,
    height: bed.height,
    footprint: bed.footprint,
  });
}

self.addEventListener('message', ({ data }) => {
  try {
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
    for (const face of urbanA13FacesForLayout) {
      const pathPlan = pathPlansByFace.get(face.id);
      const preparedMeadowQuery = prepareUrbanA13MeadowCoverStaticQuery(face, {
        parcels: BUILDING_PARCELS,
        roadEdges: ROAD_EDGES,
      });
      const faceFeatures = furnishingFeaturesByFace.get(face.id) ?? [];
      const plantedSurfaces = faceFeatures
        .filter(feature => ['landscapeBed', 'gardenIsland', 'raisedBed'].includes(feature.kind))
        .map(feature => feature.footprint);
      const meadowStartedAt = performance.now();
      const initialLandscapeQuads = planUrbanA13MeadowCover(face, {
        parcels: BUILDING_PARCELS,
        pathQuads: pathPlan?.quads ?? [],
        plantedSurfaces,
        roadEdges: ROAD_EDGES,
        cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
        preparedStaticQuery: preparedMeadowQuery,
        maxCells: 100_000,
        safetyMode: 'center-sampled',
      });
      a13MeadowCoverPlanningMs += performance.now() - meadowStartedAt;
      const gardenStartedAt = performance.now();
      const existingFaceFeatures = faceFeatures;
      const residualPlan = planUrbanA13ResidualGardenPlan(face.id, initialLandscapeQuads, {
        existingFeatures: existingFaceFeatures,
        pathObstacles: pathPlan?.quads ?? [],
        pathNetworkSegments: pathPlan?.networkSegments ?? [],
        additionalObstacles: BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId),
        roadEdges: ROAD_EDGES,
        facePolygon: face.polygon,
        cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
        maxBeds: 2_000,
        maxOpenAreaM2: A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
        obstacleClearance: .2,
        height: .4,
        seed: face.id,
      });
      const gardenFinishedAt = performance.now();
      const residualBeds = residualPlan.beds;
      const connectorRoutes = residualPlan.connectorRoutes.map((route, index) => Object.freeze({
        id: `${face.id}:residual-path:${index}`,
        width: route.width,
        hub: face.regionId,
        kind: 'a13-residual-connector',
        points: route.points,
      }));
      const connectedPathPlan = Object.freeze({
        ...pathPlan,
        connectorRoutes: Object.freeze([...(pathPlan?.connectorRoutes ?? []), ...connectorRoutes]),
        networkSegments: Object.freeze([...(pathPlan?.networkSegments ?? []), ...residualPlan.connectorSegments]),
        quads: Object.freeze([...(pathPlan?.quads ?? []), ...residualPlan.connectorQuads]),
      });
      pathPlansByFace.set(face.id, connectedPathPlan);
      const residualFeatures = residualBeds.map(bed => residualGardenFeature(face, bed));
      urbanBlockFurnishingPlan.push(...residualFeatures);
      appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, residualFeatures);
      a13ResidualGardenBeds += residualFeatures.length;
      a13ResidualConnectorRoutes += connectorRoutes.length;
      a13ResidualConnectorQuads += residualPlan.connectorQuads.length;
      a13ResidualConnectorCells += residualPlan.connectorRoutes.reduce((sum, route) => sum + route.cells.length, 0);
      a13ResidualGardenPlanningMs += gardenFinishedAt - gardenStartedAt;
      const groundcoverStartedAt = performance.now();
      const groundcoverSites = planUrbanA13GroundcoverClusters(face.id, initialLandscapeQuads, {
        existingFeatures: [...faceFeatures, ...residualFeatures, ...connectedPathPlan.quads],
        maxSites: 400,
        targetAreaPerSite: 80,
        seed: face.id,
      });
      const groundcoverFeatures = groundcoverSites.map(site => groundcoverFeature(face, site));
      urbanBlockFurnishingPlan.push(...groundcoverFeatures);
      appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, groundcoverFeatures);
      a13GroundcoverClusters += groundcoverFeatures.length;
      a13GroundcoverPlanningMs += performance.now() - groundcoverStartedAt;
      const gapPlantingRasterStartedAt = performance.now();
      const gapPlantingRaster = buildGapPlantingRaster(face, connectedPathPlan.quads,
        furnishingFeaturesByFace.get(face.id) ?? []);
      a13GapPlantingRasterMs += performance.now() - gapPlantingRasterStartedAt;
      const amenityStartedAt = performance.now();
      const gapAmenities = planUrbanA13GapAmenities(face.id, gapPlantingRaster, {
        pathSegments: connectedPathPlan.networkSegments,
        existingFeatures: [...(furnishingFeaturesByFace.get(face.id) ?? [])],
        groundHeightAt: worldElevation,
      });
      urbanBlockFurnishingPlan.push(...gapAmenities);
      appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, gapAmenities);
      a13GapAmenities += gapAmenities.length;
      a13GapAmenityPlanningMs += performance.now() - amenityStartedAt;
      const gapPlantingStartedAt = performance.now();
      const gapPlanting = planA13GapPlanting(face.id, gapPlantingRaster, {
        existingHardFeaturePolygons: [...(furnishingFeaturesByFace.get(face.id) ?? []),
          ...connectedPathPlan.quads].filter(feature => feature.blocksMovement !== false),
        existingPlantingFeatures: (furnishingFeaturesByFace.get(face.id) ?? []).filter(feature =>
          ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind)),
        seed: face.id,
        district: face.regionId,
        groundHeightAt: worldElevation,
      });
      urbanBlockFurnishingPlan.push(...gapPlanting);
      appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, gapPlanting);
      a13GapPlantingFeatures += gapPlanting.length;
      a13GapPlantingPlanningMs += performance.now() - gapPlantingStartedAt;
      const connectorTargets = urbanA13GapConnectorTargetsForFace(face.id);
      let gapConnectors = { routes: [], networkSegments: [], quads: [] };
      const connectorStartedAt = performance.now();
      if (connectorTargets.length) {
        const connectorRasterStartedAt = performance.now();
        const connectorRaster = buildGapPlantingRaster(face, connectedPathPlan.quads,
          furnishingFeaturesByFace.get(face.id) ?? []);
        a13GapPlantingRasterMs += performance.now() - connectorRasterStartedAt;
        gapConnectors = planUrbanA13GapConnectors(connectorRaster, {
          pathSegments: connectedPathPlan.networkSegments,
          targetComponentBounds: connectorTargets,
          maxConnectors: connectorTargets.length,
          hardObstacles: [
            ...(furnishingFeaturesByFace.get(face.id) ?? [])
              .filter(feature => feature.blocksMovement !== false && Array.isArray(feature.footprint))
              .map(feature => feature.footprint),
          ],
        });
      }
      const gapConnectorRoutes = gapConnectors.routes.map((route, index) => Object.freeze({
        id: `${face.id}:gap-path:${index}`,
        width: route.width,
        hub: face.regionId,
        kind: 'a13-gap-connector',
        points: route.points,
        sourceComponentAreaM2: route.sourceComponentAreaM2,
        sourceComponentBounds: route.sourceComponentBounds,
        maxComponentAreaAfterM2: route.maxComponentAreaAfterM2,
        lengthM: route.lengthM,
      }));
      const completePathPlan = Object.freeze({
        ...connectedPathPlan,
        connectorRoutes: Object.freeze([...(connectedPathPlan.connectorRoutes ?? []), ...gapConnectorRoutes]),
        networkSegments: Object.freeze([...connectedPathPlan.networkSegments, ...gapConnectors.networkSegments]),
        quads: Object.freeze([...connectedPathPlan.quads, ...gapConnectors.quads]),
      });
      a13GapConnectorRoutes += gapConnectorRoutes.length;
      a13GapConnectorQuads += gapConnectors.quads.length;
      a13GapConnectorPlanningMs += performance.now() - connectorStartedAt;
      const finalPlantedSurfaces = [...plantedSurfaces, ...residualFeatures.map(feature => feature.footprint),
        ...gapPlanting.filter(feature => feature.kind === 'landscapeBed').map(feature => feature.footprint)];
      const finalMeadowStartedAt = performance.now();
      const landscapeQuads = planUrbanA13MeadowCover(face, {
        parcels: BUILDING_PARCELS,
        pathQuads: completePathPlan.quads,
        plantedSurfaces: finalPlantedSurfaces,
        roadEdges: ROAD_EDGES,
        cellSize: 2,
        preparedStaticQuery: preparedMeadowQuery,
      });
      a13MeadowCoverPlanningMs += performance.now() - finalMeadowStartedAt;
      pathPlansByFace.set(face.id, Object.freeze({ ...completePathPlan, landscapeQuads }));
    }
    const urbanBlockFaces = selectFurnishedEmptyBlockFaces(originalFaces, designedFaces, urbanBlockFurnishingPlan);
    const surfacePlanningStartedAt = performance.now();
    const urbanPublicSurfacePlans = urbanBlockFaces
      .filter(face => !authoredFaceSet.has(face.id)
        && (pavedUses.has(face.use)
          || (pathPlansByFace.get(face.id)?.routes?.length ?? 0) > 0
          || (pathPlansByFace.get(face.id)?.connectorRoutes?.length ?? 0) > 0))
      .map(face => ({
        faceId: face.id,
        use: face.use,
        tiles: pavedUses.has(face.use) ? planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS }) : [],
        pathRoutes: [
          ...(pathPlansByFace.get(face.id)?.routes ?? []),
          ...(pathPlansByFace.get(face.id)?.connectorRoutes ?? []),
        ],
        pathQuads: pathPlansByFace.get(face.id)?.quads ?? [],
        landscapeQuads: pathPlansByFace.get(face.id)?.landscapeQuads ?? [],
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
      surfacePlanningMs,
      portYardPlanningMs,
    };
    self.postMessage({ urbanBlockFaces, urbanBlockFurnishingPlan, authoredCourtyardFaceIds,
      urbanPublicSurfacePlans, portYardDetailPlan, planningMetrics });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
});
