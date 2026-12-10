import test from 'node:test';
import assert from 'node:assert/strict';
import { planA13GapPlanting } from '../src/world/urban-a13-gap-planting.mjs';
import { assessUrbanA13GapProgramEvidence } from '../scripts/a13-gap-program-evidence.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths } from '../src/world/urban-a13-layout.mjs';
import { prepareUrbanA13MeadowCoverStaticQuery, planUrbanA13MeadowCover } from '../src/world/urban-a13-meadow-cover.mjs';
import { planUrbanA13GroundcoverClusters } from '../src/world/urban-a13-groundcover-clusters.mjs';
import { planUrbanA13GapAmenities } from '../src/world/urban-a13-gap-amenities.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { A13_RESIDUAL_GARDEN_CELL_SIZE, A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
  planUrbanA13ResidualGardenPlan } from '../src/world/urban-a13-residual-gardens.mjs';
import { URBAN_A13_LANDSCAPE_FACE_IDS } from '../src/world/urban-public-surface.mjs';
import { rotatedFootprintCorners } from '../src/world/map-geometry.mjs';
import { blockUrbanA13AuditMaskPolygon, buildUrbanA13AuditMask } from '../src/world/urban-a13-audit-mask.mjs';

function rasterWithRect(minX, minZ, maxX, maxZ, bounds = { minX, minZ, maxX, maxZ }) {
  const columns = Math.round(bounds.maxX - bounds.minX), rows = Math.round(bounds.maxZ - bounds.minZ);
  const open = new Uint8Array(columns * rows);
  for (let z = minZ; z < maxZ; z += 1) for (let x = minX; x < maxX; x += 1)
    open[(z - bounds.minZ) * columns + x - bounds.minX] = 1;
  return { open, columns, rows, bounds, cellSizeM: 1 };
}

function labelsFor(raster) {
  const labels = new Int32Array(raster.open.length); labels.fill(-1);
  const queue = new Int32Array(raster.open.length); let id = 0;
  for (let start = 0; start < raster.open.length; start += 1) {
    if (!raster.open[start] || labels[start] >= 0) continue;
    let head = 0, tail = 0; queue[tail++] = start; labels[start] = id;
    while (head < tail) {
      const index = queue[head++], row = Math.floor(index / raster.columns), column = index % raster.columns;
      for (const next of [column ? index - 1 : -1, column + 1 < raster.columns ? index + 1 : -1,
        row ? index - raster.columns : -1, row + 1 < raster.rows ? index + raster.columns : -1]) {
        if (next >= 0 && raster.open[next] && labels[next] < 0) { labels[next] = id; queue[tail++] = next; }
      }
    }
    id += 1;
  }
  return labels;
}

function bounds(points) {
  return { minX: Math.min(...points.map(point => point[0])), maxX: Math.max(...points.map(point => point[0])),
    minZ: Math.min(...points.map(point => point[1])), maxZ: Math.max(...points.map(point => point[1])) };
}

function intersects(a, b) {
  for (const source of [a, b]) for (let edge = 0; edge < source.length; edge += 1) {
    const p = source[edge], q = source[(edge + 1) % source.length], axis = [-(q[1] - p[1]), q[0] - p[0]];
    const project = polygon => polygon.map(([x, z]) => x * axis[0] + z * axis[1]);
    const pa = project(a), pb = project(b);
    if (Math.max(...pa) <= Math.min(...pb) + 1e-8 || Math.max(...pb) <= Math.min(...pa) + 1e-8) return false;
  }
  return true;
}

function polygonBounds(points) {
  return { minX: Math.min(...points.map(point => point[0])), maxX: Math.max(...points.map(point => point[0])),
    minZ: Math.min(...points.map(point => point[1])), maxZ: Math.max(...points.map(point => point[1])) };
}

function rotatedRectangle(x, z, width, depth, rotation = 0) {
  return rotatedFootprintCorners(x, z, width, depth, rotation).map(point => [point.x, point.z]);
}

