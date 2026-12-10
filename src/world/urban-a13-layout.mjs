import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import { prioritizeA13LandscapeSites } from './urban-a13-gap-sites.mjs';
import { rotatedFootprintCorners } from './map-geometry.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
} from './urban-public-surface.mjs';

const A13_FACE_IDS = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);

function furnishingObstacle(feature) {
  const width = feature.width + .85, depth = feature.depth + .85;
  return rotatedFootprintCorners(feature.position.x, feature.position.z, width, depth, feature.rotation)
    .map(({ x, z }) => [x, z]);
}

/** Plan A13 paths around a lightweight bed reservation pass, matching runtime and benchmark behavior. */
export function planUrbanA13AccessPaths(faces, {
  parcels,
  roadEdges,
  groundHeightAt,
  maxFeaturesPerFace = 128,
  residualAreaPerFeature = 360,
} = {}) {
  if (!Array.isArray(faces) || !Array.isArray(parcels) || !Array.isArray(roadEdges)
      || typeof groundHeightAt !== 'function' || !Number.isInteger(maxFeaturesPerFace)
      || maxFeaturesPerFace < 0 || maxFeaturesPerFace > 128
      || !Number.isFinite(residualAreaPerFeature) || residualAreaPerFeature < 1) {
    throw new TypeError('A13 path planning needs bounded face, road, parcel, and height inputs');
  }
  const startedAt = performance.now();
  const targetFaces = faces.filter(face => A13_FACE_IDS.has(face.id));
  const pathPlansByFace = new Map(targetFaces.map(face => [face.id,
    planUrbanPublicAccessPaths(face, { parcels })]));
  for (const face of targetFaces) {
    const accessPlan = pathPlansByFace.get(face.id);
    const landscapeSites = prioritizeA13LandscapeSites(face, accessPlan.quads, [], {
      parcels,
      maxSites: 220,
      sampleSpacing: 8,
      minSiteSpacing: 8.5,
      seed: face.id,
    });
    pathPlansByFace.set(face.id, Object.freeze({ ...accessPlan, landscapeSites }));
  }
  const bedReservationStartedAt = performance.now();
  const reservedFeatures = planUrbanBlockFurnishings(targetFaces, {
    parcels,
    roadEdges,
    groundHeightAt,
    includeOccupiedResiduals: true,
    maxFeaturesPerFace,
    residualAreaPerFeature,
    pathPlansByFace,
    // Reserve landmark tree islands before dense bed infill so the bed pass
    // cannot consume their collision-clear sites.
    // Reserve beds and tree islands before rerouting; seat and light sites are
    // selected against the final connected path network in the furnishing pass.
    featureKinds: ['gardenIsland', 'landscapeBed'],
  });
  const bedReservationMs = performance.now() - bedReservationStartedAt;
  const reservedFeaturesByFace = new Map(targetFaces.map(face => [face.id,
    reservedFeatures.filter(feature => feature.id.startsWith(`${face.id}:`))]));
  const obstaclesByFace = new Map([...reservedFeaturesByFace].map(([faceId, features]) =>
    [faceId, features.map(furnishingObstacle)]));
  for (const face of targetFaces) {
    pathPlansByFace.set(face.id, planUrbanPublicAccessPaths(face, {
      parcels,
      interiorSpacing: face.id === 'urban-block-0d0eec0c' ? 5 : face.regionId === 'neon-mile'
        ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
      interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
      obstacles: obstaclesByFace.get(face.id) ?? [],
    }));
  }
  return Object.freeze({
    pathPlansByFace,
    reservedFeaturesByFace,
    reservedBedCount: reservedFeatures.filter(feature => feature.kind === 'landscapeBed').length,
    reservedGardenIslandCount: reservedFeatures.filter(feature => feature.kind === 'gardenIsland').length,
    bedReservationMs,
    pathPlanningMs: performance.now() - startedAt,
  });
}
