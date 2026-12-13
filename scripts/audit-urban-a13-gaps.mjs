import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { extractUrbanBlockFaceVariants } from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths, URBAN_A13_REVIEW_FACE_IDS } from '../src/world/urban-a13-layout.mjs';
import {
  planUrbanA13MeadowCover,
  prepareUrbanA13MeadowCoverStaticQuery,
} from '../src/world/urban-a13-meadow-cover.mjs';
import { planUrbanA13GroundcoverClusters } from '../src/world/urban-a13-groundcover-clusters.mjs';
import { planUrbanA13GapAmenities } from '../src/world/urban-a13-gap-amenities.mjs';
import { planUrbanA13GapConnectors } from '../src/world/urban-a13-gap-connectors.mjs';
import { urbanA13GapConnectorTargetsForFace } from '../src/world/urban-a13-gap-connector-targets.mjs';
import { planA13GapPlanting } from '../src/world/urban-a13-gap-planting.mjs';
import { planNeonMileMarqueePromenade } from '../src/world/neon-mile-marquee-promenade.mjs';
import {
  A13_RESIDUAL_GARDEN_CELL_SIZE,
  A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
  planUrbanA13ResidualGardenPlan,
} from '../src/world/urban-a13-residual-gardens.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  MARQUEE_SQUARE_FACE_ID,
  planUrbanPublicAccessPaths,
  planUrbanPublicSurfaceTiles,
} from '../src/world/urban-public-surface.mjs';
import { rotatedFootprintCorners } from '../src/world/map-geometry.mjs';
import { buildUrbanA13AuditMask, measureUrbanA13OpenComponents } from '../src/world/urban-a13-audit-mask.mjs';
import { assessUrbanA13GapProgramEvidence } from './a13-gap-program-evidence.mjs';

const CELL_SIZE_M = Number(process.argv[2] ?? 1);
if (!Number.isFinite(CELL_SIZE_M) || CELL_SIZE_M <= 0 || CELL_SIZE_M > 5) {
  throw new RangeError('Raster cell size must be greater than 0 and at most 5 meters');
}

