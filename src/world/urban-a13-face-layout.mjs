import { rotatedFootprintCorners } from './map-geometry.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { ROAD_EDGES, worldElevation } from './manifest.mjs';
import {
  A13_RESIDUAL_GARDEN_CELL_SIZE,
  A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
  planUrbanA13ResidualGardenPlan,
} from './urban-a13-residual-gardens.mjs';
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
import { appendUrbanFeaturesForFace } from './urban-features-by-face.mjs';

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
    cellSize: 1,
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

/** Plan one A13 face after the shared, all-face path and bed reservation pass. */
export function planUrbanA13FaceLayout(face, pathPlan, initialFaceFeatures) {
  const preparedMeadowQuery = prepareUrbanA13MeadowCoverStaticQuery(face, {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
  });
  const faceFeatures = initialFaceFeatures;
  const furnishingFeaturesByFace = new Map([[face.id, [...initialFaceFeatures]]]);
  const addedFeatures = [];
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
  const a13MeadowCoverPlanningMs = performance.now() - meadowStartedAt;
  const gardenStartedAt = performance.now();
  const residualPlan = planUrbanA13ResidualGardenPlan(face.id, initialLandscapeQuads, {
    existingFeatures: faceFeatures,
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
  const residualFeatures = residualBeds.map(bed => residualGardenFeature(face, bed));
  addedFeatures.push(...residualFeatures);
  appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, residualFeatures);
  const groundcoverStartedAt = performance.now();
  // The initial meadow mask samples cell centres. A rotated flower cluster
  // can still extend across a through road near a cell edge.
  const xs=face.polygon.map(p=>p[0]), zs=face.polygon.map(p=>p[1]);
  const minX=Math.min(...xs)-2, maxX=Math.max(...xs)+2;
  const minZ=Math.min(...zs)-2, maxZ=Math.max(...zs)+2;
  const nearbyRoads=URBAN_A13_ROAD_SURFACES.filter(poly=>
    !poly.every(p=>p[0]<minX) && !poly.every(p=>p[0]>maxX)
    && !poly.every(p=>p[1]<minZ) && !poly.every(p=>p[1]>maxZ));
  const groundcoverSites = planUrbanA13GroundcoverClusters(face.id, initialLandscapeQuads, {
    existingFeatures: [...faceFeatures, ...residualFeatures, ...connectedPathPlan.quads, ...nearbyRoads],
    maxSites: 400,
    targetAreaPerSite: 80,
    seed: face.id,
  });
  const groundcoverFeatures = groundcoverSites.map(site => groundcoverFeature(face, site));
  addedFeatures.push(...groundcoverFeatures);
  appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, groundcoverFeatures);
  const a13GroundcoverPlanningMs = performance.now() - groundcoverStartedAt;
  const gapPlantingRasterStartedAt = performance.now();
  const gapPlantingRaster = buildGapPlantingRaster(face, connectedPathPlan.quads,
    furnishingFeaturesByFace.get(face.id) ?? []);
  let a13GapPlantingRasterMs = performance.now() - gapPlantingRasterStartedAt;
  const amenityStartedAt = performance.now();
  const gapAmenities = planUrbanA13GapAmenities(face.id, gapPlantingRaster, {
    pathSegments: connectedPathPlan.networkSegments,
    existingFeatures: [...(furnishingFeaturesByFace.get(face.id) ?? [])],
    groundHeightAt: worldElevation,
  });
  addedFeatures.push(...gapAmenities);
  appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, gapAmenities);
  const a13GapAmenityPlanningMs = performance.now() - amenityStartedAt;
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
  addedFeatures.push(...gapPlanting);
  appendUrbanFeaturesForFace(furnishingFeaturesByFace, face.id, gapPlanting);
  const a13GapPlantingPlanningMs = performance.now() - gapPlantingStartedAt;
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
  const a13GapConnectorPlanningMs = performance.now() - connectorStartedAt;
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
  const finalMeadowPlanningMs = performance.now() - finalMeadowStartedAt;
  const finalPathPlan = Object.freeze({ ...completePathPlan, landscapeQuads });
  return {
    pathPlan: finalPathPlan,
    addedFeatures,
    metrics: {
      meadowCoverPlanningMs: a13MeadowCoverPlanningMs + finalMeadowPlanningMs,
      residualGardenPlanningMs: gardenFinishedAt - gardenStartedAt,
      residualGardenBeds: residualFeatures.length,
      residualConnectorRoutes: connectorRoutes.length,
      residualConnectorQuads: residualPlan.connectorQuads.length,
      residualConnectorCells: residualPlan.connectorRoutes.reduce((sum, route) => sum + route.cells.length, 0),
      gapAmenities: gapAmenities.length,
      gapAmenityPlanningMs: a13GapAmenityPlanningMs,
      gapPlantingFeatures: gapPlanting.length,
      gapPlantingPlanningMs: a13GapPlantingPlanningMs,
      gapPlantingRasterMs: a13GapPlantingRasterMs,
      gapConnectorRoutes: gapConnectorRoutes.length,
      gapConnectorQuads: gapConnectors.quads.length,
      gapConnectorPlanningMs: a13GapConnectorPlanningMs,
      groundcoverClusters: groundcoverFeatures.length,
      groundcoverPlanningMs: a13GroundcoverPlanningMs,
    },
    faceFeatures: furnishingFeaturesByFace.get(face.id),
  };
}
