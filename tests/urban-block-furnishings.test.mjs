import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths } from '../src/world/urban-a13-layout.mjs';
import { planUrbanA13MeadowCover } from '../src/world/urban-a13-meadow-cover.mjs';
import {
  A13_RESIDUAL_GARDEN_CELL_SIZE,
  A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
  planUrbanA13ResidualGardenBeds,
  planUrbanA13ResidualGardenPlan,
} from '../src/world/urban-a13-residual-gardens.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  MARQUEE_SQUARE_FACE_ID,
  URBAN_A13_LANDSCAPE_FACE_IDS,
  planUrbanPublicAccessPaths,
} from '../src/world/urban-public-surface.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { urbanBlockFurnishingParts } from '../src/world/urban-block-furnishing-parts.mjs';
import { rotatedFootprintCorners } from '../src/world/map-geometry.mjs';

const plannerSource = await readFile(new URL('../src/world/urban-block-furnishings.mjs', import.meta.url), 'utf8');
const surfaceModuleUrl = new URL('../src/world/urban-public-surface.mjs', import.meta.url).href;
const executablePlannerSource = plannerSource.replace(
  "from './urban-public-surface.mjs';",
  `from '${surfaceModuleUrl}';`,
);
const exhaustivePlannerSource = executablePlannerSource.replace(
  /const faceParcels = parcelFootprints\.filter\(parcel => boundsOverlap\(parcel\.bounds, faceBounds\)\s*&& polygonsOverlap\(parcel\.polygon, face\.polygon\)\);/,
  'const faceParcels = parcelFootprints.filter(parcel => polygonsOverlap(parcel.polygon, face.polygon));',
);
assert.notEqual(exhaustivePlannerSource, executablePlannerSource, 'the exhaustive reference must bypass only the AABB prefilter');
const exhaustivePlannerUrl = `data:text/javascript;base64,${Buffer.from(exhaustivePlannerSource).toString('base64')}`;
const { planUrbanBlockFurnishings: planUrbanBlockFurnishingsExhaustive } = await import(exhaustivePlannerUrl);

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function orientedRect(center, width, depth, rotation = 0) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center[0] + cosine * x + sine * z, center[1] - sine * x + cosine * z];
  });
}

function roadCorridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length <= Number.EPSILON) return orientedRect(a, width, width);
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function eligibleSoftscapeAreaM2(face, parcels, pathQuads) {
  const bounds = polygonBounds(face.polygon), cellSize = 1, bucketSize = 12;
  const parcelPolygons = parcels.filter(parcel => parcel.hub === face.regionId).map(parcel => {
    const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
    return rotatedFootprintCorners(center[0], center[1], parcel.width ?? parcel.w,
      parcel.depth ?? parcel.d, parcel.rotation ?? 0).map(({ x, z }) => [x, z]);
  });
  const roads = face.boundarySegments.flatMap(segment => segment.roads.map(road => roadCorridor(
    segment.a, segment.b, (road.pavedWidthM ?? 7.6) + (road.sidewalk ? 5 : 0))));
  const blockers = [...parcelPolygons, ...roads, ...pathQuads].map(polygon => ({
    polygon,
    bounds: polygonBounds(polygon),
  })).filter(item => boundsOverlap(bounds, item.bounds));
  const buckets = new Map();
  for (const blocker of blockers) {
    const firstX = Math.floor(blocker.bounds.minX / bucketSize), lastX = Math.floor(blocker.bounds.maxX / bucketSize);
    const firstZ = Math.floor(blocker.bounds.minZ / bucketSize), lastZ = Math.floor(blocker.bounds.maxZ / bucketSize);
    for (let bx = firstX; bx <= lastX; bx += 1) for (let bz = firstZ; bz <= lastZ; bz += 1) {
      const key = `${bx}:${bz}`, bucket = buckets.get(key) ?? [];
      bucket.push(blocker);
      buckets.set(key, bucket);
    }
  }
  const columns = Math.ceil((bounds.maxX - bounds.minX) / cellSize);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSize);
  let eligibleCells = 0;
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const point = [bounds.minX + (column + .5) * cellSize, bounds.minZ + (row + .5) * cellSize];
    if (!pointInPolygon(point, face.polygon)) continue;
    const nearby = buckets.get(`${Math.floor(point[0] / bucketSize)}:${Math.floor(point[1] / bucketSize)}`) ?? [];
    if (nearby.some(blocker => point[0] >= blocker.bounds.minX && point[0] <= blocker.bounds.maxX
        && point[1] >= blocker.bounds.minZ && point[1] <= blocker.bounds.maxZ
        && pointInPolygon(point, blocker.polygon))) continue;
    eligibleCells += 1;
  }
  return eligibleCells * cellSize ** 2;
}

