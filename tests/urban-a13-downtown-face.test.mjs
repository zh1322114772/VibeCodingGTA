import { createRoadPavingClipper } from '../src/world/road-paving-clipper.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { rotatedFootprintCorners } from '../src/world/map-geometry.mjs';
import { planUrbanA13FaceLayout } from '../src/world/urban-a13-face-layout.mjs';
import { planUrbanA13AccessPaths, URBAN_A13_LAYOUT_FACE_IDS } from '../src/world/urban-a13-layout.mjs';
import { extractUrbanBlockFaceVariants } from '../src/world/urban-block-faces.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import {
  planUrbanPublicAccessPaths,
  URBAN_A13_LANDSCAPE_FACE_IDS,
} from '../src/world/urban-public-surface.mjs';

const FACE_ID = 'urban-block-cb6773c1';
const faces = extractUrbanBlockFaceVariants(ROAD_EDGES, { parcels: BUILDING_PARCELS });
const face = faces.designedFaces.find(candidate => candidate.id === FACE_ID);
assert.ok(face, `${FACE_ID} remains in the extracted Downtown road graph`);

function polygonBounds(polygon) {
  return {
    minX: Math.min(...polygon.map(([x]) => x)),
    maxX: Math.max(...polygon.map(([x]) => x)),
    minZ: Math.min(...polygon.map(([, z]) => z)),
    maxZ: Math.max(...polygon.map(([, z]) => z)),
  };
}

function boundsOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

function polygonOverlap(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
      const project = points => points.map(point => point[0] * axisX + point[1] * axisZ);
      const firstProjection = project(first), secondProjection = project(second);
      if (Math.max(...firstProjection) < Math.min(...secondProjection) - 1e-8
          || Math.max(...secondProjection) < Math.min(...firstProjection) - 1e-8) return false;
    }
  }
  return true;
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1,
    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz);
}

function segmentDistance(a, b, c, d) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

function roadCorridor(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz],
    [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
}

function assertPathNetworkConnectsToStreet(plan) {
  const key = point => `${point[0].toFixed(2)}:${point[1].toFixed(2)}`;
  const neighbors = new Map();
  for (const segment of plan.networkSegments) {
    const first = key(segment.a), second = key(segment.b);
    neighbors.set(first, [...(neighbors.get(first) ?? []), second]);
    neighbors.set(second, [...(neighbors.get(second) ?? []), first]);
  }
  const accessHubs = new Set(plan.routes.map(route => key(route.hub)));
  const unvisited = new Set(neighbors.keys());
  while (unvisited.size) {
    const root = unvisited.values().next().value, component = new Set([root]), queue = [root];
    unvisited.delete(root);
    for (let head = 0; head < queue.length; head += 1) {
      for (const next of neighbors.get(queue[head]) ?? []) {
        if (component.has(next)) continue;
        component.add(next);
        unvisited.delete(next);
        queue.push(next);
      }
    }
    assert.ok([...accessHubs].some(hub => component.has(hub)),
      'each path component connects to a street access hub');
  }
}

function sharedOptions(pathPlansByFace, reservedFeaturesByFace = new Map()) {
  return {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    groundHeightAt: worldElevation,
    includeOccupiedResiduals: true,
    maxFeaturesPerFace: 128,
    residualAreaPerFeature: 360,
    pathPlansByFace,
    reservedFeaturesByFace,
  };
}

function stableAccessPlan(facesToPlan) {
  const plan = planUrbanA13AccessPaths(facesToPlan, sharedOptions(new Map()));
  return {
    pathPlansByFace: plan.pathPlansByFace,
    reservedFeaturesByFace: plan.reservedFeaturesByFace,
    preservedFeaturesByFace: plan.preservedFeaturesByFace,
  };
}