function roadCorridors(roads) {
  return roads.flatMap(edge => {
    const points = edge.points ?? [], sidewalkWidth = edge.sidewalk ? 2 * (edge.sidewalkWidthM ?? 2.5) : 0;
    const width = (edge.pavedWidthM ?? 7.6) + sidewalkWidth;
    return points.slice(1).map((point, index) => {
      const a = points[index], dx = point[0] - a[0], dz = point[1] - a[1], length = Math.hypot(dx, dz);
      if (length <= Number.EPSILON) return rotatedRectangle(a[0], a[1], width, width);
      const nx = -dz / length * width / 2, nz = dx / length * width / 2;
      return [[a[0] + nx, a[1] + nz], [point[0] + nx, point[1] + nz],
        [point[0] - nx, point[1] - nz], [a[0] - nx, a[1] - nz]];
    });
  });
}

let exactStaticBase;

function createExactFaceGapFixture(faceId = 'urban-block-7e7b1c8b') {
  if (!exactStaticBase) {
    const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
    const targetFaces = faces.filter(face => URBAN_A13_LANDSCAPE_FACE_IDS.includes(face.id));
    const pathPlans = planUrbanA13AccessPaths(targetFaces, {
      parcels: BUILDING_PARCELS, roadEdges: ROAD_EDGES, groundHeightAt: worldElevation,
      maxFeaturesPerFace: 128, residualAreaPerFeature: 360,
    });
    const features = [...planUrbanBlockFurnishings(faces, {
      parcels: BUILDING_PARCELS, roadEdges: ROAD_EDGES, groundHeightAt: worldElevation,
      includeOccupiedResiduals: true, maxFeaturesPerFace: 128, residualAreaPerFeature: 360,
      pathPlansByFace: pathPlans.pathPlansByFace, reservedFeaturesByFace: pathPlans.reservedFeaturesByFace,
    })];
    exactStaticBase = { faces, targetFaces, pathPlans, features, roadSurfaces: roadCorridors(ROAD_EDGES) };
  }
  const { faces, pathPlans, features } = exactStaticBase;
  const face = exactStaticBase.targetFaces.find(item => item.id === faceId);
  let pathPlan = pathPlans.pathPlansByFace.get(face.id);
  const faceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const plantedSurfaces = faceFeatures.filter(feature => ['landscapeBed', 'gardenIsland', 'raisedBed'].includes(feature.kind))
    .map(feature => feature.footprint);
  const preparedQuery = prepareUrbanA13MeadowCoverStaticQuery(face, { parcels: BUILDING_PARCELS, roadEdges: ROAD_EDGES });
  const meadowQuads = planUrbanA13MeadowCover(face, {
    parcels: BUILDING_PARCELS, pathQuads: pathPlan?.quads ?? [], plantedSurfaces, roadEdges: ROAD_EDGES,
    cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE, preparedStaticQuery: preparedQuery,
    maxCells: 100_000, safetyMode: 'center-sampled',
  });
  const residual = planUrbanA13ResidualGardenPlan(face.id, meadowQuads, {
    existingFeatures: faceFeatures, pathObstacles: pathPlan?.quads ?? [],
    pathNetworkSegments: pathPlan?.networkSegments ?? [],
    additionalObstacles: BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId).map(parcel => {
      const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
      return rotatedRectangle(center[0], center[1], parcel.width ?? parcel.w, parcel.depth ?? parcel.d, parcel.rotation ?? 0);
    }),
    roadEdges: ROAD_EDGES, facePolygon: face.polygon, cellSize: A13_RESIDUAL_GARDEN_CELL_SIZE,
    maxBeds: 2_000, maxOpenAreaM2: A13_RESIDUAL_GARDEN_MAX_OPEN_AREA_M2,
    obstacleClearance: .2, height: .4, seed: face.id,
  });
  const residualFeatures = residual.beds.map(bed => ({ ...bed,
    id: `${face.id}:furnishing:${bed.id.slice(face.id.length + 1)}:landscapeBed`,
    kind: 'landscapeBed', blocksMovement: true, district: face.regionId,
    material: `${face.regionId}-landscapeBed`,
    position: { x: bed.x, y: worldElevation(bed.x, bed.z), z: bed.z },
  }));
  pathPlan = Object.freeze({
    ...pathPlan,
    connectorRoutes: Object.freeze([...(pathPlan?.connectorRoutes ?? []), ...residual.connectorRoutes]),
    networkSegments: Object.freeze([...(pathPlan?.networkSegments ?? []), ...residual.connectorSegments]),
    quads: Object.freeze([...(pathPlan?.quads ?? []), ...residual.connectorQuads]),
  });
  pathPlans.pathPlansByFace.set(face.id, pathPlan);
  features.push(...residualFeatures);
  const groundcoverSites = planUrbanA13GroundcoverClusters(face.id, meadowQuads, {
    existingFeatures: [...faceFeatures, ...residualFeatures, ...(pathPlan?.quads ?? [])],
    maxSites: 400, targetAreaPerSite: 80, seed: face.id,
  });
  const groundcoverFeatures = groundcoverSites.map(site => ({ id: site.id, seed: site.seed, kind: 'flowerCluster',
    footprint: site.renderedFootprint, position: { x: site.x, y: 0, z: site.z }, blocksMovement: false }));
  features.push(...groundcoverFeatures);
  const currentFaceFeatures = features.filter(feature => feature.id.startsWith(`${face.id}:`));
  const faceBounds = polygonBounds(face.polygon);
  const parcelSurfaces = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId).map(parcel => {
    const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
    return rotatedRectangle(center[0], center[1], parcel.width ?? parcel.w, parcel.depth ?? parcel.d, parcel.rotation ?? 0);
  }).filter(polygon => {
    const box = polygonBounds(polygon);
    return box.minX <= faceBounds.maxX && box.maxX >= faceBounds.minX && box.minZ <= faceBounds.maxZ && box.maxZ >= faceBounds.minZ;
  });
  const { roadSurfaces } = exactStaticBase;
  const plantedFootprints = currentFaceFeatures.filter(feature =>
    ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster'].includes(feature.kind)).map(feature => feature.footprint);
  const raster = buildUrbanA13AuditMask(face, {
    cellSizeM: 1, blockingLayers: [parcelSurfaces, pathPlan?.quads ?? [], plantedFootprints, roadSurfaces],
  });
  const amenities = planUrbanA13GapAmenities(face.id, raster, {
    pathSegments: pathPlan?.networkSegments ?? [], existingFeatures: currentFaceFeatures, groundHeightAt: worldElevation,
  });
  const hardFeatures = [...currentFaceFeatures, ...amenities, ...(pathPlan?.quads ?? [])]
    .filter(feature => feature.blocksMovement !== false);
  return { face, raster, features: currentFaceFeatures, amenities, hardFeatures };
}