function segmentDistance(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const crosses = orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
  if (crosses) return 0;
  const pointDistance = (p, x, y) => {
    const dx = y[0] - x[0], dz = y[1] - x[1];
    const t = Math.max(0, Math.min(1, ((p[0] - x[0]) * dx + (p[1] - x[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p[0] - x[0] - t * dx, p[1] - x[1] - t * dz);
  };
  return Math.min(pointDistance(a, c, d), pointDistance(b, c, d), pointDistance(c, a, b), pointDistance(d, a, b));
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz);
}

function segmentIntersectsPolygon(a, b, polygon) {
  if (pointInPolygon(a, polygon) || pointInPolygon(b, polygon)) return true;
  return polygon.some((point, index) => segmentDistance(a, b, point, polygon[(index + 1) % polygon.length]) < 1e-8);
}

function polygonBounds(polygon) {
  const xs = polygon.map(([x]) => x), zs = polygon.map(([, z]) => z);
  return { minX: Math.min(...xs), minZ: Math.min(...zs), maxX: Math.max(...xs), maxZ: Math.max(...zs) };
}

function boundsOverlap(first, second, clearance = 0) {
  return first.minX <= second.maxX + clearance && first.maxX >= second.minX - clearance
    && first.minZ <= second.maxZ + clearance && first.maxZ >= second.minZ - clearance;
}

const concaveFace = {
  id: 'synthetic-concave-park',
  regionId: 'neon-mile',
  program: 'park',
  use: 'park',
  area: 1_258,
  centroid: [9, 22.5],
  polygon: [[0, 0], [50, 0], [50, 14], [18, 14], [18, 45], [0, 45]],
  parcelCount: 0,
  boundarySegments: [],
  plan: { accessPoints: [] },
};

test('AABB prefilters preserve the exact canonical ordered furnishing records', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  });
  const features = planUrbanBlockFurnishings(faces, {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    groundHeightAt: worldElevation,
  });
  const orderedRecords = features.map(({ id, kind, position, rotation }) => ({ id, kind, position, rotation }));

  assert.equal(features.length, 54);
  assert.equal(
    createHash('sha256').update(JSON.stringify(orderedRecords)).digest('hex'),
    '79b654e5d2af92726494c1ee4694c013b2d4308a5b7de9f011c6bc2ecb4ef324',
    'ordered IDs, kinds, positions, rotations and count must match the current canonical road plan',
  );
});

test('production public-space furnishings clear every shared at-grade road corridor', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  });
  const features = planUrbanBlockFurnishings(faces, {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    groundHeightAt: worldElevation,
  });
  const forecourtFeatures = features.filter(feature => feature.id.startsWith('urban-block-1cbeeaab:'));
  assert.ok(forecourtFeatures.length > 0, 'the arterial-side forecourt may keep furnishings in pockets clear of traffic');
  const forecourtXs = forecourtFeatures.map(feature => feature.position.x);
  const forecourtZs = forecourtFeatures.map(feature => feature.position.z);
  assert.ok(Math.max(...forecourtXs) - Math.min(...forecourtXs) >= 35,
    'Marquee Square furnishings should span multiple planted/seating areas across the block');
  assert.ok(Math.max(...forecourtZs) - Math.min(...forecourtZs) >= 50,
    'Marquee Square planting should span its sidewalk-clear plaza core');

  for (const feature of features) {
    const footprint = orientedRect([feature.position.x, feature.position.z], feature.width + .85,
      feature.depth + .85, feature.rotation);
    const footprintBounds = polygonBounds(footprint);
    for (const road of ROAD_EDGES) {
      if (road.bridge) continue;
      const minimumDistance = road.pavedWidthM / 2 + .25;
      for (let index = 1; index < road.points.length; index += 1) {
        const a = road.points[index - 1], b = road.points[index];
        const roadBounds = polygonBounds([a, b]);
        if (!boundsOverlap(footprintBounds, roadBounds, minimumDistance)) continue;
        const distance = segmentIntersectsPolygon(a, b, footprint) ? 0 : Math.min(...footprint.map((point, side) =>
          segmentDistance(point, footprint[(side + 1) % footprint.length], a, b)));
        assert.ok(distance >= minimumDistance - 1e-8,
          `${feature.id} at ${feature.position.x.toFixed(2)},${feature.position.z.toFixed(2)} must clear ${road.id}`);
      }
    }
  }
});

