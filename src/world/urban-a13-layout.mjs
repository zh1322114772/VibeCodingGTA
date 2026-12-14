import { planUrbanBlockFurnishings } from './urban-block-furnishings.mjs';
import { roadHalfWidth } from './road-surface.mjs';
import { prioritizeA13LandscapeSites } from './urban-a13-gap-sites.mjs';
import {
  MARQUEE_SQUARE_FACE_ID,
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
} from './urban-public-surface.mjs';
import { rotatedFootprintCorners } from './map-geometry.mjs';

export const URBAN_A13_DOWNTOWN_REVIEW_FACE_ID = 'urban-block-cb6773c1';
export const URBAN_A13_LAYOUT_FACE_IDS = Object.freeze([
  ...URBAN_A13_LANDSCAPE_FACE_IDS,
  URBAN_A13_DOWNTOWN_REVIEW_FACE_ID,
]);
// Public spaces that receive the detailed residual planting/amenity pass.
// Marquee Square keeps its original fixture layout and adds its A13 pass only
// after the existing-fixture-aware promenade has been planned.
export const URBAN_A13_REVIEW_FACE_IDS = Object.freeze([
  ...URBAN_A13_LAYOUT_FACE_IDS,
  MARQUEE_SQUARE_FACE_ID,
]);

const A13_FACE_IDS = new Set(URBAN_A13_LAYOUT_FACE_IDS);
const DOWNTOWN_REVIEW_EXTRA_LANDSCAPING = Object.freeze({ trees: 10, raisedBeds: 14, flowerClusters: 24 });

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function polygonBounds(polygon) {
  return {
    minX: Math.min(...polygon.map(point => point[0])),
    maxX: Math.max(...polygon.map(point => point[0])),
    minZ: Math.min(...polygon.map(point => point[1])),
    maxZ: Math.max(...polygon.map(point => point[1])),
  };
}

function polygonsOverlap(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
      const firstProjection = first.map(point => point[0] * axisX + point[1] * axisZ);
      const secondProjection = second.map(point => point[0] * axisX + point[1] * axisZ);
      if (Math.max(...firstProjection) < Math.min(...secondProjection) - 1e-8
          || Math.max(...secondProjection) < Math.min(...firstProjection) - 1e-8) return false;
    }
  }
  return true;
}

function segmentsIntersect(a, b, c, d) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const abC = side(a, b, c), abD = side(a, b, d), cdA = side(c, d, a), cdB = side(c, d, b);
  return abC * abD <= 1e-8 && cdA * cdB <= 1e-8
    && Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) <= Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) + 1e-8
    && Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) <= Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) + 1e-8;
}

function createRoadCorridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= Number.EPSILON) return null;
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function downtownReviewLandscapeDetails(face, pathPlan, existingFeatures, groundHeightAt, parcels, roadEdges) {
  const parcelFootprints = parcels.filter(parcel => parcel.hub === face.regionId)
    .map(parcel => rotatedFootprintCorners(...parcel.center, parcel.width, parcel.depth, parcel.rotation ?? 0)
      .map(point => [point.x, point.z]));
  const roadCorridors = face.boundarySegments.flatMap(segment => (segment.roads ?? []).map(road =>
    createRoadCorridor(segment.a, segment.b,
      (road.pavedWidthM ?? 7.6) + (road.sidewalk ? 2 * (road.sidewalkWidthM ?? 2.5) : 0) + 0.6))
    .filter(Boolean));
  const occupied = existingFeatures.filter(feature => Array.isArray(feature.footprint));
  const additions = [];
  const bounds = polygonBounds(face.polygon);
  // A through road can bisect a face without being one of its boundary edges.
  for (const edge of roadEdges) {
    if (edge.bridge) continue;
    const radius = roadHalfWidth(edge) + (edge.sidewalk ? edge.sidewalkWidthM ?? 2.5 : 0) + .3;
    for (let i=1; i<edge.points.length; ++i) {
      const a=edge.points[i-1], b=edge.points[i];
      if (Math.max(a[0],b[0])+radius<bounds.minX || Math.min(a[0],b[0])-radius>bounds.maxX
          || Math.max(a[1],b[1])+radius<bounds.minZ || Math.min(a[1],b[1])-radius>bounds.maxZ) continue;
      const corridor=createRoadCorridor(a,b,radius*2);
      if (corridor) roadCorridors.push(corridor);
      for (const [x,z] of [a,b]) roadCorridors.push([[x-radius,z-radius],[x+radius,z-radius],
        [x+radius,z+radius],[x-radius,z+radius]]);
    }
  }
  const sites = [];
  let row = 0;
  for (let z = bounds.minZ + 2; z <= bounds.maxZ - 2; z += 4.5, row += 1) {
    const rowOffset = row % 2 ? 2.25 : 0;
    for (let x = bounds.minX + 2 + rowOffset; x <= bounds.maxX - 2; x += 4.5) sites.push([x, z]);
  }
  const anchors = occupied.filter(feature => ['tree', 'landscapeBed', 'raisedBed', 'gardenIsland'].includes(feature.kind))
    .map(feature => [feature.position.x, feature.position.z]);
  const types = [
    { kind: 'tree', target: DOWNTOWN_REVIEW_EXTRA_LANDSCAPING.trees, width: 3.2, depth: 3.2, height: 4.2, clearance: 0.9 },
    { kind: 'raisedBed', target: DOWNTOWN_REVIEW_EXTRA_LANDSCAPING.raisedBeds, width: 3.8, depth: 2.1, height: 0.65, clearance: 0.6 },
    { kind: 'flowerCluster', target: DOWNTOWN_REVIEW_EXTRA_LANDSCAPING.flowerClusters,
      width: 1.8, depth: 1.8, height: 0.82, clearance: 0.35 },
  ];
  for (const spec of types) {
    const rotation = spec.kind === 'raisedBed' ? -(pathPlan.landscapeRotation ?? 0) : 0;
    const remainingSites = sites.map(([x, z], index) => ({ x, z, index }));
    for (let count = 0; count < spec.target && remainingSites.length; count += 1) {
      let selectedIndex = -1, selectedDistance = -1;
      for (let siteIndex = 0; siteIndex < remainingSites.length; siteIndex += 1) {
        const site = remainingSites[siteIndex];
        // Occupancy only grows within this pass. Check fixed geometry once
        // per site and inspect only new neighbors on subsequent rounds.
        if (site.rejected) continue;
        if (!site.clearance) {
          site.rejected = true;
          const footprint = rotatedFootprintCorners(site.x, site.z, spec.width, spec.depth, rotation)
            .map(point => [point.x, point.z]);
          if (!footprint.every(point => pointInPolygon(point, face.polygon)) || !pointInPolygon([site.x, site.z], face.polygon)
              || footprint.some((point, cornerIndex) => face.polygon.some((boundaryPoint, boundaryIndex) =>
                segmentsIntersect(point, footprint[(cornerIndex + 1) % footprint.length], boundaryPoint,
                  face.polygon[(boundaryIndex + 1) % face.polygon.length])))) continue;
          const footprintBounds = polygonBounds(footprint);
          if (parcelFootprints.some(parcel => {
            const other = polygonBounds(parcel);
            return footprintBounds.minX <= other.maxX && footprintBounds.maxX >= other.minX
              && footprintBounds.minZ <= other.maxZ && footprintBounds.maxZ >= other.minZ
              && polygonsOverlap(footprint, parcel);
          }) || roadCorridors.some(road => polygonsOverlap(footprint, road))
            || (pathPlan.quads ?? []).some(path => polygonsOverlap(footprint, path))) continue;
          const clearanceFootprint = rotatedFootprintCorners(site.x, site.z,
            spec.width + 2 * spec.clearance, spec.depth + 2 * spec.clearance, rotation)
            .map(point => [point.x, point.z]);
          site.clearance = clearanceFootprint;
          site.checked = 0;
          site.rejected = false;
        }
        while (site.checked < occupied.length) {
          if (polygonsOverlap(site.clearance, occupied[site.checked++].footprint)) {
            site.rejected = true;
            break;
          }
        }
        if (site.rejected) continue;
        const distance = anchors.length ? Math.min(...anchors.map(point =>
          (site.x - point[0]) ** 2 + (site.z - point[1]) ** 2))
          : (site.x - face.centroid[0]) ** 2 + (site.z - face.centroid[1]) ** 2;
        if (distance > selectedDistance) { selectedIndex = siteIndex; selectedDistance = distance; }
      }
      if (selectedIndex < 0) break;
      const { x, z } = remainingSites.splice(selectedIndex, 1)[0];
      const footprint = rotatedFootprintCorners(x, z, spec.width, spec.depth, rotation)
        .map(point => Object.freeze([point.x, point.z]));
      const id = `${face.id}:a13-supplement:${spec.kind}:${count}`;
      const feature = Object.freeze({
        id,
        groupId: `${face.id}:a13-supplement:${spec.kind}`,
        seed: 0xA13000 + additions.length,
        kind: spec.kind,
        blocksMovement: spec.kind !== 'flowerCluster',
        district: face.regionId,
        material: `${face.regionId}-${spec.kind}`,
        position: Object.freeze({ x, y: groundHeightAt(x, z), z }),
        rotation,
        width: spec.width,
        depth: spec.depth,
        height: spec.height,
        footprint: Object.freeze(footprint),
      });
      additions.push(feature);
      occupied.push(feature);
      if (spec.kind !== 'flowerCluster') anchors.push([x, z]);
    }
  }
  return additions;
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
  const preservedFeaturesByFace = new Map();
  const pathPlansByFace = new Map(targetFaces.map(face => {
    let obstacles = [];
    if (face.id === URBAN_A13_DOWNTOWN_REVIEW_FACE_ID) {
      const genericPath = planUrbanPublicAccessPaths(face, { parcels });
      const genericFeatures = planUrbanBlockFurnishings([face], {
        parcels,
        roadEdges,
        groundHeightAt,
        includeOccupiedResiduals: true,
        maxFeaturesPerFace,
        residualAreaPerFeature,
        pathPlansByFace: new Map([[face.id, genericPath]]),
      });
      const preservedKinds = new Set(['tree', 'flowerCluster', 'sculpture']);
      const preservedFeatures = genericFeatures.filter(feature => preservedKinds.has(feature.kind));
      preservedFeaturesByFace.set(face.id, preservedFeatures);
      obstacles = preservedFeatures.map(feature => rotatedFootprintCorners(
        feature.position.x, feature.position.z,
        feature.width + 1.2, feature.depth + 1.2, feature.rotation ?? 0,
      ).map(({ x, z }) => [x, z]));
    }
    return [face.id, planUrbanPublicAccessPaths(face, {
      parcels,
      interiorSpacing: face.id === 'urban-block-0d0eec0c' ? 5 : face.id === 'urban-block-b2d25adf' ? 30
        : face.regionId === 'neon-mile'
        ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
      interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
      obstacles,
    })];
  }));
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
  const reservationOptions = {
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
  };
  const view06 = targetFaces.filter(face => face.id === 'urban-block-b2d25adf');
  const remainingFaces = targetFaces.filter(face => face.id !== 'urban-block-b2d25adf');
  const reservedFeatures = [
    ...planUrbanBlockFurnishings(remainingFaces, { ...reservationOptions,
      featureKinds: ['gardenIsland', 'landscapeBed'] }),
    // This long, narrow forecourt needs its mature shade trees sited before
    // bed infill; otherwise the reservations consume the usable canopy sites.
    ...planUrbanBlockFurnishings(view06, { ...reservationOptions, featureKinds: ['gardenIsland'] }),
  ];
  const bedReservationMs = performance.now() - bedReservationStartedAt;
  const reservedFeaturesByFace = new Map(targetFaces.map(face => [face.id, [
    ...(preservedFeaturesByFace.get(face.id) ?? []),
    ...reservedFeatures.filter(feature => feature.id.startsWith(`${face.id}:`)),
  ]]));
  const downtownReviewFace = targetFaces.find(face => face.id === URBAN_A13_DOWNTOWN_REVIEW_FACE_ID);
  if (downtownReviewFace) {
    const pathPlan = pathPlansByFace.get(downtownReviewFace.id);
    reservedFeaturesByFace.set(downtownReviewFace.id, [
      ...reservedFeaturesByFace.get(downtownReviewFace.id),
      ...downtownReviewLandscapeDetails(downtownReviewFace, pathPlan,
        reservedFeaturesByFace.get(downtownReviewFace.id), groundHeightAt, parcels, roadEdges),
    ]);
  }
  // Finish circulation before furnishing reservation. The furnishing planner
  // places beds and trees against these full paths, so later reservations
  // cannot disconnect or fragment the accessible public-space network.
  return Object.freeze({
    pathPlansByFace,
    reservedFeaturesByFace,
    preservedFeaturesByFace,
    reservedBedCount: reservedFeatures.filter(feature => feature.kind === 'landscapeBed').length,
    reservedGardenIslandCount: reservedFeatures.filter(feature => feature.kind === 'gardenIsland').length,
    bedReservationMs,
    pathPlanningMs: performance.now() - startedAt,
  });
}