function assertFootprintInOpenComponent(feature, raster, labels) {
  const box = bounds(feature.footprint), size = raster.cellSizeM;
  const minX = Math.floor((box.minX - raster.bounds.minX) / size);
  const maxX = Math.floor((box.maxX - raster.bounds.minX - 1e-8) / size);
  const minZ = Math.floor((box.minZ - raster.bounds.minZ) / size);
  const maxZ = Math.floor((box.maxZ - raster.bounds.minZ - 1e-8) / size);
  const component = labels[minZ * raster.columns + minX];
  assert.ok(component >= 0);
  for (let z = minZ; z <= maxZ; z += 1) for (let x = minX; x <= maxX; x += 1) {
    const worldX = raster.bounds.minX + x * size, worldZ = raster.bounds.minZ + z * size;
    const cell = [[worldX, worldZ], [worldX + size, worldZ], [worldX + size, worldZ + size], [worldX, worldZ + size]];
    if (!intersects(feature.footprint, cell)) continue;
    assert.equal(raster.open[z * raster.columns + x], 1, 'footprint must avoid closed raster cells');
    assert.equal(labels[z * raster.columns + x], component, 'footprint must remain in its open component');
  }
}

test('micro-gardens raise layered audit coverage over a 588 m² open component', () => {
  const raster = rasterWithRect(0, 0, 28, 21);
  const features = planA13GapPlanting('urban-block-588', raster);
  const beds = features.filter(feature => feature.kind === 'landscapeBed');
  const flowers = features.filter(feature => feature.kind === 'flowerCluster');
  assert.equal(beds.length, flowers.length);
  assert.ok(beds.length >= 2, `at least one paired micro-garden should fit; features=${features.length}`);
  const evidence = assessUrbanA13GapProgramEvidence(raster, {
    plantingFeatures: features,
    minimumLayeredPlantingCoverageRatio: .25,
  });
  assert.ok(evidence.componentsOverThreshold[0].evidence.layeredPlantingCoverageRatio >= .25,
    `expected >=.25 layered coverage, got ${evidence.componentsOverThreshold[0].evidence.layeredPlantingCoverageRatio}`);
  assert.deepEqual(evidence.componentsOverThreshold[0].evidence.plantingLayersNear, ['bed', 'groundcover']);
});