test('actual extracted public faces receive deterministic bounded world-space features', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const options = { parcels: BUILDING_PARCELS, groundHeightAt: (x, z) => (x + z) / 10_000 };
  const features = planUrbanBlockFurnishings(faces, options);
  assert.ok(features.length > 0, 'unoccupied public faces should receive some furnishings');
  assert.deepEqual(features, planUrbanBlockFurnishings(faces, options));
  assert.equal(new Set(features.map(feature => feature.id)).size, features.length);
  for (const feature of features) {
    const face = faces.find(candidate => candidate.id === feature.id.split(':furnishing:')[0]);
    assert.ok(face && face.parcelCount === 0);
    assert.ok(['park', 'civic-plaza', 'forecourt'].includes(face.program)
      || (face.program === 'vacant-land' && face.id === 'urban-block-16019e32'));
    assert.ok(Number.isInteger(feature.seed) && feature.seed >= 0);
    assert.ok(Math.abs(feature.position.x - feature.footprint.reduce((sum, point) => sum + point[0], 0) / 4) < 1e-8);
    assert.ok(Math.abs(feature.position.y - (feature.position.x + feature.position.z) / 10_000) < 1e-8);
    assert.ok(Math.abs(feature.position.z - feature.footprint.reduce((sum, point) => sum + point[1], 0) / 4) < 1e-8);
    assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)), `${feature.id} footprint must fit its block`);
    for (const segment of face.boundarySegments) for (const road of segment.roads) {
      for (let edge = 0; edge < feature.footprint.length; edge += 1) {
        assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], segment.a, segment.b)
          >= road.pavedWidthM / 2 + .25 - 1e-8, `${feature.id} must clear shared road pavement`);
      }
    }
  }
  const countByFace = new Map();
  for (const feature of features) {
    const id = feature.id.split(':furnishing:')[0];
    countByFace.set(id, (countByFace.get(id) ?? 0) + 1);
  }
  assert.ok([...countByFace.values()].every(count => count <= 10), 'per-face counts remain bounded');
});

test('Marquee Square fills its safe plaza with tree-rich landscaping and clears sidewalks', () => {
  const face = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  }).find(candidate => candidate.id === MARQUEE_SQUARE_FACE_ID);
  assert.ok(face, 'Marquee Square must remain anchored to the measured Neon Mile face');
  assert.equal(face.program, 'forecourt');
  assert.equal(face.parcelCount, 0);
  assert.ok(Math.abs(face.area - 6_945.6786) < 1);

  const options = {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    groundHeightAt: worldElevation,
    maxFeaturesPerFace: 56,
  };
  const features = planUrbanBlockFurnishings([face], options);
  assert.deepEqual(features, planUrbanBlockFurnishings([face], options));
  assert.ok(features.length >= 48, `expected a fully furnished square, got ${features.length}`);
  assert.ok(features.filter(feature => feature.kind === 'tree').length >= 15,
    'the plaza needs a tree canopy among its paving and furnishings');
  assert.ok(features.filter(feature => feature.kind === 'raisedBed').length >= 15,
    'layered planting beds should break up the paved and turf areas');

  for (const feature of features) {
    assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)),
      `${feature.id} must stay inside Marquee Square`);
    for (const segment of face.boundarySegments) for (const road of segment.roads) {
      if (!road.sidewalk) continue;
      for (let edge = 0; edge < feature.footprint.length; edge += 1) {
        assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], segment.a, segment.b)
          >= road.pavedWidthM / 2 + 2.5 - 1e-8,
        `${feature.id} must stay clear of ${road.id}'s sidewalk`);
      }
    }
  }
});

