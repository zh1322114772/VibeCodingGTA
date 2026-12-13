import * as THREE from 'three';
import { appendGardenBed, courtBorders, meadowPlants, gardenFlowerGeometry } from '../src/world/urban-planting.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_HUBS, BUILDING_PARCELS, districtLots, parcelIntersectsRoads } from '../src/world/buildings.mjs';
import { LANDMARKS } from '../src/world/landmarks.mjs';
import { legacyToWorld, ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';
import { worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';
import { streetTreeHeight } from '../src/world/street-trees.mjs';
import { TREE_ARCHETYPES } from '../src/world/vegetation.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';
import { createNeonMileApproachCourtPlan } from '../src/world/neon-mile-approach-court.mjs';
import { createTrafficSignalPlan } from '../src/world/intersection-controls.mjs';
import { retryMissingCourtyardBuilds } from '../src/world/courtyard-build-retry.mjs';
import {
  DOWNTOWN_CIVIC_CENTER,
  DOWNTOWN_CIVIC_EXITS,
  DOWNTOWN_CIVIC_BOUNDARY_RADIUS,
  DOWNTOWN_CIVIC_BUILDING_CLEARANCE,
  DOWNTOWN_CIVIC_PLAZA_RADIUS,
  DOWNTOWN_CIVIC_ROUNDABOUT_ID,
  DOWNTOWN_CIVIC_ROUNDABOUT_POINTS,
  DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS,
  createDowntownCivicPlazaPlan,
  downtownCivicRoundaboutPoint,
} from '../src/world/downtown-civic-plaza.mjs';

function parkPoint(park, x, z) {
  const cosine = Math.cos(park.rotation), sine = Math.sin(park.rotation);
  return { x: park.center[0] + cosine * x + sine * z, z: park.center[1] - sine * x + cosine * z };
}

test('full-detail streamed courtyards retry after cancellation until their stage is built', () => {
  const chunks = [
    { userData: { lodLevel: 'full', fullDetailRequested: true, courtyardBuilt: false, courtyardBuildTarget: null } },
    { userData: { lodLevel: 'full', fullDetailRequested: true, courtyardBuilt: false, courtyardBuildTarget: 'full' } },
    { userData: { lodLevel: 'full', fullDetailRequested: true, courtyardBuilt: true, courtyardBuildTarget: null } },
    { userData: { lodLevel: 'mid', fullDetailRequested: true, courtyardBuilt: false, courtyardBuildTarget: null } },
    { userData: { lodLevel: 'full', fullDetailRequested: false, courtyardBuilt: false, courtyardBuildTarget: null } },
  ];
  const queued = [];
  assert.equal(retryMissingCourtyardBuilds(chunks, group => queued.push(group)), 1);
  assert.deepEqual(queued, [chunks[0]]);
  chunks[0].userData.courtyardBuildTarget = 'full';
  assert.equal(retryMissingCourtyardBuilds(chunks, group => queued.push(group)), 0,
    'a retry target prevents duplicate courtyard jobs');
  assert.throws(() => retryMissingCourtyardBuilds(null, () => {}), /iterable/);
});

function rectangleAxes(rectangle) {
  return [
    [Math.cos(rectangle.rotation), -Math.sin(rectangle.rotation)],
    [Math.sin(rectangle.rotation), Math.cos(rectangle.rotation)],
  ];
}

function rectanglesOverlap(first, second, clearance = 0) {
  const axes = [...rectangleAxes(first), ...rectangleAxes(second)];
  for (const [axisX, axisZ] of axes) {
    const centerDistance = Math.abs((second.x - first.x) * axisX + (second.z - first.z) * axisZ);
    const radius = rectangle => {
      const [widthAxis, depthAxis] = rectangleAxes(rectangle);
      return rectangle.width / 2 * Math.abs(widthAxis[0] * axisX + widthAxis[1] * axisZ)
        + rectangle.depth / 2 * Math.abs(depthAxis[0] * axisX + depthAxis[1] * axisZ);
    };
    if (centerDistance >= radius(first) + radius(second) + clearance) return false;
  }
  return true;
}

function distanceToSegment(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared)) : 0;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

function distanceToRoadCenterline(x, z, road) {
  return Math.min(...road.points.slice(1).map((point, index) => distanceToSegment(
    x, z, ...road.points[index], ...point,
  )));
}

function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const [xi, zi] = polygon[index], [xj, zj] = polygon[previous];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

test('Lantern Garden is a deterministic, connected public space with more than 100 m² of programmed land', () => {
  const park = createNeonMileGardenPlan();
  assert.deepEqual(park, createNeonMileGardenPlan());
  assert.equal(park.id, 'neon-mile-lantern-garden');
  assert.deepEqual(park.center, [1090, -740]);
  assert.ok(Math.hypot(park.renderAnchor[0] - 963.6, park.renderAnchor[1] + 671.9) < 0.02,
    'the streamed courtyard stage is anchored at the visible approach start');
  assert.ok(park.width * park.depth > 100);
  assert.equal(park.trees.length, 12);
  assert.equal(park.beds.length, 10);
  assert.ok(park.beds.every(bed => bed.shrubs.length >= 6 && bed.flowers.length >= 3));
  assert.deepEqual(park.paths.map(path => path.id), [
    'arterial-garden-approach', 'main-promenade', 'garden-loop', 'north-entry', 'south-entry', 'outer-sidewalk',
  ]);
  assert.equal(park.paths[0].role, 'approach');
  assert.equal(park.paths.find(path => path.id === 'outer-sidewalk').role, 'sidewalk');
  assert.ok(park.colliders.some(collider => collider.id === 'fountain'));
  assert.ok(park.gates.length >= 3);
});

test('Lantern Court is a connected, road-clear and parcel-clear public space', () => {
  const court = createNeonMileApproachCourtPlan();
  assert.deepEqual(court, createNeonMileApproachCourtPlan());
  assert.equal(court.id, 'neon-mile-approach-court');
  assert.deepEqual(court.center, [956, -696]);
  assert.equal(court.excludeUrbanFaces, true);
  assert.equal(court.beds.length, 13);
  assert.equal(court.trees.length, 9);
  assert.equal(court.benches.length, 6);
  assert.equal(court.lamps.length, 6);
  assert.equal(court.plaza.radius, 5);
  assert.deepEqual(court.landscapeExtensions, [{ center: [22, -2], width: 8, depth: 14 }]);

  const worldCenter = legacyToWorld(...court.center);
  const plot = {
    x: court.center[0],
    z: court.center[1],
    width: court.width,
    depth: court.depth,
    rotation: court.rotation,
  };
  assert.equal(parcelIntersectsRoads({
    center: [worldCenter.x, worldCenter.z],
    width: plot.width,
    depth: plot.depth,
    rotation: court.rotation,
  }, ROAD_EDGES, 5), false, 'the public-space footprint clears every road corridor');

  for (const parcel of BUILDING_PARCELS) {
    const center = worldToLegacy(...parcel.center);
    assert.equal(rectanglesOverlap(plot, {
      x: center.x + Math.sin(parcel.rotation) * 1.4,
      z: center.z + Math.cos(parcel.rotation) * 1.4,
      width: parcel.width,
      depth: parcel.depth + 2.8,
      rotation: parcel.rotation,
    }, .5), false, `${parcel.id} rendered frontage envelope remains clear of Lantern Court`);
  }
  for (const landmark of LANDMARKS) {
    const center = worldToLegacy(...landmark.center);
    assert.equal(rectanglesOverlap(plot, {
      x: center.x, z: center.z, width: landmark.width,
      depth: landmark.depth, rotation: 0,
    }, .5), false, `${landmark.name} remains clear of Lantern Court`);
  }

  const extension = court.landscapeExtensions[0];
  const extensionScene = parkPoint(court, ...extension.center);
  const extensionPlot = {
    x: extensionScene.x,
    z: extensionScene.z,
    width: extension.width,
    depth: extension.depth,
    rotation: court.rotation,
  };
  for (const parcel of BUILDING_PARCELS) {
    const center = worldToLegacy(...parcel.center);
    assert.equal(rectanglesOverlap(extensionPlot, {
      x: center.x + Math.sin(parcel.rotation) * 1.4,
      z: center.z + Math.cos(parcel.rotation) * 1.4,
      width: parcel.width,
      depth: parcel.depth + 2.8,
      rotation: parcel.rotation,
    }, .5), false, `${parcel.id} rendered frontage envelope clears the approach extension`);
  }
  for (const landmark of LANDMARKS) {
    const center = worldToLegacy(...landmark.center);
    assert.equal(rectanglesOverlap(extensionPlot, {
      x: center.x, z: center.z, width: landmark.width,
      depth: landmark.depth, rotation: 0,
    }, .5), false, `${landmark.name} clears the approach extension`);
  }

  const garden = createNeonMileGardenPlan();
  const approach = garden.paths.find(path => path.id === 'arterial-garden-approach');
  const sidewalkLink = court.paths.find(path => path.id === 'lantern-court-sidewalk-connector');
  const linkEnd = parkPoint(court, ...sidewalkLink.points[1]);
  const routeSegments = approach.points.slice(1).map((point, index) => ({
    a: parkPoint(garden, ...approach.points[index]),
    b: parkPoint(garden, ...point),
  }));
  const distanceToApproach = Math.min(...routeSegments.map(segment => distanceToSegment(
    linkEnd.x, linkEnd.z, segment.a.x, segment.a.z, segment.b.x, segment.b.z,
  )));
  assert.ok(Math.abs(distanceToApproach - sidewalkLink.width / 2) < 0.04,
    'the new walkway meets the existing sidewalk edge without overlapping its pavement');
  assert.ok(Math.hypot(court.paths.find(path => path.id === 'lantern-court-entry').points.at(-1)[0] - 5,
    court.paths.find(path => path.id === 'lantern-court-entry').points.at(-1)[1]) < 0.01,
  'the entry walk reaches the paved fountain plaza');
  const crossPath = court.paths.find(path => path.id === 'lantern-court-approach-cross-path');
  const northPromenade = court.paths.find(path => path.id === 'lantern-court-north-promenade');
  const northGardenLoop = court.paths.find(path => path.id === 'lantern-court-north-garden-loop');
  assert.deepEqual(northPromenade.points[0], crossPath.points.at(-1),
    'the new park walk starts on the existing connected approach path');
  const promenadeEnd = parkPoint(court, ...northPromenade.points.at(-1));
  assert.ok(Math.hypot(promenadeEnd.x - 957, promenadeEnd.z + 655) < .5,
    'the new promenade reaches the previously bare Neon Mile camera sample');
  assert.deepEqual(northGardenLoop.points[0], northPromenade.points.at(-2),
    'the garden loop branches at the promenade junction');
  assert.deepEqual(northGardenLoop.points.at(-1), northPromenade.points.at(-1),
    'the loop reconnects at the reviewed Neon Mile approach endpoint');

  for (const feature of court.colliders) {
    const point = parkPoint(court, feature.x, feature.z);
    const world = legacyToWorld(point.x, point.z);
    const rotation = worldYawToLegacy(court.rotation + (feature.yaw ?? 0));
    assert.equal(parcelIntersectsRoads({
      center: [world.x, world.z],
      width: feature.width,
      depth: feature.depth,
      rotation,
    }, ROAD_EDGES, 0.5), false, `${feature.id} clears every road corridor`);
  }
  const archetypes = new Map(TREE_ARCHETYPES.map(archetype => [archetype.id, archetype]));
  const crownRatios = { palm: .64, round: .56, conifer: .42, desert: .55 };
  for (const tree of court.trees) {
    const archetype = archetypes.get(tree.species);
    const radius = streetTreeHeight(archetype.height, court.regionId, tree.variant)
      * crownRatios[archetype.shape] * .52;
    const scene = parkPoint(court, tree.x, tree.z);
    for (const parcel of BUILDING_PARCELS) {
      const center = worldToLegacy(...parcel.center);
      assert.equal(rectanglesOverlap({
        x: scene.x, z: scene.z, width: radius * 2, depth: radius * 2, rotation: 0,
      }, {
        x: center.x + Math.sin(parcel.rotation) * 1.4,
        z: center.z + Math.cos(parcel.rotation) * 1.4,
        width: parcel.width,
        depth: parcel.depth + 2.8,
        rotation: parcel.rotation,
      }, .5), false, `${tree.species} canopy clears ${parcel.id}`);
    }
    for (const path of court.paths) {
      for (let index = 1; index < path.points.length; index += 1) {
        const a = parkPoint(court, ...path.points[index - 1]);
        const b = parkPoint(court, ...path.points[index]);
        assert.ok(distanceToSegment(scene.x, scene.z, a.x, a.z, b.x, b.z)
          >= radius + path.width / 2 + .2, `${tree.species} canopy clears ${path.id}`);
      }
    }
    const world = legacyToWorld(scene.x, scene.z);
    for (const road of ROAD_EDGES) {
      assert.ok(distanceToRoadCenterline(world.x, world.z, road)
        >= roadHalfWidth(road) + radius + .5, `${tree.species} canopy clears ${road.id}`);
    }
  }
  for (const path of court.paths) {
    for (let index = 1; index < path.points.length; index += 1) {
      const a = path.points[index - 1], b = path.points[index];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const samples = Math.max(1, Math.ceil(length / 0.5));
      for (let sample = 0; sample <= samples; sample += 1) {
        const t = sample / samples;
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[1] + (b[1] - a[1]) * t;
        const scene = parkPoint(court, x, z);
        const world = legacyToWorld(scene.x, scene.z);
        for (const road of ROAD_EDGES) {
          assert.ok(distanceToRoadCenterline(world.x, world.z, road)
            >= roadHalfWidth(road) + path.width / 2 + .2,
          `${path.id} keeps a pedestrian-width road clearance from ${road.id}`);
        }
        for (const collider of court.colliders) {
          const yaw = collider.yaw || 0;
          const dx = x - collider.x, dz = z - collider.z;
          const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
          const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
          assert.ok(Math.abs(localX) >= collider.width / 2 + path.width / 2
            || Math.abs(localZ) >= collider.depth / 2 + path.width / 2,
          `${path.id} clears ${collider.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
  }
});

test('Lantern Garden approach connects the arterial route through its existing signalized junction', () => {
  const park = createNeonMileGardenPlan();
  const approach = park.paths.find(path => path.id === 'arterial-garden-approach');
  const scenePoints = approach.points.map(([x, z]) => parkPoint(park, x, z));
  assert.ok(Math.hypot(scenePoints[0].x - 963.6, scenePoints[0].z + 671.9) < 0.02,
    'the approach reaches the reviewed Neon Mile route endpoint');
  const firstStep = Math.hypot(scenePoints[1].x - scenePoints[0].x, scenePoints[1].z - scenePoints[0].z);
  const firstBearing = Math.atan2(scenePoints[1].x - scenePoints[0].x, scenePoints[1].z - scenePoints[0].z);
  assert.ok(Math.abs(firstStep - 20) < 0.02, 'the camera-aligned lead-in is 20 m long');
  assert.ok(Math.abs(Math.atan2(Math.sin(firstBearing - 2.82), Math.cos(firstBearing - 2.82))) < 0.002,
    'the lead-in matches the capture camera yaw');
  const junctionIndex = scenePoints.findIndex(point => Math.hypot(point.x - 1000, point.z + 700) < 0.02);
  assert.ok(junctionIndex > 1, 'the route curves after its camera-aligned lead-in');
  const junctionScene = scenePoints[junctionIndex];
  assert.ok(Math.hypot(junctionScene.x - 1000, junctionScene.z + 700) < 0.02,
    'the road crossing is at the existing arterial junction');
  assert.ok(Math.hypot(approach.points.at(-1)[0] - 22, approach.points.at(-1)[1] + 24) < 0.02,
    'the approach joins the existing north garden gate');

  const junctionWorld = legacyToWorld(junctionScene.x, junctionScene.z);
  const controls = createTrafficSignalPlan(ROAD_EDGES);
  assert.ok(controls.some(control => Math.hypot(control.x - junctionWorld.x, control.z - junctionWorld.z) < 0.02),
    'the existing road junction is signal controlled');

  const segments = ROAD_EDGES.flatMap(edge => edge.points.slice(1).map((point, index) => {
    const a = worldToLegacy(...edge.points[index]), b = worldToLegacy(...point);
    return { edge, a: [a.x, a.z], b: [b.x, b.z] };
  }));
  let cameraLeadInRoadClearance = Infinity;
  for (let index = 1; index < scenePoints.length; index += 1) {
    const start = scenePoints[index - 1], end = scenePoints[index];
    const length = Math.hypot(end.x - start.x, end.z - start.z);
    const samples = Math.ceil(length / 0.5);
    for (let sample = 0; sample <= samples; sample += 1) {
      const t = sample / samples;
      const x = start.x + (end.x - start.x) * t, z = start.z + (end.z - start.z) * t;
      const localStart = approach.points[index - 1], localEnd = approach.points[index];
      assert.equal(pointInPolygon(
        localStart[0] + (localEnd[0] - localStart[0]) * t,
        localStart[1] + (localEnd[1] - localStart[1]) * t,
        park.outline,
      ), false, 'the arterial approach remains outside the courtyard outline');
      for (const { edge, a, b } of segments) {
        const roadClearance = roadHalfWidth(edge) + approach.width / 2 + 0.2;
        const clearance = distanceToSegment(x, z, ...a, ...b) - roadClearance;
        if (index === 1) cameraLeadInRoadClearance = Math.min(cameraLeadInRoadClearance, clearance);
        if (clearance < 0) {
          assert.ok(Math.hypot(x - junctionScene.x, z - junctionScene.z) <= 32,
            `${edge.id} is crossed only within the controlled junction area (${x.toFixed(1)}, ${z.toFixed(1)})`);
        }
      }
      for (const parcel of BUILDING_PARCELS) {
        const center = worldToLegacy(...parcel.center);
        const buildingX = center.x + Math.sin(parcel.rotation) * 1.4;
        const buildingZ = center.z + Math.cos(parcel.rotation) * 1.4;
        const dx = x - buildingX, dz = z - buildingZ;
        const localX = Math.cos(parcel.rotation) * dx - Math.sin(parcel.rotation) * dz;
        const localZ = Math.sin(parcel.rotation) * dx + Math.cos(parcel.rotation) * dz;
        assert.ok(Math.abs(localX) >= parcel.width / 2 + approach.width / 2 + 0.2
          || Math.abs(localZ) >= (parcel.depth + 2.8) / 2 + approach.width / 2 + 0.2,
        `the approach clears ${parcel.id}`);
      }
      for (const landmark of LANDMARKS) {
        const center = worldToLegacy(...landmark.center);
        assert.ok(Math.abs(x - center.x) >= landmark.width / 2 + approach.width / 2 + 0.2
          || Math.abs(z - center.z) >= landmark.depth / 2 + approach.width / 2 + 0.2,
        `the approach clears ${landmark.name}`);
      }
    }
  }
  assert.ok(cameraLeadInRoadClearance > 0,
    `the camera-aligned lead-in clears every road by ${cameraLeadInRoadClearance.toFixed(2)} m`);

  const cameraBearingTo = (point) => Math.atan2(point.x - scenePoints[0].x, point.z - scenePoints[0].z);
  const viewpointBed = park.beds.find(bed => bed.id === 'approach-bed-viewpoint');
  const bedScene = parkPoint(park, viewpointBed.x, viewpointBed.z);
  assert.ok(Math.abs(Math.atan2(Math.sin(cameraBearingTo(bedScene) - 2.82),
    Math.cos(cameraBearingTo(bedScene) - 2.82))) < 0.6,
  'the near path bed sits inside the capture camera cone');
  const nearTree = park.trees.find(tree => tree.species === 'fan-palm' && tree.z < -120);
  const treeScene = parkPoint(park, nearTree.x, nearTree.z);
  assert.ok(Math.abs(Math.atan2(Math.sin(cameraBearingTo(treeScene) - 2.82),
    Math.cos(cameraBearingTo(treeScene) - 2.82))) < 0.6,
  'the near palm sits inside the capture camera cone');

  const approachTrees = park.trees.filter(tree => tree.z < -40);
  assert.equal(approachTrees.length, 4);
  assert.equal(new Set(approachTrees.map(tree => tree.species)).size, 4,
    'the approach uses varied tree silhouettes');
  const archetypes = new Map(TREE_ARCHETYPES.map(archetype => [archetype.id, archetype]));
  const crownRatios = { palm: .64, round: .56, conifer: .42, desert: .55 };
  for (const tree of approachTrees) {
    const archetype = archetypes.get(tree.species);
    const radius = streetTreeHeight(archetype.height, park.regionId, tree.variant)
      * crownRatios[archetype.shape] * .52;
    const scene = parkPoint(park, tree.x, tree.z);
    for (const path of park.paths) {
      const segmentCount = path.role === 'loop' ? path.points.length : path.points.length - 1;
      for (let index = 0; index < segmentCount; index += 1) {
        const start = parkPoint(park, ...path.points[index]);
        const end = parkPoint(park, ...path.points[(index + 1) % path.points.length]);
        assert.ok(distanceToSegment(scene.x, scene.z, start.x, start.z, end.x, end.z)
          >= radius + path.width / 2 + 0.2, `${tree.species} canopy clears ${path.id}`);
      }
    }
    for (const road of ROAD_EDGES) {
      assert.ok(distanceToRoadCenterline(scene.x, scene.z, road) >= roadHalfWidth(road) + radius + 0.5,
        `${tree.species} canopy clears ${road.id}`);
    }
  }
});

test('the garden fits the open Neon Mile block and its frontage walkway clears road and building footprints', () => {
  const park = createNeonMileGardenPlan();
  const sceneOutline = park.outline.map(([x, z]) => parkPoint(park, x, z));
  const roadSegments = ROAD_EDGES.flatMap(edge => edge.points.slice(1).map((point, index) => {
    const a = worldToLegacy(...edge.points[index]), b = worldToLegacy(...point);
    return { edge, a, b };
  }));

  for (let x = -park.width / 2 + 2; x < park.width / 2; x += 4) {
    for (let z = -park.depth / 2 + 2; z < park.depth / 2; z += 4) {
      const scene = parkPoint(park, x, z);
      for (const { edge, a, b } of roadSegments) {
        assert.ok(distanceToSegment(scene.x, scene.z, a.x, a.z, b.x, b.z)
          > roadHalfWidth(edge) + 0.4, `park surface clears ${edge.id}`);
      }
    }
  }

  const parkRect = { x: park.center[0], z: park.center[1], width: park.width, depth: park.depth, rotation: park.rotation };
  for (const parcel of BUILDING_PARCELS) {
    const center = worldToLegacy(...parcel.center);
    const building = {
      x: center.x + Math.sin(parcel.rotation) * 1.4,
      z: center.z + Math.cos(parcel.rotation) * 1.4,
      width: parcel.width,
      depth: parcel.depth + 2.8,
      rotation: parcel.rotation,
    };
    assert.equal(rectanglesOverlap(parkRect, building, 0.5), false, `${parcel.id} remains clear of the park`);
  }
  for (const landmark of LANDMARKS) {
    const center = worldToLegacy(...landmark.center);
    assert.equal(rectanglesOverlap(parkRect, {
      x: center.x, z: center.z, width: landmark.width, depth: landmark.depth, rotation: 0,
    }, 0.5), false, `${landmark.name} remains clear of the park`);
  }

  const sidewalk = park.paths.find(path => path.id === 'outer-sidewalk');
  assert.ok(sidewalk.points.length >= 2);
  const frontageRoad = ROAD_EDGES.find(edge => edge.id === park.accessRoadId);
  assert.ok(frontageRoad, 'a named public road must front the park walkway');
  for (const [x, z] of sidewalk.points) {
    const scene = parkPoint(park, x, z), raw = legacyToWorld(scene.x, scene.z);
    for (let index = 1; index < frontageRoad.points.length; index += 1) {
      assert.ok(distanceToSegment(raw.x, raw.z, ...frontageRoad.points[index - 1], ...frontageRoad.points[index])
        >= roadHalfWidth(frontageRoad) - 0.05, 'the promenade sidewalk stays outside the road surface');
    }
  }
  assert.ok(sceneOutline.length >= 8);
});

test('the path network preserves a clear walking route from three road gates to the central plaza', () => {
  const park = createNeonMileGardenPlan();
  const primary = park.paths.find(path => path.id === 'main-promenade');
  const width = primary.width;
  assert.ok(width >= 1.4);
  for (const gate of [[22, -24], [22, 0], [22, 24]]) {
    assert.ok(park.gates.some(([x, z]) => Math.hypot(x - gate[0], z - gate[1]) < 0.01));
    assert.ok(park.paths.some(path => path.points.some(([x, z]) => Math.hypot(x - gate[0], z - gate[1]) < 1.6)));
  }
  assert.ok(park.plaza.radius > 6);
  assert.ok(park.fountain.basinRadius < park.plaza.radius);
});

test('every garden path keeps player-width clearance from beds, benches, lamps, fountain, and stone edges', () => {
  const park = createNeonMileGardenPlan();
  for (const path of park.paths) {
    const segmentCount = path.role === 'loop' ? path.points.length : path.points.length - 1;
    for (let index = 0; index < segmentCount; index += 1) {
      const start = path.points[index], end = path.points[(index + 1) % path.points.length];
      const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const samples = Math.max(1, Math.ceil(length / 0.5));
      for (let sample = 0; sample <= samples; sample += 1) {
        const t = sample / samples;
        const x = start[0] + (end[0] - start[0]) * t;
        const z = start[1] + (end[1] - start[1]) * t;
        for (const collider of park.colliders) {
          const yaw = collider.yaw || 0;
          const dx = x - collider.x, dz = z - collider.z;
          const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
          const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
          const clear = Math.abs(localX) >= collider.width / 2 + path.width / 2
            || Math.abs(localZ) >= collider.depth / 2 + path.width / 2;
          assert.ok(clear, `${path.id} overlaps ${collider.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
  }
});

test('Downtown civic road loop keeps regional and local access on distinct roundabout exits', () => {
  const roundabout = ROAD_EDGES.find(edge => edge.id === DOWNTOWN_CIVIC_ROUNDABOUT_ID);
  assert.ok(roundabout);
  assert.deepEqual(roundabout.points, DOWNTOWN_CIVIC_ROUNDABOUT_POINTS);
  assert.deepEqual(roundabout.points[0], roundabout.points.at(-1));
  for (const point of roundabout.points) {
    assert.ok(Math.abs(Math.hypot(point[0] - DOWNTOWN_CIVIC_CENTER[0], point[1] - DOWNTOWN_CIVIC_CENTER[1])
      - DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS) < 0.001);
  }
  assert.throws(() => downtownCivicRoundaboutPoint(-1), RangeError);

  const links = [
    ['palm-heights-downtown', 'end', DOWNTOWN_CIVIC_EXITS.palmHeights],
    ['downtown-neon-mile', 'start', DOWNTOWN_CIVIC_EXITS.neonMile],
    ['downtown-port-truck-route', 'start', DOWNTOWN_CIVIC_EXITS.portAzure],
    ['westbrook-downtown-arterial', 'end', DOWNTOWN_CIVIC_EXITS.westbrook],
    ['local-downtown-city-hall-crescent', 'start', DOWNTOWN_CIVIC_EXITS.cityHall],
    ['local-downtown-market-avenue', 'start', DOWNTOWN_CIVIC_EXITS.marketAvenue],
    ['local-downtown-civic-center-drive', 'start', DOWNTOWN_CIVIC_EXITS.civicCenter],
    ['local-downtown-harbor-market-avenue', 'end', DOWNTOWN_CIVIC_EXITS.harborMarket],
  ];
  for (const [roadId, endpoint, expected] of links) {
    const road = ROAD_EDGES.find(edge => edge.id === roadId);
    assert.ok(road, `${roadId} remains in the shared road graph`);
    assert.deepEqual(endpoint === 'start' ? road.points[0] : road.points.at(-1), expected,
      `${roadId} joins its authored roundabout exit`);
  }
  const waterfront = ROAD_EDGES.find(edge => edge.id === 'local-downtown-waterfront-parkway');
  assert.ok(waterfront.points.some(point => Math.hypot(
    point[0] - DOWNTOWN_CIVIC_EXITS.waterfront[0],
    point[1] - DOWNTOWN_CIVIC_EXITS.waterfront[1],
  ) < 0.001), 'the waterfront collector passes through its named roundabout exit');

  const plaza = createDowntownCivicPlazaPlan();
  for (const road of ROAD_EDGES.filter(edge => (edge.from === 'downtown' || edge.to === 'downtown')
      && edge.id !== DOWNTOWN_CIVIC_ROUNDABOUT_ID)) {
    assert.ok(distanceToRoadCenterline(...DOWNTOWN_CIVIC_CENTER, road)
      >= DOWNTOWN_CIVIC_BOUNDARY_RADIUS + roadHalfWidth(road) + 1,
    `${road.id} stays outside the civic garden boundary`);
  }
});

test('Civic Circle Garden paths and building setbacks keep the central space walkable', () => {
  const park = createDowntownCivicPlazaPlan();
  assert.deepEqual(park, createDowntownCivicPlazaPlan());
  assert.equal(park.regionId, 'downtown');
  assert.equal(park.gates.length, 9);
  assert.ok(park.width * park.depth > 8_000);
  assert.equal(park.plaza.radius, DOWNTOWN_CIVIC_PLAZA_RADIUS);

  for (const [index, gate] of park.gates.entries()) {
    const exit = downtownCivicRoundaboutPoint(gate.roundaboutIndex);
    const expected = [exit[0] - DOWNTOWN_CIVIC_CENTER[0], DOWNTOWN_CIVIC_CENTER[1] - exit[1]];
    assert.ok(Math.hypot(gate.point[0] - expected[0], gate.point[1] - expected[1]) < 0.001);
    const path = park.paths.find(candidate => candidate.id === `civic-entry-${index + 1}`);
    assert.ok(path);
    assert.ok(Math.hypot(path.points.at(-1)[0] - gate.point[0], path.points.at(-1)[1] - gate.point[1]) < 0.001);
    assert.ok(Math.abs(Math.hypot(...path.points[0]) - 34) < 0.001,
      'gate paths join the inner walk ring without crossing beds or the fountain');
  }

  for (const path of park.paths) {
    const segmentCount = path.role === 'loop' ? path.points.length : path.points.length - 1;
    for (let index = 0; index < segmentCount; index += 1) {
      const start = path.points[index], end = path.points[(index + 1) % path.points.length];
      const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const samples = Math.max(1, Math.ceil(length / 0.5));
      for (let sample = 0; sample <= samples; sample += 1) {
        const t = sample / samples;
        const x = start[0] + (end[0] - start[0]) * t;
        const z = start[1] + (end[1] - start[1]) * t;
        for (const collider of park.colliders) {
          const yaw = collider.yaw || 0;
          const dx = x - collider.x, dz = z - collider.z;
          const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
          const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
          const clear = Math.abs(localX) >= collider.width / 2 + path.width / 2
            || Math.abs(localZ) >= collider.depth / 2 + path.width / 2;
          assert.ok(clear, `${path.id} overlaps ${collider.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
  }

  const downtown = BUILDING_PARCELS.filter(parcel => parcel.hub === 'downtown');
  assert.ok(downtown.length > 0);
  for (const parcel of downtown) {
    const footprintRadius = Math.hypot(parcel.width, parcel.depth) / 2;
    assert.ok(Math.hypot(parcel.center[0] - DOWNTOWN_CIVIC_CENTER[0], parcel.center[1] - DOWNTOWN_CIVIC_CENTER[1])
      >= DOWNTOWN_CIVIC_BOUNDARY_RADIUS + DOWNTOWN_CIVIC_BUILDING_CLEARANCE + footprintRadius,
    `${parcel.id} clears the plaza footprint buffer`);
  }

  const downtownHub = BUILDING_HUBS.find(hub => hub.id === 'downtown');
  const frontage = districtLots(downtownHub).filter(lot => lot.roadId === DOWNTOWN_CIVIC_ROUNDABOUT_ID);
  assert.ok(frontage.length > 0, 'the roundabout has exterior building frontage');
  for (const lot of frontage) {
    const outwardDot = (lot.roadAnchor[0] - DOWNTOWN_CIVIC_CENTER[0]) * lot.offsetNormal[0]
      + (lot.roadAnchor[1] - DOWNTOWN_CIVIC_CENTER[1]) * lot.offsetNormal[1];
    assert.ok(outwardDot > 0 && Math.hypot(lot.x - DOWNTOWN_CIVIC_CENTER[0], lot.z - DOWNTOWN_CIVIC_CENTER[1]) > DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS,
      `${lot.source} faces the outside of the civic island`);
  }
});

test('Civic Circle Garden has deterministic layered planting between its existing walk rings', () => {
  const park = createDowntownCivicPlazaPlan();
  assert.deepEqual(park, createDowntownCivicPlazaPlan());
  assert.equal(park.beds.length, 24, 'sixteen added layered beds occupy the inner and middle garden bands');
  assert.equal(park.trees.length, 32, 'sixteen added shade trees fill the inner side of the existing tree ring');
  assert.ok(park.beds.reduce((count, bed) => count + bed.shrubs.length, 0) >= 192);
  assert.ok(park.beds.reduce((count, bed) => count + bed.flowers.length, 0) >= 96);

  const bedRadii = park.beds.map(bed => Math.hypot(bed.x, bed.z));
  assert.equal(bedRadii.filter(radius => Math.abs(radius - 12) < .001).length, 8);
  assert.equal(bedRadii.filter(radius => Math.abs(radius - 22) < .001).length, 8);
  assert.equal(bedRadii.filter(radius => Math.abs(radius - 27) < .001).length, 8);
  const addedTrees = park.trees.filter(tree => Math.hypot(tree.x, tree.z) < 34);
  assert.equal(addedTrees.length, 16);
  assert.ok(addedTrees.every(tree => Math.abs(Math.hypot(tree.x, tree.z) - 29.2) < .001),
    'the added shade ring stays just inside the 34 m public walk ring');

  const archetypes = new Map(TREE_ARCHETYPES.map(archetype => [archetype.id, archetype]));
  const crownRatios = { palm: .64, round: .56, conifer: .42, desert: .55 };
  for (const tree of addedTrees) {
    const archetype = archetypes.get(tree.species);
    const radius = streetTreeHeight(archetype.height, park.regionId, tree.variant)
      * crownRatios[archetype.shape] * .52;
    assert.ok(Math.hypot(tree.x, tree.z) + radius < DOWNTOWN_CIVIC_BOUNDARY_RADIUS,
      `${tree.species} canopy remains inside the civic garden boundary`);
    for (const path of park.paths) {
      const segmentCount = path.role === 'loop' ? path.points.length : path.points.length - 1;
      let clearance = Infinity;
      for (let index = 0; index < segmentCount; index += 1) {
        const start = path.points[index], end = path.points[(index + 1) % path.points.length];
        clearance = Math.min(clearance, distanceToSegment(tree.x, tree.z, ...start, ...end));
      }
      assert.ok(clearance >= radius + path.width / 2 + .2,
        `${tree.species} canopy clears ${path.id} by at least 0.2 m`);
    }
    const scene = parkPoint(park, tree.x, tree.z), world = legacyToWorld(scene.x, scene.z);
    for (const road of ROAD_EDGES) {
      assert.ok(distanceToRoadCenterline(world.x, world.z, road) >= roadHalfWidth(road) + radius + .5,
        `${tree.species} canopy clears ${road.id}`);
    }
  }
});

test('park furnishings and boundaries stay outside every paved road corridor', () => {
  for (const park of [createDowntownCivicPlazaPlan(), createNeonMileGardenPlan()]) {
    for (const feature of park.colliders) {
      const point = parkPoint(park, feature.x, feature.z);
      const world = legacyToWorld(point.x, point.z);
      const rotation = worldYawToLegacy(park.rotation + (feature.yaw ?? 0));
      assert.equal(parcelIntersectsRoads({
        center: [world.x, world.z],
        width: feature.width,
        depth: feature.depth,
        rotation,
      }, ROAD_EDGES, .5), false, `${park.id}-${feature.id} must clear the road lanes`);
    }
  }
});

import { createRoadCorridorIndex, isRoadCorridorClear } from '../src/world/road-surface.mjs';

test('Lantern Court ground planting clears paths, paving, benches and trees without new collisions',()=>{
  const park=createNeonMileApproachCourtPlan(), index=createRoadCorridorIndex(ROAD_EDGES);
  const clear=(x,z,r)=>{
    const p=parkPoint(park,x,z), w=legacyToWorld(p.x,p.z);
    return isRoadCorridorClear(ROAD_EDGES,w.x,w.z,r,index);
  };
  const plants=courtBorders(park,clear);
  assert.deepEqual(courtBorders(park,clear),plants);
  assert.ok(plants.length>50 && plants.some(p=>p.grass) && plants.some(p=>!p.grass));
  assert.ok(plants.some(p=>p.z>25),'north loop receives planting');
  assert.equal(courtBorders(park,()=>false).length,0);
  for(const p of plants){
    assert.ok(clear(p.x,p.z,.55));
    for(const path of park.paths)for(let i=1;i<path.points.length;i++)
      assert.ok(distanceToSegment(p.x,p.z,...path.points[i-1],...path.points[i])>=path.width/2+.55);
    for(const tree of park.trees)assert.ok(Math.hypot(p.x-tree.x,p.z-tree.z)>1);
    for(const bench of park.benches)assert.ok(Math.hypot(p.x-bench.x,p.z-bench.z)>1.1);
  }
});

test('meadow clusters stay inside merged cells and preserve open breaks',()=>{
  const quad={points:[[-6,-6],[6,-6],[6,6],[-6,6]]};
  const plants=meadowPlants(quad);
  assert.deepEqual(plants,meadowPlants(quad));
  assert.ok(plants.length>5 && plants.length<72);
  for(const p of plants){
    assert.ok(Math.abs(p.x)<5.5 && Math.abs(p.z)<5.5);
    assert.ok(p.scale>0 && p.scale<.5);
  }
});

test('courtyard flowers retain vertex colours and fit the planned clearance',()=>{
  const geometry=gardenFlowerGeometry(THREE);
  const {position,color,normal}=geometry.attributes;
  assert.equal(position.count,color.count);
  assert.equal(position.count,normal.count);
  for(let i=0;i<position.count;i++){
    assert.ok(Math.hypot(position.getX(i),position.getZ(i))*.22*1.6 < .55);
    assert.ok(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))>.99);
  }
  geometry.dispose();
});

test('merged raised beds have outward walls and upward rims and soil for either winding',()=>{
  const walls={positions:[],indices:[]},soil={positions:[],indices:[]};
  const ring=[{x:1,z:1},{x:-1,z:1},{x:-1,z:-1},{x:1,z:-1}];
  for(const points of [ring,ring.slice().reverse()]){
    appendGardenBed(walls,soil,{x:0,z:0},points,.5,(x,z)=>.04*x+.08*z);
  }
  for(const data of [walls,soil]){
    for(let i=0;i<data.indices.length;i+=3){
      const [a,b,c]=data.indices.slice(i,i+3).map(j=>new THREE.Vector3().fromArray(data.positions,j*3));
      const n=THREE.Triangle.getNormal(a,b,c,new THREE.Vector3());
      if(data===soil || Math.floor(i/6)%3===1)assert.ok(n.y>.98);
      else assert.ok((a.x*n.x+a.z*n.z)*(Math.floor(i/6)%3===0?1:-1)>.7);
    }
  }
});