function pointInPolygon([x, z], polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function rectangle(center, width, depth, rotation = 0) {
  return rotatedFootprintCorners(center[0], center[1], width, depth, rotation)
    .map(({ x, z }) => [x, z]);
}

function roadCorridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= Number.EPSILON) return rectangle(a, width, width);
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function polygonBounds(polygon) {
  const xs = polygon.map(point => point[0]), zs = polygon.map(point => point[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

function boundsOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

function parcelFootprint(parcel) {
  const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
  return rotatedFootprintCorners(center[0], center[1], parcel.width ?? parcel.w,
    parcel.depth ?? parcel.d, parcel.rotation ?? 0).map(({ x, z }) => [x, z]);
}

function polygonArea(polygon) {
  let doubledArea = 0;
  for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index], b = polygon[(index + 1) % polygon.length];
    doubledArea += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(doubledArea) / 2;
}

function featurePosition(feature) {
  if (feature.position && Number.isFinite(feature.position.x) && Number.isFinite(feature.position.z))
    return [feature.position.x, feature.position.z];
  return feature.footprint?.length
    ? [feature.footprint.reduce((sum, point) => sum + point[0], 0) / feature.footprint.length,
      feature.footprint.reduce((sum, point) => sum + point[1], 0) / feature.footprint.length]
    : null;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const along = lengthSquared > 0
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * along, point[1] - a[1] - dz * along);
}

function quantile(sortedValues, fraction) {
  if (!sortedValues.length) return null;
  return sortedValues[Math.min(sortedValues.length - 1, Math.floor((sortedValues.length - 1) * fraction))];
}

function summarizeFeatureGroup(group, pathSegments) {
  const points = group.map(featurePosition).filter(Boolean);
  const nearestPathDistances = points.map(point => pathSegments.length
    ? Math.min(...pathSegments.map(segment => pointSegmentDistance(point, segment.a, segment.b)))
    : null).filter(Number.isFinite).sort((a, b) => a - b);
  const gridCells20m = new Set(points.map(([x, z]) => `${Math.floor(x / 20)}:${Math.floor(z / 20)}`));
  return {
    count: group.length,
    occupied20mCells: gridCells20m.size,
    spreadBounds: points.length ? {
      minX: +Math.min(...points.map(point => point[0])).toFixed(1),
      maxX: +Math.max(...points.map(point => point[0])).toFixed(1),
      minZ: +Math.min(...points.map(point => point[1])).toFixed(1),
      maxZ: +Math.max(...points.map(point => point[1])).toFixed(1),
    } : null,
    nearestPathCenterlineM: nearestPathDistances.length ? {
      min: +nearestPathDistances[0].toFixed(1),
      median: +quantile(nearestPathDistances, .5).toFixed(1),
      max: +nearestPathDistances.at(-1).toFixed(1),
    } : null,
  };
}

function furnishingObstacle(feature) {
  return rotatedFootprintCorners(feature.position.x, feature.position.z,
    feature.width + .85, feature.depth + .85, feature.rotation).map(({ x, z }) => [x, z]);
}

function gridMask(face, blockingLayers, includeAscii = false, programEvidence = null) {
  const raster = buildUrbanA13AuditMask(face, { cellSizeM: CELL_SIZE_M, blockingLayers });
  const { bounds, columns, rows, open, labels } = raster;
  const summary = measureUrbanA13OpenComponents(raster, { minimumAreaM2: 100, maxComponents: 12 });
  const unprogrammedCells = open.reduce((sum, value) => sum + value, 0);
  const largestGap = summary.largest;
  let ascii = null;
  if (includeAscii) {
    const sampleWidth = Math.ceil(columns / 5), sampleHeight = Math.ceil(rows / 5), lines = [];
    for (let row = 0; row < sampleHeight; row += 1) {
      let line = '';
      for (let column = 0; column < sampleWidth; column += 1) {
        const observed = new Set();
        for (let dy = 0; dy < 5 && row * 5 + dy < rows; dy += 1) {
          for (let dx = 0; dx < 5 && column * 5 + dx < columns; dx += 1) {
            observed.add(labels[(row * 5 + dy) * columns + column * 5 + dx]);
          }
        }
        line += blockingLayers.length === 1
          ? observed.has(2) ? 'P' : observed.has(1) ? '.' : '#'
          : observed.has(1) ? '.' : observed.has(2) ? 'P' : observed.has(3) ? 'B' : '#';
      }
      lines.push(line);
    }
    ascii = lines.join('\n');
  }
  const result = {
    rasterFaceAreaM2: +(raster.faceCellCount * CELL_SIZE_M ** 2).toFixed(1),
    // Area and raw component metrics precede the component-local intent assessment.
    unprogrammedTurfAreaM2: +(unprogrammedCells * CELL_SIZE_M ** 2).toFixed(1),
    largestRawOpenGapM2: +(largestGap?.areaM2 ?? 0).toFixed(1),
    // Geometric-only callers retain this raw value; the final A13 call below replaces it.
    largestUnprogrammedGapM2: +(largestGap?.areaM2 ?? 0).toFixed(1),
    largestGapBounds: largestGap?.bounds ?? null,
    largeGapCount: summary.qualifyingComponentCount,
    largeGapComponents: summary.components,
    connectedGapCount: summary.componentCount,
    ...(includeAscii ? { ascii } : {}),
  };
  if (programEvidence) {
    const assessment = assessUrbanA13GapProgramEvidence(raster, programEvidence);
    result.componentProgramEvidence = assessment.componentsOverThreshold;
    result.programmedComponentCountOver100m2 = assessment.programmedComponentCount;
    result.unprogrammedComponentCountOver100m2 = assessment.unprogrammedComponentCount;
    result.largestUnprogrammedGapM2 = +assessment.largestUnprogrammedGapM2.toFixed(1);
    result.largestUnprogrammedGapBounds = assessment.largestUnprogrammedComponent?.bounds ?? null;
    result.visualReviewRequiredForLargeSpaces = assessment.visualReviewRequired;
  }
  return result;
}

const { designedFaces: faces } = extractUrbanBlockFaceVariants(ROAD_EDGES, { parcels: BUILDING_PARCELS });
const targetIds = new Set(URBAN_A13_REVIEW_FACE_IDS);
const targetFaces = faces.filter(face => targetIds.has(face.id));
const preparedMeadowQueriesByFace = new Map(targetFaces.map(face => [face.id,
  prepareUrbanA13MeadowCoverStaticQuery(face, { parcels: BUILDING_PARCELS, roadEdges: ROAD_EDGES })]));
const a13 = planUrbanA13AccessPaths(targetFaces, {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
});
const pathPlansByFace = a13.pathPlansByFace;
const pavedUses = new Set(['forecourt', 'ground-hardscape', 'civic', 'service']);
const publicFaceCandidates = faces.filter(face => pavedUses.has(face.use) || face.use === 'park'
  || (face.use === 'building' && face.parcelCount > 0));
for (const face of publicFaceCandidates) {
  if (!pathPlansByFace.has(face.id))
    pathPlansByFace.set(face.id, planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS }));
}
let features = [
  ...[...a13.preservedFeaturesByFace.values()].flat(),
  ...planUrbanBlockFurnishings(faces, {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  includeOccupiedResiduals: true,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
  pathPlansByFace,
  reservedFeaturesByFace: a13.reservedFeaturesByFace,
  }),
];
const marqueeFace = faces.find(face => face.id === MARQUEE_SQUARE_FACE_ID);
if (marqueeFace) {
  const baseMarqueePathPlan = pathPlansByFace.get(marqueeFace.id);
  const marqueePromenade = planNeonMileMarqueePromenade(marqueeFace, {
    parcels: BUILDING_PARCELS,
    features,
  });
  if (baseMarqueePathPlan && marqueePromenade.pathQuads.length) {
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
}
const initialMeadowCoverByFace = new Map();
const finalMeadowCoverByFace = new Map();
let initialMeadowCoverPlanningMs = 0;
let finalMeadowCoverPlanningMs = 0;
let meadowCoverPlanningMs = 0;
let residualGardenPlanningMs = 0;
let residualGardenBedsCount = 0;
let residualConnectorRouteCount = 0;
let residualConnectorQuadCount = 0;
let residualConnectorCellCount = 0;
let gapAmenityPlanningMs = 0;
let gapAmenityCount = 0;
let gapPlantingPlanningMs = 0;
let gapPlantingFeatureCount = 0;
let gapConnectorPlanningMs = 0;
let gapConnectorRouteCount = 0;
let gapConnectorQuadCount = 0;
const gapConnectorDiagnosticsByFace = Object.create(null);
let groundcoverPlanningMs = 0;
let groundcoverClusterCount = 0;
const roadSurfaces = ROAD_EDGES.flatMap(edge => {
  const points = edge.points ?? [];
  const sidewalkWidth = edge.sidewalk ? 2 * (edge.sidewalkWidthM ?? 2.5) : 0;
  const width = (edge.pavedWidthM ?? 7.6) + sidewalkWidth;
  return points.slice(1).map((point, index) => roadCorridor(points[index], point, width));
});
for (const face of targetFaces) {
  const pathPlan = pathPlansByFace.get(face.id);
  const existingFaceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const plantedSurfaces = existingFaceFeatures
    .filter(feature => ['landscapeBed', 'gardenIsland', 'raisedBed'].includes(feature.kind))
    .map(feature => feature.footprint);
  const initialMeadowStartedAt = performance.now();
  const initialLandscapeQuads = planUrbanA13MeadowCover(face, {
    parcels: BUILDING_PARCELS,
    pathQuads: pathPlan?.quads ?? [],
    plantedSurfaces,
    roadEdges: ROAD_EDGES,
    cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
    preparedStaticQuery: preparedMeadowQueriesByFace.get(face.id),
    maxCells: 100_000,
    safetyMode: 'center-sampled',
  });
  initialMeadowCoverPlanningMs += performance.now() - initialMeadowStartedAt;
  initialMeadowCoverByFace.set(face.id, initialLandscapeQuads);
  const gardenStartedAt = performance.now();
  const residualPlan = planUrbanA13ResidualGardenPlan(face.id, initialLandscapeQuads, {
    existingFeatures: existingFaceFeatures,
    pathObstacles: pathPlan?.quads ?? [],
    pathNetworkSegments: pathPlan?.networkSegments ?? [],
    additionalObstacles: BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId).map(parcelFootprint),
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
  a13.pathPlansByFace.set(face.id, connectedPathPlan);
  const residualFeatures = residualBeds.map(bed => ({
    ...bed,
    id: `${face.id}:furnishing:${bed.id.slice(face.id.length + 1)}:landscapeBed`,
    material: `${face.regionId}-landscapeBed`,
    blocksMovement: true,
    district: face.regionId,
    position: { x: bed.x, y: worldElevation(bed.x, bed.z), z: bed.z },
  }));
  features = [...features, ...residualFeatures];
  residualGardenBedsCount += residualFeatures.length;
  residualConnectorRouteCount += connectorRoutes.length;
  residualConnectorQuadCount += residualPlan.connectorQuads.length;
  residualConnectorCellCount += residualPlan.connectorRoutes.reduce((sum, route) => sum + route.cells.length, 0);
  residualGardenPlanningMs += gardenFinishedAt - gardenStartedAt;
}

const groundcoverPlanningStartedAt = performance.now();
const groundcoverClustersByFace = new Map(targetFaces.map(face => {
  const pathPlan = a13.pathPlansByFace.get(face.id);
  const existingFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const sites = planUrbanA13GroundcoverClusters(face.id, initialMeadowCoverByFace.get(face.id) ?? [], {
    existingFeatures: [...existingFeatures, ...(pathPlan?.quads ?? [])],
    maxSites: 400,
    targetAreaPerSite: 80,
    seed: face.id,
  });
  return [face.id, sites];
}));
const groundcoverClusterFeatures = [...groundcoverClustersByFace].flatMap(([faceId, sites]) => sites.map(site => ({
  id: site.id,
  seed: site.seed,
  kind: 'flowerCluster',
  footprint: site.renderedFootprint,
  position: { x: site.x, y: 0, z: site.z },
})));
features = [...features, ...groundcoverClusterFeatures];
groundcoverPlanningMs = performance.now() - groundcoverPlanningStartedAt;
groundcoverClusterCount = groundcoverClusterFeatures.length;

const gapPlantingStartedAt = performance.now();
for (const face of targetFaces) {
  const pathPlan = a13.pathPlansByFace.get(face.id);
  const faceBounds = polygonBounds(face.polygon);
  const parcelSurfaces = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId).map(parcelFootprint)
    .filter(polygon => boundsOverlap(faceBounds, polygonBounds(polygon)));
  const currentFaceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const plantedFootprints = currentFaceFeatures
    .filter(feature => ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind))
    .map(feature => feature.footprint);
  const gapPlantingRaster = buildUrbanA13AuditMask(face, {
    cellSizeM: 1,
    blockingLayers: [parcelSurfaces, pathPlan?.quads ?? [], plantedFootprints, roadSurfaces],
  });
  const amenityStartedAt = performance.now();
  const gapAmenities = planUrbanA13GapAmenities(face.id, gapPlantingRaster, {
    pathSegments: pathPlan?.networkSegments ?? [],
    existingFeatures: currentFaceFeatures,
    groundHeightAt: worldElevation,
  });
  gapAmenityCount += gapAmenities.length;
  gapAmenityPlanningMs += performance.now() - amenityStartedAt;
  features = [...features, ...gapAmenities];
  const gapPlanting = planA13GapPlanting(face.id, gapPlantingRaster, {
    existingHardFeaturePolygons: [...currentFaceFeatures, ...gapAmenities, ...(pathPlan?.quads ?? [])]
      .filter(feature => feature.blocksMovement !== false),
    existingPlantingFeatures: currentFaceFeatures.filter(feature =>
      ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind)),
    seed: face.id,
    district: face.regionId,
    groundHeightAt: worldElevation,
  });
  gapPlantingFeatureCount += gapPlanting.length;
  features = [...features, ...gapPlanting];
  const connectorFaceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const connectorStartedAt = performance.now();
  const connectorTargets = urbanA13GapConnectorTargetsForFace(face.id);
  let gapConnectors = { routes: [], networkSegments: [], quads: [] };
  if (connectorTargets.length) {
    const connectorPlantingFootprints = connectorFaceFeatures
      .filter(feature => ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind))
      .map(feature => feature.footprint);
    const connectorRaster = buildUrbanA13AuditMask(face, {
      cellSizeM: 1,
      blockingLayers: [parcelSurfaces, pathPlan?.quads ?? [], connectorPlantingFootprints, roadSurfaces],
    });
    gapConnectors = planUrbanA13GapConnectors(connectorRaster, {
      pathSegments: pathPlan?.networkSegments ?? [],
      targetComponentBounds: connectorTargets,
      maxConnectors: connectorTargets.length,
      hardObstacles: [
        ...connectorFaceFeatures
          .filter(feature => feature.blocksMovement !== false && Array.isArray(feature.footprint))
          .map(feature => feature.footprint),
      ],
    });
  }
  gapConnectorDiagnosticsByFace[face.id] = gapConnectors.diagnostics ?? null;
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
  a13.pathPlansByFace.set(face.id, Object.freeze({
    ...pathPlan,
    connectorRoutes: Object.freeze([...(pathPlan?.connectorRoutes ?? []), ...gapConnectorRoutes]),
    networkSegments: Object.freeze([...(pathPlan?.networkSegments ?? []), ...gapConnectors.networkSegments]),
    quads: Object.freeze([...(pathPlan?.quads ?? []), ...gapConnectors.quads]),
  }));
  gapConnectorRouteCount += gapConnectorRoutes.length;
  gapConnectorQuadCount += gapConnectors.quads.length;
  gapConnectorPlanningMs += performance.now() - connectorStartedAt;
}
gapPlantingPlanningMs = performance.now() - gapPlantingStartedAt;