test('large Downtown and Neon Mile occupied blocks get dense layered planting and public amenities', () => {
  const targets = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  }).filter(face => ['urban-block-b3987242', 'urban-block-b24cb0db', 'urban-block-7e7b1c8b', 'urban-block-ec33d09d',
    'urban-block-233f6db3', 'urban-block-04fcbdb0', 'urban-block-b2d25adf', 'urban-block-0d0eec0c'].includes(face.id));
  assert.equal(targets.length, 8);
  const urbanA13Faces = targets.filter(face => URBAN_A13_LANDSCAPE_FACE_IDS.includes(face.id));
  const pathPlansByFace = new Map(targets.filter(face => !URBAN_A13_LANDSCAPE_FACE_IDS.includes(face.id)).map(face => [face.id,
    planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS })]));
  const a13Layout = planUrbanA13AccessPaths(urbanA13Faces, {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    groundHeightAt: worldElevation,
    maxFeaturesPerFace: 128,
    residualAreaPerFeature: 360,
  });
  for (const face of urbanA13Faces) {
    const plannedPaths = a13Layout.pathPlansByFace.get(face.id);
    const expectedPaths = planUrbanPublicAccessPaths(face, {
      parcels: BUILDING_PARCELS,
      interiorSpacing: face.id === 'urban-block-0d0eec0c' ? 5 : face.id === 'urban-block-b2d25adf' ? 30
        : face.regionId === 'neon-mile'
        ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
      interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
    });
    assert.deepEqual(plannedPaths.routes, expectedPaths.routes,
      `${face.id} street approaches are fixed before furnishings are reserved`);
    assert.deepEqual(plannedPaths.networkSegments, expectedPaths.networkSegments,
      `${face.id} connected interior paths remain clear while furnishings avoid them`);
    assert.deepEqual(plannedPaths.quads, expectedPaths.quads,
      `${face.id} interior path surfaces remain intact after the bed-reservation pass`);
  }
  for (const [faceId, pathPlan] of a13Layout.pathPlansByFace) pathPlansByFace.set(faceId, pathPlan);
  const features = planUrbanBlockFurnishings(targets, {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    groundHeightAt: worldElevation,
    includeOccupiedResiduals: true,
    maxFeaturesPerFace: 128,
    pathPlansByFace,
    reservedFeaturesByFace: a13Layout.reservedFeaturesByFace,
  });
  const completeFeatures = [...features];
  for (const face of urbanA13Faces) {
    const pathPlan = pathPlansByFace.get(face.id);
    const existingFaceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
    const plantedSurfaces = existingFaceFeatures
      .filter(feature => ['landscapeBed', 'gardenIsland', 'raisedBed'].includes(feature.kind))
      .map(feature => feature.footprint);
    const cover = planUrbanA13MeadowCover(face, {
      parcels: BUILDING_PARCELS,
      pathQuads: pathPlan?.quads ?? [],
      plantedSurfaces,
      roadEdges: ROAD_EDGES,
      cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
      maxCells: 100_000,
      safetyMode: 'center-sampled',
    });
    const residualPlan = planUrbanA13ResidualGardenPlan(face.id, cover, {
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
    const connectorRoutes = residualPlan.connectorRoutes.map((route, index) => ({
      id: `${face.id}:residual-path:${index}`,
      width: route.width,
      hub: face.regionId,
      kind: 'a13-residual-connector',
      points: route.points,
    }));
    pathPlansByFace.set(face.id, {
      ...pathPlan,
      connectorRoutes: [...(pathPlan?.connectorRoutes ?? []), ...connectorRoutes],
      networkSegments: [...(pathPlan?.networkSegments ?? []), ...residualPlan.connectorSegments],
      quads: [...(pathPlan?.quads ?? []), ...residualPlan.connectorQuads],
    });
    completeFeatures.push(...residualPlan.beds.map(bed => ({
      ...bed,
      id: `${face.id}:furnishing:${bed.id.slice(face.id.length + 1)}:landscapeBed`,
      material: `${face.regionId}-landscapeBed`,
      blocksMovement: true,
      district: face.regionId,
      position: { x: bed.x, y: worldElevation(bed.x, bed.z), z: bed.z },
    })));
  }
  const byFace = new Map(targets.map(face => [face.id,
    completeFeatures.filter(feature => feature.id.startsWith(`${face.id}:`))]));
  for (const face of targets) {
    const clusters = byFace.get(face.id).filter(feature => feature.kind === 'flowerCluster');
    assert.ok(clusters.length >= 4, `${face.id} adds pollinator planting to its lawn residuals`);
    assert.ok(clusters.every(feature => feature.blocksMovement === false),
      `${face.id} ground-level flowers remain walk-through landscaping`);
    const parts = urbanBlockFurnishingParts(clusters[0]);
    assert.equal(parts.filter(part => part.material.startsWith('flower')).length, 7,
      `${face.id} pollinator clusters use layered leaves and distinct blossom colors`);
  }
  for (const id of ['urban-block-b3987242', 'urban-block-b24cb0db', 'urban-block-7e7b1c8b', 'urban-block-ec33d09d']) {
    const plan = byFace.get(id);
    const face = targets.find(candidate => candidate.id === id);
    assert.ok(plan.length >= 90, `${id} needs a garden-scale treatment across its large Market Avenue residual`);
    assert.ok(pathPlansByFace.get(id).networkSegments.length >= 20,
      `${id} needs a connected interior circulation network through the market gardens`);
    assert.ok(plan.filter(feature => feature.kind === 'tree').length >= 24, `${id} needs distributed shade trees`);
    const landscapeBedCount = plan.filter(feature => feature.kind === 'landscapeBed').length;
    assert.ok(landscapeBedCount >= 24, `${id} needs layered planting beds; got ${landscapeBedCount}`);
    const plantedBedArea = plan.filter(feature => feature.kind === 'landscapeBed')
      .reduce((area, feature) => area + feature.width * feature.depth, 0);
    const eligibleSoftscapeArea = eligibleSoftscapeAreaM2(face, BUILDING_PARCELS,
      pathPlansByFace.get(id)?.quads ?? []);
    assert.ok(eligibleSoftscapeArea > 0, `${id} has measurable softscape left after buildings, roads, sidewalks, and paths`);
    assert.ok(plantedBedArea / eligibleSoftscapeArea >= .1,
      `${id} converts at least 10% of its eligible softscape to layered planted beds`);
    assert.ok(new Set(plan.map(feature => `${Math.floor(feature.position.x / 20)}:${Math.floor(feature.position.z / 20)}`)).size >= 12,
      `${id} planting and amenities should span the residual rather than cluster at its edge`);
  }
  assert.ok(byFace.get('urban-block-233f6db3').length >= 100,
    'the 22,600 m² residual needs a broad landscape and amenity treatment');
  assert.ok(byFace.get('urban-block-04fcbdb0').length >= 45,
    'the 6,800 m² residual needs enough planting and amenities to read as a designed frontage');
  assert.ok(byFace.get('urban-block-b2d25adf').length >= 115,
    'the long, narrow view 06 residual must use its available collision-clear sites');
  const lanternForecourt = byFace.get('urban-block-0d0eec0c');
  const lanternPathPlan = pathPlansByFace.get('urban-block-0d0eec0c');
  const lanternPaths = lanternPathPlan.networkSegments;
  const walkingRadiusM = .48;
  for (const bed of lanternForecourt.filter(feature => feature.kind === 'landscapeBed')) {
    for (const [pathIndex, path] of lanternPaths.entries()) {
      const clearance = segmentIntersectsPolygon(path.a, path.b, bed.footprint) ? 0
        : Math.min(...bed.footprint.map((point, index) => segmentDistance(
          path.a, path.b, point, bed.footprint[(index + 1) % bed.footprint.length])));
      assert.ok(clearance >= path.width / 2 + walkingRadiusM - 1e-8,
        `${bed.id} must leave the ${walkingRadiusM} m on-foot collision radius clear of access path ${pathIndex}`);
    }
  }
  assert.ok(lanternForecourt.length >= 110,
    'the 27,400 m² Lantern forecourt residual needs a park-scale treatment across its interior');
  assert.ok(lanternForecourt.filter(feature => feature.kind === 'tree').length >= 24,
    'the Lantern forecourt needs a distributed shade canopy');
  assert.equal(lanternForecourt.filter(feature => feature.kind === 'gardenIsland').length, 14,
    'all fourteen planned planted tree islands should be placed without crossing road or path clearances');
  assert.ok(lanternForecourt.filter(feature => feature.kind === 'landscapeBed').length >= 28,
    'the Lantern forecourt needs broad layered planting beds');
  const forecourtAmenities = lanternForecourt.filter(feature => ['bench', 'lamp', 'sculpture'].includes(feature.kind));
  assert.ok(forecourtAmenities.filter(feature => feature.kind === 'bench').length >= 16,
    `large forecourt paths need distributed seating (benches ${forecourtAmenities.filter(feature => feature.kind === 'bench').length}, lamps ${forecourtAmenities.filter(feature => feature.kind === 'lamp').length}, sculptures ${forecourtAmenities.filter(feature => feature.kind === 'sculpture').length})`);
  assert.ok(forecourtAmenities.filter(feature => feature.kind === 'lamp').length >= 20,
    'large forecourt paths need distributed lighting');
  assert.ok(new Set(forecourtAmenities.map(feature =>
    `${Math.floor(feature.position.x / 20)}:${Math.floor(feature.position.z / 20)}`)).size >= 12,
  'seating and lighting should span multiple forecourt path segments');
  assert.ok(new Set(lanternForecourt.map(feature =>
    `${Math.floor(feature.position.x / 20)}:${Math.floor(feature.position.z / 20)}`)).size >= 25,
  'planting and amenities must reach across the forecourt instead of clustering at its edges');
  const view06 = byFace.get('urban-block-b2d25adf');
  const view06Face = targets.find(face => face.id === 'urban-block-b2d25adf');
  const view06PathPlan = pathPlansByFace.get(view06Face.id);
  const view06ResidualMask = planUrbanA13MeadowCover(view06Face, {
    parcels: BUILDING_PARCELS,
    pathQuads: view06PathPlan.quads,
    plantedSurfaces: view06.filter(feature => ['landscapeBed', 'gardenIsland', 'raisedBed']
      .includes(feature.kind)).map(feature => feature.footprint),
    roadEdges: ROAD_EDGES,
    cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
    maxCells: 100_000,
  });
  const view06ResidualBeds = planUrbanA13ResidualGardenBeds(view06Face.id, view06ResidualMask, {
    existingFeatures: view06,
    pathObstacles: view06PathPlan.quads,
    cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
    maxOpenAreaM2: A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
    maxBeds: 2_000,
    obstacleClearance: .2,
    seed: view06Face.id,
  }).map(bed => ({
    ...bed,
    id: `${view06Face.id}:furnishing:${bed.id.slice(view06Face.id.length + 1)}:landscapeBed`,
    kind: 'landscapeBed',
    position: { x: bed.x, y: worldElevation(bed.x, bed.z), z: bed.z },
  }));
  const view06Runtime = [...view06, ...view06ResidualBeds];
  const view06Beds = view06.filter(feature => feature.kind === 'landscapeBed');
  const view06ProgrammedCells = new Set(view06Runtime.map(feature =>
    `${Math.floor(feature.position.x / 12)}:${Math.floor(feature.position.z / 12)}`));
  assert.ok(view06.filter(feature => feature.kind === 'tree').length >= 30,
    `view 06 keeps a park-scale shade tree density across its open residual (trees ${view06.filter(feature => feature.kind === 'tree').length}, beds ${view06Beds.length}, total ${view06.length})`);
  assert.ok(view06Beds.length >= 24,
    'view 06 needs broad planted beds across its open forecourt');
  const view06BedArea = view06Beds.reduce((area, bed) => area + bed.width * bed.depth, 0);
  assert.ok(view06BedArea >= 450,
    `planted beds cover a measurable share of the residual (beds ${view06Beds.length}, area ${view06BedArea.toFixed(1)} m²)`);
  assert.ok(view06ProgrammedCells.size >= 35,
    `planting and public amenities are distributed across at least 35 separate 12 m cells (actual ${view06ProgrammedCells.size})`);
  for (const [id, plan] of byFace) {
    const face = targets.find(candidate => candidate.id === id);
    const faceParcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)
      .map(parcel => ({ polygon: orientedRect(parcel.center, parcel.width, parcel.depth, parcel.rotation) }))
      .map(parcel => ({ ...parcel, bounds: polygonBounds(parcel.polygon) }));
    assert.ok(pathPlansByFace.get(id).routes.length >= 2, `${id} paths connect the forecourt to multiple road entries`);
    const pathPlan = pathPlansByFace.get(id);
    const amenityPathSegments = [
      ...(pathPlan.networkSegments ?? []),
      ...pathPlan.routes.flatMap(route => route.points.slice(1).map((point, index) => ({
        a: route.points[index], b: point,
      }))),
    ];
    for (const amenity of plan.filter(feature => ['bench', 'lamp', 'sculpture'].includes(feature.kind))) {
      const nearestPathDistance = Math.min(...amenityPathSegments.map(segment =>
        pointSegmentDistance([amenity.position.x, amenity.position.z], segment.a, segment.b)));
      assert.ok(nearestPathDistance <= 12 + 1e-8,
        `${amenity.id} should sit within 12 m of a rendered interior path (actual ${nearestPathDistance})`);
    }
    assert.ok(plan.filter(feature => feature.kind === 'tree').length >= 6, `${id} needs shade trees`);
    assert.ok(plan.filter(feature => ['raisedBed', 'landscapeBed'].includes(feature.kind)).length >= 8,
      `${id} needs enough layered planting beds to read as a public garden`);
    assert.ok(plan.some(feature => ['bench', 'lamp'].includes(feature.kind)), `${id} needs public amenities`);
    for (const feature of plan) {
      const footprintBounds = polygonBounds(feature.footprint);
      assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)),
        `${feature.id} stays within its public-space block`);
      for (const { polygon: parcelPolygon, bounds } of faceParcels) {
        if (!boundsOverlap(footprintBounds, bounds)) continue;
        assert.ok(!feature.footprint.some(point => pointInPolygon(point, parcelPolygon))
          && !parcelPolygon.some(point => pointInPolygon(point, feature.footprint))
          && !feature.footprint.some((point, edge) => segmentIntersectsPolygon(point,
            feature.footprint[(edge + 1) % feature.footprint.length], parcelPolygon)),
        `${feature.id} stays clear of occupied building parcels`);
      }
      for (const road of ROAD_EDGES) {
        if (road.bridge) continue;
        const minimumDistance = road.pavedWidthM / 2 + .25 + (road.sidewalk ? 2.5 : 0);
        for (let segment = 1; segment < road.points.length; segment += 1) {
          const a = road.points[segment - 1], b = road.points[segment];
          if (!boundsOverlap(footprintBounds, polygonBounds([a, b]), minimumDistance)) continue;
          const distance = Math.min(...feature.footprint.map((point, edge) => segmentDistance(point,
            feature.footprint[(edge + 1) % feature.footprint.length], a, b)));
          assert.ok(distance >= minimumDistance - 1e-8,
            `${feature.id} road clearance ${distance.toFixed(3)} m is below ${minimumDistance.toFixed(3)} m at ${road.id}`);
        }
      }
      for (const route of pathPlansByFace.get(id).routes) {
        for (let segment = 1; segment < route.points.length; segment += 1) {
          const a = route.points[segment - 1], b = route.points[segment];
          if (!boundsOverlap(footprintBounds, polygonBounds([a, b]), route.width / 2 + .35)) continue;
          for (let edge = 0; edge < feature.footprint.length; edge += 1) {
            assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length],
              a, b) >= route.width / 2 + .35 - 1e-8,
            `${feature.id} clears its connected pedestrian path`);
          }
        }
      }
    }
  }
});