test('marginal coverage scoring spreads micro-gardens across an elongated irregular component', () => {
  const raster = rasterWithRect(0, 0, 180, 60);
  for (let z = 0; z < raster.rows; z += 1) for (let x = 0; x < raster.columns; x += 1) {
    // Elongated open mass with offset notches; the center remains connected.
    if (x < 4 || x > 175 || z < 4 || z > 55
        || (x >= 28 && x <= 42 && z < 15)
        || (x >= 54 && x <= 68 && z > 34)
        || (x >= 78 && x <= 86 && z < 21)) raster.open[z * raster.columns + x] = 0;
  }
  const hardPolygon = [[10, 10], [17, 10], [17, 19], [10, 19]];
  for (let z = 10; z < 19; z += 1) for (let x = 10; x < 17; x += 1) raster.open[z * raster.columns + x] = 0;
  const options = { existingHardFeaturePolygons: [hardPolygon], seed: 'irregular-elongated', maxFeaturesPerFace: 96 };
  const features = planA13GapPlanting('urban-block-irregular', raster, options);
  assert.deepEqual(planA13GapPlanting('urban-block-irregular', raster, options), features);
  assert.ok(features.length >= 4 && features.length <= 96 && features.length % 4 === 0,
    `irregular raster should fit at least one cluster; features=${features.length}`);
  const labels = labelsFor(raster);
  for (const feature of features) {
    assertFootprintInOpenComponent(feature, raster, labels);
    assert.ok(!intersects(feature.footprint, hardPolygon), 'all feature footprints must clear hard polygons');
  }
  const evidence = assessUrbanA13GapProgramEvidence(raster, { plantingFeatures: features });
  const measured = evidence.componentsOverThreshold[0].evidence;
  assert.ok(measured.plantingFeatureCountsNear.bed >= 2);
  assert.ok(measured.plantingFeatureCountsNear.groundcover >= 2);
  assert.ok(measured.layeredPlantingCoverageRatio > 0,
    `irregular component should receive useful layered coverage; got ${measured.layeredPlantingCoverageRatio}`);
  const plantedBeds = features.filter(feature => feature.kind === 'landscapeBed');
  const footprintCenters = plantedBeds.map(feature => feature.position);
  assert.ok(Math.max(...footprintCenters.map(point => point.x)) - Math.min(...footprintCenters.map(point => point.x)) > 40,
    `beds should extend along the elongated component rather than form a single garden group; features=${features.length}, bounds=${JSON.stringify(bounds(footprintCenters.map(point => [point.x, point.z])))}`);
  for (let index = 0; index < features.length; index += 4) {
    const cluster = features.slice(index, index + 4);
    assert.equal(cluster.filter(feature => feature.kind === 'landscapeBed').length, 2);
    assert.equal(cluster.filter(feature => feature.kind === 'flowerCluster').length, 2);
    const positions = cluster.filter(feature => feature.kind === 'landscapeBed').map(feature => feature.position);
    assert.ok(Math.hypot(positions[0].x - positions[1].x, positions[0].z - positions[1].z) >= 3.4 - 1e-8);
    assert.ok(cluster.every(feature => feature.id.startsWith('urban-block-irregular:gap-planting:')));
  }
});

test('gap planting validates raster dimensions and respects the hard feature cap', () => {
  assert.throws(() => planA13GapPlanting('bad', { open: new Uint8Array(2), columns: 2, rows: 2,
    bounds: { minX: 0, minZ: 0, maxX: 2, maxZ: 2 }, cellSizeM: 1 }), TypeError);
  const raster = rasterWithRect(0, 0, 32, 32);
  const features = planA13GapPlanting('cap-test', raster, { maxFeaturesPerFace: 12, clusterAreaM2: 40 });
  assert.ok(features.length <= 12);
  assert.equal(features.length % 4, 0);
});