const finalMeadowStartedAt = performance.now();
for (const face of targetFaces) {
  const pathPlan = a13.pathPlansByFace.get(face.id);
  const currentFaceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const finalPlantedSurfaces = currentFaceFeatures
    .filter(feature => ['landscapeBed', 'gardenIsland', 'raisedBed', 'flowerCluster'].includes(feature.kind))
    .map(feature => feature.footprint);
  finalMeadowCoverByFace.set(face.id, planUrbanA13MeadowCover(face, {
    parcels: BUILDING_PARCELS,
    pathQuads: pathPlan?.quads ?? [],
    plantedSurfaces: finalPlantedSurfaces,
    roadEdges: ROAD_EDGES,
    cellSize: 2,
    preparedStaticQuery: preparedMeadowQueriesByFace.get(face.id),
  }));
}
finalMeadowCoverPlanningMs = performance.now() - finalMeadowStartedAt;
meadowCoverPlanningMs = initialMeadowCoverPlanningMs + finalMeadowCoverPlanningMs;

const results = targetFaces.map(face => {
  const faceBounds = polygonBounds(face.polygon);
  const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId).map(parcelFootprint)
    .filter(polygon => boundsOverlap(faceBounds, polygonBounds(polygon)));
  const faceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const meadowQuads = finalMeadowCoverByFace.get(face.id) ?? [];
  const plantedBedFeatures = faceFeatures.filter(feature =>
    ['landscapeBed', 'raisedBed', 'gardenIsland'].includes(feature.kind));
  const groundcoverFeatures = faceFeatures.filter(feature => feature.kind === 'flowerCluster');
  const groundcoverSurfaces = groundcoverFeatures
    .map(feature => feature.footprint);
  const residualGardenBedCount = faceFeatures.filter(feature => feature.id.includes(':residual-garden:')
    && feature.kind === 'landscapeBed').length;
  const plantedSurfaces = [...plantedBedFeatures.map(feature => feature.footprint), ...groundcoverSurfaces];
  // The meadow base is still grass. It cannot make a residual read as a
  // designed garden/plaza, so the A13 gap gate only counts paths, actual beds,
  // road edges, and buildings. Report meadow coverage separately as context.
  const allPlantedSurfaces = plantedSurfaces;
  const pathPlan = a13.pathPlansByFace.get(face.id);
  const pathSurfaces = pathPlan?.quads ?? [];
  const pathSegments = [
    ...(pathPlan?.networkSegments ?? []),
    ...(pathPlan?.routes ?? []).flatMap(route => route.points.slice(1).map((point, index) => ({
      a: route.points[index], b: point, width: route.width,
    }))),
  ];
  const anchoredNetworkComponents = componentDiagnostic => componentDiagnostic
    .filter(component => component.anchors.length > 0)
    .sort((a, b) => b.nodeCount - a.nodeCount);
  const reservedFeatures = a13.reservedFeaturesByFace.get(face.id) ?? [];
  const networkDiagnosticPlan = planUrbanPublicAccessPaths(face, {
    parcels: BUILDING_PARCELS,
    interiorSpacing: face.id === 'urban-block-0d0eec0c' ? 5 : face.id === 'urban-block-b2d25adf' ? 30
      : face.regionId === 'neon-mile'
      ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
    interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
    obstacles: reservedFeatures.map(furnishingObstacle),
    includeNetworkDiagnostics: true,
  });
  const componentDiagnostic = networkDiagnosticPlan.networkComponents ?? [];
  const surfaceTiles = planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS });
  const surfaceTileAreaM2 = surfaceTiles.reduce((sum, tile) => sum + polygonArea(tile), 0);
  const plantingFeatures = faceFeatures.filter(feature =>
    ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster', 'tree'].includes(feature.kind));
  const plantingFootprintFeatures = [...plantedBedFeatures, ...groundcoverFeatures];
  const plantingFootprintAreaM2 = plantingFootprintFeatures
    .reduce((sum, feature) => sum + polygonArea(feature.footprint), 0);
  const amenityKinds = ['bench', 'lamp', 'sculpture', 'fountain'];
  const publicAmenitiesByKind = Object.fromEntries(amenityKinds.map(kind => [kind,
    summarizeFeatureGroup(faceFeatures.filter(feature => feature.kind === kind), pathSegments)]));
  const routeRoadIds = [...new Set((pathPlan?.routes ?? []).map(route => route.roadId).filter(Boolean))].sort();
  const networkAnchorRoadIds = [...new Set(componentDiagnostic.flatMap(component =>
    component.anchors.map(anchor => anchor.roadId)))].sort();
  const pathOnly = gridMask(face, [pathSurfaces], process.argv[3] === 'ascii');
  return {
    id: face.id,
    region: face.regionId,
    program: face.program,
    residualAreaM2: Math.round(face.area - (face.parcelFootprintAreaM2 ?? 0)),
    plantedBeds: plantedBedFeatures.length,
    residualGardenBedCount,
    groundcoverClusters: groundcoverSurfaces.length,
    planting: {
      featureCounts: Object.fromEntries(['tree', 'landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster']
        .map(kind => [kind, faceFeatures.filter(feature => feature.kind === kind).length])),
      groundSurfaceFootprintAreaM2: +plantingFootprintAreaM2.toFixed(1),
      note: 'Gross footprint sum; tree canopy and overlapping features are not counted as gap blockers.',
      treeSpread: summarizeFeatureGroup(faceFeatures.filter(feature => feature.kind === 'tree'), pathSegments),
    },
    publicAmenitiesByKind,
    pathSupport: {
      accessPointCount: face.plan?.accessPoints?.length ?? 0,
      routeCount: (pathPlan?.routes?.length ?? 0) + (pathPlan?.connectorRoutes?.length ?? 0),
      connectorRouteCount: pathPlan?.connectorRoutes?.length ?? 0,
      gapConnectorRoutes: (pathPlan?.connectorRoutes ?? []).filter(route => route.kind === 'a13-gap-connector')
        .map(({ sourceComponentAreaM2, sourceComponentBounds, maxComponentAreaAfterM2, lengthM }) => ({
          sourceComponentAreaM2, sourceComponentBounds, maxComponentAreaAfterM2, lengthM,
        })),
      routeRoadIds,
      networkSegmentCount: pathSegments.length,
      networkAnchorRoadIds,
    },
    plannerGraphDiagnostic: {
      interiorPathSpacingM: face.id === 'urban-block-0d0eec0c' ? 5 : face.regionId === 'neon-mile'
        ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
      networkComponentCount: componentDiagnostic.length,
      anchoredNetworkComponentCount: componentDiagnostic.filter(component => component.anchors.length > 0).length,
      largestAnchoredComponents: anchoredNetworkComponents(componentDiagnostic).slice(0, 6).map(component => ({
        nodes: component.nodeCount,
        bounds: component.bounds,
        anchorRoadIds: [...new Set(component.anchors.map(anchor => anchor.roadId))].sort(),
      })),
      networkComponentsOver1000m2: componentDiagnostic.filter(component => {
        const { minX, maxX, minZ, maxZ } = component.bounds;
        return (maxX - minX) * (maxZ - minZ) > 1_000;
      }).length,
      componentListTruncated: anchoredNetworkComponents(componentDiagnostic).length > 6,
      interpretation: 'Planner graph connectivity diagnostic only; not an A13 acceptance result.',
    },
    publicSurfaceContext: {
      explicitUse: face.use,
      paverTileCount: surfaceTiles.length,
      paverAreaM2: +surfaceTileAreaM2.toFixed(1),
      affectsUnprogrammedGapMask: false,
      interpretation: 'Classified design context only; pavers alone never reduce or pass the gap gate.',
    },
    meadowCoverQuadCount: meadowQuads.length,
    meadowCoverAreaM2: +meadowQuads.reduce((sum, quad) => sum + quad.areaM2, 0).toFixed(1),
    pathQuads: pathSurfaces.length,
    faceBounds,
    pathBounds: pathSurfaces.length ? polygonBounds(pathSurfaces.flat()) : null,
    pathOnlyLargestGapM2: pathOnly.largestUnprogrammedGapM2,
    pathOnlyAscii: pathOnly.ascii,
    ...gridMask(face, [parcels, pathSurfaces, allPlantedSurfaces, roadSurfaces], process.argv[3] === 'ascii', {
      // `pathSegments` comes from the sidewalk-anchored public network and
      // accepted residual connectors above; only those rendered segments can
      // provide local circulation evidence for an individual open component.
      pathSegments,
      plantingFeatures: plantingFeatures.filter(feature => Array.isArray(feature.footprint)),
      amenityFeatures: faceFeatures.filter(feature => amenityKinds.includes(feature.kind)
        && feature.position && Number.isFinite(feature.position.x) && Number.isFinite(feature.position.z))
        .map(feature => ({ kind: feature.kind, position: [feature.position.x, feature.position.z] })),
    }),
  };
});