test('a road or access path contained inside a feature footprint rejects the placement', () => {
  const face = {
    id: 'synthetic-contained-corridor-park',
    regionId: 'downtown',
    program: 'civic-plaza',
    use: 'civic',
    area: 10_000,
    parcelCount: 0,
    centroid: [50, 50],
    polygon: [[0, 0], [100, 0], [100, 100], [0, 100]],
    boundarySegments: [],
    plan: { accessPoints: [] },
  };
  const road = { id: 'contained-road', pavedWidthM: .8, points: [[49.9, 50], [50.1, 50]] };
  const pathPlansByFace = new Map([[face.id, { routes: [{ width: .1, points: [[50, 49.9], [50, 50.1]] }] }]]);
  const features = planUrbanBlockFurnishings([face], {
    roadEdges: [road],
    pathPlansByFace,
    maxFeaturesPerFace: 1,
  });

  assert.ok(features.length > 0, 'the planner should find a later safe candidate');
  for (const feature of features) {
    for (const [label, points] of [['road', road.points], ['path', pathPlansByFace.get(face.id).routes[0].points]]) {
      assert.ok(points.every(point => !pointInPolygon(point, feature.footprint)),
        `${feature.id} must not enclose a ${label} segment`);
    }
  }
});

test('vacant hardscape only receives detail where a full lamp footprint clears roads and access', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const targets = ['urban-block-16019e32', 'urban-block-fa413011'].map(id => faces.find(face => face.id === id));
  assert.ok(targets.every(Boolean));
  assert.deepEqual(targets.map(face => face.program), ['vacant-land', 'vacant-land'],
    'furnishing details must not relabel vacant land as a civic program');
  assert.deepEqual(targets.map(face => face.area), [841.974899999972, 665.3218500000658]);

  const features = planUrbanBlockFurnishings(targets, { parcels: BUILDING_PARCELS });
  assert.equal(features.length, 1, 'only the face with a collision-free full-size lamp is detailed');
  const feature = features[0], face = targets[0];
  assert.equal(feature.kind, 'lamp');
  assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)));
  for (const segment of face.boundarySegments) for (const road of segment.roads) {
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], segment.a, segment.b)
        >= road.pavedWidthM / 2 + .25 - 1e-8, 'lamp clears the full road pavement buffer');
    }
  }
  for (const access of face.plan.accessPoints) {
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], access.point, face.centroid)
        >= 1.15 - 1e-8, 'the full public access walk and buffer remain clear');
    }
  }
  assert.deepEqual(planUrbanBlockFurnishings([targets[1]], { parcels: BUILDING_PARCELS }), [],
    'the smaller face remains empty when its road buffers leave no safe furnishing pocket');
});