test('Downtown review face uses the connected A13 layout pipeline without changing existing face plans', () => {
  assert.ok(URBAN_A13_LAYOUT_FACE_IDS.includes(FACE_ID), 'worker A13 face set includes the review face');
  assert.equal(URBAN_A13_LAYOUT_FACE_IDS.length, URBAN_A13_LANDSCAPE_FACE_IDS.length + 1);

  const existingFaces = URBAN_A13_LANDSCAPE_FACE_IDS.map(id =>
    faces.designedFaces.find(candidate => candidate.id === id));
  assert.ok(existingFaces.every(Boolean), 'the existing eight A13 faces still resolve');
  const original = stableAccessPlan(existingFaces);
  const expanded = stableAccessPlan([...existingFaces, face]);
  for (const id of URBAN_A13_LANDSCAPE_FACE_IDS) {
    assert.deepEqual(expanded.pathPlansByFace.get(id), original.pathPlansByFace.get(id),
      `${id} retains byte-identical access and interior paths`);
    assert.deepEqual(expanded.reservedFeaturesByFace.get(id), original.reservedFeaturesByFace.get(id),
      `${id} retains byte-identical reserved planting`);
  }

  const pathPlan = expanded.pathPlansByFace.get(FACE_ID);
  assert.ok(pathPlan, 'the worker now creates the A13 path plan for this face');
  assert.ok(pathPlan.routes.length >= 2, 'pedestrian paths have multiple street access routes');
  assert.ok(pathPlan.networkSegments.length >= 10, 'interior paths form a connected network');
  assertPathNetworkConnectsToStreet(pathPlan);
  for (const route of pathPlan.routes) {
    assert.deepEqual(route.points.at(-1), route.hub, `${route.id} terminates at its accessible hub`);
    const access = face.plan.accessPoints.find(candidate => candidate.roadId === route.roadId);
    assert.ok(access, `${route.id} starts at an authored sidewalk approach`);
    assert.ok(Math.min(...route.points.map(point => Math.hypot(point[0] - access.point[0], point[1] - access.point[1]))) <= 45,
      `${route.id} remains near its sidewalk approach`);
  }

  const reservations = expanded.reservedFeaturesByFace;
  const initialFeatures = [
    ...planUrbanBlockFurnishings([face], sharedOptions(expanded.pathPlansByFace, reservations)),
  ];
  const layout = planUrbanA13FaceLayout(face, pathPlan, initialFeatures);
  const repeated = planUrbanA13FaceLayout(face, pathPlan, initialFeatures);
  assert.deepEqual(layout.pathPlan, repeated.pathPlan, 'complete path and garden output is deterministic');
  assert.deepEqual(layout.addedFeatures, repeated.addedFeatures, 'generated pathside and residual features are deterministic');

  const baselinePath = planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS });
  const baselineFeatures = planUrbanBlockFurnishings([face], sharedOptions(
    new Map([[FACE_ID, baselinePath]]),
  ));
  assert.deepEqual(expanded.preservedFeaturesByFace.get(FACE_ID),
    baselineFeatures.filter(feature => ['tree', 'flowerCluster', 'sculpture'].includes(feature.kind)),
    'the generic tree, flower, and sculpture instances keep their original positions and variants');
  const baselineBeds = baselineFeatures.filter(feature => feature.kind === 'landscapeBed').length;
  const usefulPlantingKinds = new Set(['landscapeBed', 'raisedBed', 'gardenIsland', 'tree', 'flowerCluster']);
  const finalPlanting = layout.faceFeatures.filter(feature => usefulPlantingKinds.has(feature.kind));
  const countKind = (features, kind) => features.filter(feature => feature.kind === kind).length;
  assert.ok(layout.faceFeatures.filter(feature => feature.kind === 'landscapeBed').length > baselineBeds,
    `A13 planting increases beds above the previous ${baselineBeds}`);
  for (const kind of ['tree', 'flowerCluster', 'sculpture']) {
    assert.ok(countKind(layout.faceFeatures, kind) >= countKind(baselineFeatures, kind),
      `the A13 plan preserves the prior ${kind} count`);
  }
  assert.ok(new Set(finalPlanting.map(feature => feature.kind)).size >= 3,
    'the final face combines beds, canopy trees, and low planting');
  assert.ok(finalPlanting.length > baselineFeatures.filter(feature => usefulPlantingKinds.has(feature.kind)).length,
    'useful planting increases over the previous public-face plan');

  const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  assert.equal(digest(layout.pathPlan), digest(repeated.pathPlan));
  assert.equal(digest(layout.addedFeatures), digest(repeated.addedFeatures));
});