if (process.argv[3] === 'ascii') {
  for (const result of results.filter(item => item.id === (process.argv[4] ?? 'urban-block-b3987242')))
    console.log(`\n${result.region} ${result.id} path-only (${result.pathOnlyLargestGapM2} m² largest):\n${result.pathOnlyAscii}`
      + `\n\n${result.region} ${result.id} after beds and buildings (${result.largestUnprogrammedGapM2} m² largest):\n${result.ascii}`);
  process.exit(0);
}

const meets100m2GapLimit = results.every(result => result.largestUnprogrammedGapM2 <= 100);
console.log(JSON.stringify({
  cellSizeM: CELL_SIZE_M,
  rasterResolution: {
    cellSizeM: CELL_SIZE_M,
    cellAreaM2: +(CELL_SIZE_M ** 2).toFixed(2),
    classification: CELL_SIZE_M === 1 ? 'acceptance-resolution (default 1 m)' : 'diagnostic-only (non-default resolution)',
    sampling: 'cell-center point-in-polygon; quantized area and edge-position uncertainty are on the order of one cell',
    twoMeterRunIsDiagnosticOnly: CELL_SIZE_M === 2,
  },
  visualAcceptance: 'not assessed; requires the six Downtown and Neon Mile 1920x1080 High-quality eye-level views',
  gapCriterion: 'Raw components over 100 m² are retained and reported. A component receives local program evidence only when nearby connected rendered paths and two planting layers (two features per layer) cover at least 25% of its sampled area, with a nearby public amenity. This geometry-based evidence is a diagnostic; the required eye-level review still decides whether large spaces read as designed.',
  gapProgramEvidenceLimits: {
    maximumConnectedPathDistanceM: 8,
    minimumConnectedPathCoverageRatio: .25,
    maximumPlantingDistanceM: 10,
    minimumFeaturesPerEachOfTwoPlantingLayers: 2,
    minimumLayeredPlantingCoverageRatio: .25,
    maximumComponentCoverageSamples: 512,
    maximumAmenityDistanceM: 15,
    paversAreNotBlanketCredited: true,
  },
  connectivity: '4-neighbor; edge-connected open area',
  faceCount: results.length,
  plannerMs: +a13.pathPlanningMs.toFixed(1),
  bedReservationMs: +a13.bedReservationMs.toFixed(1),
  meadowCoverPlanningMs: +meadowCoverPlanningMs.toFixed(1),
  initialMeadowCoverPlanningMs: +initialMeadowCoverPlanningMs.toFixed(1),
  finalMeadowCoverPlanningMs: +finalMeadowCoverPlanningMs.toFixed(1),
  plannedA13GroundcoverClusters: groundcoverClusterCount,
  a13GroundcoverPlanningMs: +groundcoverPlanningMs.toFixed(1),
  plannedA13ResidualGardenBeds: residualGardenBedsCount,
  a13ResidualGardenPlanningMs: +residualGardenPlanningMs.toFixed(1),
  plannedA13ResidualConnectorRoutes: residualConnectorRouteCount,
  plannedA13ResidualConnectorQuads: residualConnectorQuadCount,
  plannedA13ResidualConnectorCells: residualConnectorCellCount,
  plannedA13GapAmenities: gapAmenityCount,
  a13GapAmenityPlanningMs: +gapAmenityPlanningMs.toFixed(1),
  plannedA13GapPlantingFeatures: gapPlantingFeatureCount,
  a13GapPlantingPlanningMs: +gapPlantingPlanningMs.toFixed(1),
  plannedA13GapConnectorRoutes: gapConnectorRouteCount,
  plannedA13GapConnectorQuads: gapConnectorQuadCount,
  a13GapConnectorPlanningMs: +gapConnectorPlanningMs.toFixed(1),
  a13GapConnectorDiagnosticsByFace: gapConnectorDiagnosticsByFace,
  plannedMeadowCoverQuads: [...finalMeadowCoverByFace.values()].reduce((sum, quads) => sum + quads.length, 0),
  results,
  meets100m2GapLimit,
  visualGatePassed: false,
}, null, 2));
if (!meets100m2GapLimit) process.exitCode = 1;