test('concave faces keep complete feature footprints inside and occupied faces are skipped', () => {
  const features = planUrbanBlockFurnishings([concaveFace]);
  assert.ok(features.length > 0, 'a concave public face with a usable interior should receive detail');
  for (const feature of features) {
    assert.ok(feature.footprint.every(point => pointInPolygon(point, concaveFace.polygon)));
    assert.ok(!feature.footprint.some(([x, z]) => x > 18 && z > 14), 'no footprint may enter the concave notch');
  }
  assert.deepEqual(planUrbanBlockFurnishings([{ ...concaveFace, parcelCount: 1 }]), [],
    'occupied faces get no furnishings');
  assert.deepEqual(planUrbanBlockFurnishings([concaveFace], { excludedFaceIds: [concaveFace.id] }), [],
    'faces with an already-authored landscape plan can be excluded to prevent duplicate furnishings');
});

test('features avoid existing oriented parcel footprints and access walks', () => {
  const face = {
    ...concaveFace,
    id: 'synthetic-access-plaza',
    regionId: 'downtown',
    program: 'civic-plaza',
    use: 'civic',
    area: 2_500,
    centroid: [25, 7],
    polygon: [[0, 0], [50, 0], [50, 30], [0, 30]],
    plan: { accessPoints: [{ point: [5, 15] }] },
  };
  const parcel = { hub: 'downtown', center: [25, 7], width: 7, depth: 5, rotation: .4 };
  const features = planUrbanBlockFurnishings([face], { parcels: [parcel] });
  assert.ok(features.length > 0);
  const parcelFootprint = orientedRect(parcel.center, parcel.width, parcel.depth, parcel.rotation);
  for (const feature of features) {
    assert.ok(!feature.footprint.some(point => pointInPolygon(point, parcelFootprint)));
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], [5, 15], face.centroid)
        >= 1.15 - 1e-8, 'the 1.6 m access walk and its buffer remain clear');
    }
  }
});