test('the extracted 7e7b1c8b audit component receives locally useful planting', () => {
  const fixtureStartedAt = performance.now();
  const fixture = createExactFaceGapFixture();
  const fixtureMs = performance.now() - fixtureStartedAt;
  const priorPlanting = fixture.features.filter(feature =>
    ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster', 'tree'].includes(feature.kind));
  const before = assessUrbanA13GapProgramEvidence(fixture.raster, {
    plantingFeatures: priorPlanting,
    amenityFeatures: fixture.amenities.filter(feature => ['bench', 'lamp', 'sculpture', 'fountain'].includes(feature.kind))
      .map(feature => ({ kind: feature.kind, position: [feature.position.x, feature.position.z] })),
  });
  const targetBefore = before.componentsOverThreshold.find(component => component.areaM2 === 588);
  assert.ok(targetBefore, `fixture must reproduce 588 m²; got ${before.componentsOverThreshold
    .map(component => `${component.areaM2}m² @ ${JSON.stringify(component.bounds)}`).join(', ')}`);
  assert.deepEqual(targetBefore.bounds, { minX: 603, maxX: 716, minZ: 1157.1, maxZ: 1232.1 });
  assert.equal(targetBefore.evidence.layeredPlantingCoverageRatio, .024);
  const planningStartedAt = performance.now();
  const added = planA13GapPlanting(fixture.face.id, fixture.raster, {
    existingHardFeaturePolygons: fixture.hardFeatures,
    existingPlantingFeatures: priorPlanting,
    seed: fixture.face.id,
    district: fixture.face.regionId,
    groundHeightAt: worldElevation,
  });
  const plannerMs = performance.now() - planningStartedAt;
  const repeatStartedAt = performance.now();
  const repeatedAdded = planA13GapPlanting(fixture.face.id, fixture.raster, {
    existingHardFeaturePolygons: fixture.hardFeatures,
    existingPlantingFeatures: priorPlanting,
    seed: fixture.face.id,
    district: fixture.face.regionId,
    groundHeightAt: worldElevation,
  });
  const repeatPlannerMs = performance.now() - repeatStartedAt;
  assert.deepEqual(JSON.stringify(repeatedAdded), JSON.stringify(added),
    'exact-mask serialized output must stay deterministic');
  assert.ok(added.length >= 4, 'the target component needs at least one safe micro-garden');
  const after = assessUrbanA13GapProgramEvidence(fixture.raster, {
    plantingFeatures: [...priorPlanting, ...added],
    amenityFeatures: fixture.amenities.filter(feature => ['bench', 'lamp', 'sculpture', 'fountain'].includes(feature.kind))
      .map(feature => ({ kind: feature.kind, position: [feature.position.x, feature.position.z] })),
  });
  const targetAfter = after.componentsOverThreshold.find(component => component.areaM2 >= 500
    && component.bounds.minX === 603 && component.bounds.maxX === 716);
  assert.ok(targetAfter, `target component should remain a single component; got ${after.componentsOverThreshold
    .map(component => `${component.areaM2}m² @ ${JSON.stringify(component.bounds)}`).join(', ')}`);
  assert.ok(targetAfter.evidence.layeredPlantingCoverageRatio >= .25,
    `expected >=.25 exact-mask coverage, got ${targetAfter.evidence.layeredPlantingCoverageRatio}; added=${JSON.stringify(added
      .map(feature => ({ kind: feature.kind, x: +feature.position.x.toFixed(1), z: +feature.position.z.toFixed(1) })))}; counts=${JSON.stringify(targetAfter.evidence.plantingFeatureCountsNear)}`);
  const finalRaster = { ...fixture.raster, open: fixture.raster.open.slice(), labels: fixture.raster.labels.slice() };
  for (const feature of added) blockUrbanA13AuditMaskPolygon(finalRaster, feature.footprint);
  const finalAssessment = assessUrbanA13GapProgramEvidence(finalRaster, {
    plantingFeatures: [...priorPlanting, ...added],
    amenityFeatures: fixture.amenities.filter(feature => ['bench', 'lamp', 'sculpture', 'fountain'].includes(feature.kind))
      .map(feature => ({ kind: feature.kind, position: [feature.position.x, feature.position.z] })),
  });
  const finalTarget = finalAssessment.componentsOverThreshold.find(component => component.areaM2 >= 500
    && component.bounds.minX === 603 && component.bounds.maxX === 716);
  assert.ok(finalTarget, 'new beds must leave the target gap connected and assessable');
  assert.ok(finalTarget.evidence.layeredPlantingCoverageRatio >= .25,
    `blocked-mask target coverage regressed: ${JSON.stringify({ areaM2: finalTarget.areaM2,
      bounds: finalTarget.bounds, coverage: finalTarget.evidence.layeredPlantingCoverageRatio })}`);
  const previouslyCovered = before.componentsOverThreshold.filter(component =>
    component.evidence.layeredPlantingCoverageRatio >= .25);
  for (const previous of previouslyCovered) {
    const stillSupported = finalAssessment.componentsOverThreshold.some(component =>
      component.bounds.maxX > previous.bounds.minX && component.bounds.minX < previous.bounds.maxX
        && component.bounds.maxZ > previous.bounds.minZ && component.bounds.minZ < previous.bounds.maxZ
        && component.evidence.layeredPlantingCoverageRatio >= .25);
    assert.ok(stillSupported, `a previously supported component lost layered evidence: ${JSON.stringify(previous.bounds)}`);
  }
  console.log('exact-gap-regression', JSON.stringify({
    addedFeatures: added.length,
    staticFixtureMs: +fixtureMs.toFixed(1),
    plannerMs: +plannerMs.toFixed(1),
    repeatPlannerMs: +repeatPlannerMs.toFixed(1),
    serializedParity: true,
    preBlockCoverage: targetAfter.evidence.layeredPlantingCoverageRatio,
    postBlockCoverage: finalTarget.evidence.layeredPlantingCoverageRatio,
    postBlockAreaM2: finalTarget.areaM2,
  }));
});

test('four remaining exact A13 planting gaps retain valid bounded placements', () => {
  const targets = [
    { faceId: 'urban-block-7e7b1c8b', area: 103, bounds: { minX: 593, maxX: 623, minZ: 1203.1, maxZ: 1231.1 } },
    { faceId: 'urban-block-b3987242', area: 118, bounds: { minX: 710, maxX: 753, minZ: 915.9, maxZ: 935.9 } },
    { faceId: 'urban-block-ec33d09d', area: 103, bounds: { minX: 708, maxX: 751, minZ: 1392.8, maxZ: 1408.8 } },
    { faceId: 'urban-block-ec33d09d', area: 103, bounds: { minX: 773, maxX: 801, minZ: 1395.8, maxZ: 1418.8 } },
  ];
  const outcomes = [];
  for (const target of targets) {
    const fixture = createExactFaceGapFixture(target.faceId);
    const priorPlanting = fixture.features.filter(feature =>
      ['landscapeBed', 'raisedBed', 'gardenIsland', 'flowerCluster', 'tree'].includes(feature.kind));
    const added = planA13GapPlanting(fixture.face.id, fixture.raster, {
      existingHardFeaturePolygons: fixture.hardFeatures,
      existingPlantingFeatures: priorPlanting,
      seed: fixture.face.id,
      district: fixture.face.regionId,
      groundHeightAt: worldElevation,
    });
    const finalRaster = { ...fixture.raster, open: fixture.raster.open.slice(), labels: fixture.raster.labels.slice() };
    for (const feature of added) blockUrbanA13AuditMaskPolygon(finalRaster, feature.footprint);
    const assessment = assessUrbanA13GapProgramEvidence(finalRaster, {
      plantingFeatures: [...priorPlanting, ...added],
      amenityFeatures: fixture.amenities.filter(feature => ['bench', 'lamp', 'sculpture', 'fountain'].includes(feature.kind))
        .map(feature => ({ kind: feature.kind, position: [feature.position.x, feature.position.z] })),
    });
    const local = assessment.componentsOverThreshold.filter(component =>
      component.bounds.maxX > target.bounds.minX && component.bounds.minX < target.bounds.maxX
        && component.bounds.maxZ > target.bounds.minZ && component.bounds.minZ < target.bounds.maxZ);
    const unplanted = local.filter(component => component.evidence.plantingLayersNear.length < 2
      || component.evidence.layeredPlantingCoverageRatio < .25);
    const labels = labelsFor(fixture.raster);
    for (const feature of added) {
      assertFootprintInOpenComponent(feature, fixture.raster, labels);
      assert.ok(fixture.hardFeatures.every(hard => {
        const hardPolygon = Array.isArray(hard) ? hard : hard.footprint;
        return !hardPolygon || !intersects(feature.footprint, hardPolygon);
      }), `${target.faceId} generated footprint must clear hard features`);
    }
    outcomes.push({ faceId: target.faceId, features: added.length, targetResiduals: local.length,
      unresolved: unplanted.map(component => ({ areaM2: component.areaM2,
        coverage: component.evidence.layeredPlantingCoverageRatio, layers: component.evidence.plantingLayersNear })) });
  }
  console.log('remaining-gap-regression', JSON.stringify(outcomes));
});