test('Downtown A13 paths and planting clear the face roads and building parcels', () => {
  const a13 = stableAccessPlan([face]);
  const pathPlan = a13.pathPlansByFace.get(FACE_ID);
  const initialFeatures = [
    ...planUrbanBlockFurnishings([face], sharedOptions(a13.pathPlansByFace, a13.reservedFeaturesByFace)),
  ];
  const layout = planUrbanA13FaceLayout(face, pathPlan, initialFeatures);
  const finalPlan = layout.pathPlan;
  const faceBounds = polygonBounds(face.polygon);
  const parcelFootprints = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)
    .map(parcel => rotatedFootprintCorners(...parcel.center, parcel.width, parcel.depth, parcel.rotation)
      .map(point => [point.x, point.z]))
    .filter(footprint => boundsOverlap(faceBounds, polygonBounds(footprint)));

  assert.ok(finalPlan.quads.length >= pathPlan.quads.length
      && finalPlan.networkSegments.length >= pathPlan.networkSegments.length,
    'residual planning preserves the initial connected path network');
  assertPathNetworkConnectsToStreet(finalPlan);
  for (const quad of finalPlan.quads) {
    assert.ok(quad.every(point => pointInPolygon(point, face.polygon)), 'path tile stays inside the road-bounded face');
    for (const footprint of parcelFootprints) {
      assert.equal(polygonOverlap(quad, footprint), false, 'paths clear rendered building parcels');
    }
    for (const boundary of face.boundarySegments) for (const road of boundary.roads) {
      for (let index = 0; index < quad.length; index += 1) {
        const clearance = segmentDistance(quad[index], quad[(index + 1) % quad.length], boundary.a, boundary.b);
        assert.ok(clearance >= road.pavedWidthM / 2 + 0.15 - 1e-6,
          `path surface clears ${road.id} carriageway`);
      }
    }
  }

  const planting = layout.faceFeatures
    .filter(feature => feature.footprint && ['landscapeBed', 'raisedBed', 'gardenIsland', 'tree', 'flowerCluster'].includes(feature.kind));
  for (const feature of planting) {
    for (const footprint of parcelFootprints) {
      assert.equal(polygonOverlap(feature.footprint, footprint), false,
        `${feature.kind} planting clears building parcels`);
    }
    for (const quad of finalPlan.quads) {
      assert.equal(polygonOverlap(feature.footprint, quad), false,
        `${feature.kind} planting leaves the connected path clear`);
    }
    for (const boundary of face.boundarySegments) for (const road of boundary.roads) {
      const width = road.pavedWidthM + (road.sidewalk ? 2 * (road.sidewalkWidthM ?? 2.5) : 0);
      assert.equal(polygonOverlap(feature.footprint, roadCorridor(boundary.a, boundary.b, width)), false,
        `${feature.kind} planting clears road and sidewalk geometry on ${road.id}`);
    }
  }
});

test('through roads remove only the intersecting part of paving, even with all corners clear',()=>{
  const road={pavedWidthM:4,points:[[-20,0],[20,0]]};
  const tile=[[-5,-5],[5,-5],[5,5],[-5,5]];
  const clip=createRoadPavingClipper([road]);
  const pieces=clip([tile]);
  assert.equal(pieces.length,2);
  for(const part of pieces){
    assert.equal(part.length,4);
    assert.ok(part.every(([,z])=>z>=2.039)||part.every(([,z])=>z<=-2.039));
  }
  const area=pieces.reduce((sum,part)=>sum+Math.abs(part.reduce((n,[x,z],i)=>
    n+x*part[(i+1)%4][1]-z*part[(i+1)%4][0],0))/2,0);
  assert.ok(Math.abs(area-59.2)<1e-6);
  assert.deepEqual(clip([[[-1,-1],[1,-1],[1,1],[-1,1]]]),[]);
  assert.deepEqual(createRoadPavingClipper([{...road,bridge:true}])([tile]),[tile]);
  assert.deepEqual(clip([tile]),pieces);
});

test('sidewalks crossing a cell boundary keep the usable end when the midpoint is on asphalt',()=>{
  const road={pavedWidthM:8,points:[[64,-30],[64,30]]};
  const clip=createRoadPavingClipper([road]);
  const sidewalk=[[57,1],[57,3],[66,3],[66,1]];
  const [piece,...others]=clip([sidewalk]);
  assert.equal(others.length,0);
  assert.equal(piece.length,4);
  assert.ok(piece.every(([x])=>x<=59.961));
  assert.ok(piece.some(([x])=>Math.abs(x-59.96)<1e-6));
  assert.ok(piece.some(([x])=>x===57));
  const clear=[[72,1],[72,3],[74,3],[74,1]];
  assert.equal(clip([clear])[0],clear);
});