test('occupied urban block residuals receive deterministic landscaping outside building footprints', () => {
  const face = {
    id: 'synthetic-occupied-landscape',
    regionId: 'neon-mile',
    program: 'building',
    use: 'building',
    area: 2_400,
    parcelCount: 1,
    parcelFootprintAreaM2: 96,
    centroid: [30, 20],
    polygon: [[0, 0], [60, 0], [60, 40], [0, 40]],
    boundarySegments: [],
    plan: { accessPoints: [] },
  };
  const parcel = { hub: 'neon-mile', center: [14, 20], width: 12, depth: 8, rotation: .2 };
  const options = { parcels: [parcel], includeOccupiedResiduals: true, residualAreaPerFeature: 360 };
  const features = planUrbanBlockFurnishings([face], options);
  assert.equal(features.length, 6, 'residual landscape density follows measured unbuilt area');
  assert.deepEqual(features, planUrbanBlockFurnishings([face], options), 'residual feature positions remain seeded');
  assert.ok(features.some(feature => feature.kind === 'tree'));
  assert.ok(features.some(feature => ['raisedBed', 'bench', 'lamp'].includes(feature.kind)));
  const building = orientedRect(parcel.center, parcel.width, parcel.depth, parcel.rotation);
  for (const feature of features) {
    assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)));
    assert.ok(!feature.footprint.some(point => pointInPolygon(point, building)),
      `${feature.id} must stay outside the occupied parcel footprint`);
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(!segmentIntersectsPolygon(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], building),
        `${feature.id} must not cross a building footprint`);
    }
  }
});

test('large Downtown and Neon Mile building-block lawns receive layered gardens', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  });
  for (const [id, minimumFlowers, minimumBeds, minimumTrees] of [
    ['urban-block-cb6773c1', 8, 4, 5],
    ['urban-block-7664051c', 80, 40, 24],
  ]) {
    const face = faces.find(candidate => candidate.id === id);
    assert.ok(face, `${id} stays in the extracted city block graph`);
    const pathPlan = planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS });
    const planned = planUrbanBlockFurnishings([face], {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 128,
      pathPlansByFace: new Map([[face.id, pathPlan]]),
    });
    assert.ok(planned.filter(feature => feature.kind === 'flowerCluster').length >= minimumFlowers,
      `${id} adds distributed low planting in its lawn residual`);
    assert.ok(planned.filter(feature => feature.kind === 'landscapeBed').length >= minimumBeds,
      `${id} gains broad layered planting beds`);
    assert.ok(planned.filter(feature => feature.kind === 'tree').length >= minimumTrees,
      `${id} gains distributed shade canopy`);
    assert.ok(planned.filter(feature => feature.kind === 'flowerCluster')
      .every(feature => feature.blocksMovement === false), `${id} flowers remain walk-through landscaping`);
  }
});

test('AABB filtering matches exhaustive polygon checks for rotated, touching, and sparse parcels', () => {
  const faces = [
    { ...concaveFace, id: 'rotated-parcel-face', polygon: [[0, 0], [40, 0], [40, 40], [0, 40]], centroid: [20, 20], area: 1600 },
    { ...concaveFace, id: 'touching-parcel-face', polygon: [[100, 0], [140, 0], [140, 40], [100, 40]], centroid: [120, 20], area: 1600 },
    { ...concaveFace, id: 'sparse-parcel-face', polygon: [[200, 0], [240, 0], [240, 40], [200, 40]], centroid: [220, 20], area: 1600 },
  ];
  const parcels = [
    { center: [38, 22], width: 10, depth: 4, rotation: .6 },
    { center: [144, 20], width: 8, depth: 8, rotation: 0 },
    { center: [1000, 1000], width: 12, depth: 9, rotation: .35 },
    { center: [-1500, 800], width: 5, depth: 18, rotation: 1.1 },
  ];
  const options = { parcels };
  const actual = planUrbanBlockFurnishings(faces, options);
  const exhaustive = planUrbanBlockFurnishingsExhaustive(faces, options);
  assert.deepEqual(actual, exhaustive);
  assert.deepEqual(actual.map(feature => feature.id), exhaustive.map(feature => feature.id));
  assert.ok(actual.length > 0, 'the sparse face should still receive furnishings');
});

test('planner validates its bounded inputs', () => {
  assert.throws(() => planUrbanBlockFurnishings(null), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { maxFeaturesPerFace: 129 }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { excludedFaceIds: [null] }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { roadEdges: null }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { featureKinds: ['unsupported'] }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { reservedFeaturesByFace: null }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([{}]), TypeError);
});
