import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import './save-system.test.mjs';
import { WORLD_GRID, chunkAddress } from '../src/world/grid.mjs';
import { LEGACY_WORLD_BOUNDS, REGIONS, ROAD_EDGES, WORLD_MANIFEST, hasRenderableWorldTerrain, isLegacyGroundWorldArea, isWorldLand, isWorldRoad, legacyToWorld, sampledLandAreaKm2, worldElevation, worldToLegacy } from '../src/world/manifest.mjs';
import { connectedRegionIds, roadLengthMeters } from '../src/world/roads.mjs';
import { BUILDING_PARCELS, generateBuildingParcels, getDevelopedAreaKm2, parcelFootprintsOverlap, parcelStructureIntersectsRoads, roofSilhouetteAllowance, sampleDevelopedAreaKm2 } from '../src/world/buildings.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';
import { DESTINATIONS, generateDestinations } from '../src/world/destinations.mjs';
import { FLOWER_ARCHETYPES, SHRUB_ARCHETYPES, TREE_ARCHETYPES, TREES, REGIONAL_FOREST_TREES, generateFlowerClusters, generateGroundCover, generateGroundCoverAsync, generateTrees } from '../src/world/vegetation.mjs';
import { generateForestFloorLogs } from '../src/world/forest-floor.mjs';
import { FOREST_CLEARINGS, forestStandAt } from '../src/world/forest-biomes.mjs';
import { forestUnderstoryScaleAt, groundCoverPlantAt, groundCoverPlantCount, packGroundCoverByChunk } from '../src/world/ground-cover-payload.mjs';
import { WORLD_RENDER_CELL_SIZE_METERS, worldRenderCellKey } from '../src/world/render-cells.mjs';
import { createGroundCoverWorkerPayload } from '../src/world/ground-cover-worker.mjs';
import { getNextRouteInstruction, planDirectRoute, planRegionalRoute } from '../src/world/routing.mjs';
import { LANDMARKS, LANDMARK_STYLES } from '../src/world/landmarks.mjs';
import { clampInteriorPoint, interiorLocalPoint, interiorWorldPoint, isAtInteriorDoor, nearestInteriorEntrance, PUBLIC_INTERIORS } from '../src/world/interiors.mjs';
import { resolveCameraObstruction } from '../src/systems/camera-collision.mjs';
import { AIRCRAFT_FLIGHT, stepAircraftAltitude } from '../src/systems/aircraft-flight.mjs';
import { ON_FOOT_SPEEDS, getOnFootSpeed } from '../src/gameplay/on-foot-movement.mjs';
import { findSafeVehiclePosition } from '../src/gameplay/vehicle-recovery.mjs';
import { engineVehiclePerformance, getVehicleClass, nextVehicleClass, roadVehiclePerformance, stepRoadVehicle, vehicleHalfExtents, VEHICLE_CLASSES } from '../src/gameplay/vehicle-classes.mjs';
import { generateParkedVehicleSites } from '../src/gameplay/parked-vehicle-sites.mjs';
import { getVehicleBodyStyle, VEHICLE_BODY_STYLES } from '../src/gameplay/vehicle-body-styles.mjs';
import { findNearestStoppedTrafficVehicle, matchingParkedSource, transferStoppedTrafficVehicle } from '../src/gameplay/vehicle-ownership.mjs';

test('world manifest versions the current shared road plan', () => {
  assert.equal(WORLD_MANIFEST.id, 'neon-coast-expanded');
  assert.equal(WORLD_MANIFEST.version, 2);
});

test('saved parked-source identity requires the original site location', () => {
  const sites = [{ id: 'parked-001', x: 10, z: 20 }];
  assert.equal(matchingParkedSource({ owner: 'parked-fleet', sourceId: 'parked-001', sourceSite: { x: 10, z: 20 } }, sites), sites[0]);
  assert.equal(matchingParkedSource({ owner: 'parked-fleet', sourceId: 'parked-001', sourceSite: { x: 200, z: 20 } }, sites), null);
  assert.equal(matchingParkedSource({ owner: 'parked-fleet', sourceId: 'parked-001' }, sites), null);
  assert.equal(matchingParkedSource({ owner: 'npc-traffic', sourceId: 'parked-001', sourceSite: { x: 10, z: 20 } }, sites), null);
});

test('parked vehicle fleet contains 150 spaced, off-road sites across the region graph', () => {
  const sites = generateParkedVehicleSites({
    regions: REGIONS,
    roads: ROAD_EDGES,
    worldToLocal: worldToLegacy,
    isLand: (x, z) => {
      const local = worldToLegacy(x, z), core = local.x >= -620 && local.x <= 620 && local.z >= -260 && local.z <= 860;
      return core || isWorldLand(x, z);
    },
    isRoad: isWorldRoad,
  });
  assert.equal(sites.length, 150);
  assert.equal(new Set(sites.map(site => site.id)).size, 150);
  assert.equal(new Set(sites.map(site => site.regionId)).size, REGIONS.length);
  for (const site of sites) {
    const world = legacyToWorld(site.x, site.z);
    assert.ok(isWorldLand(world.x, world.z) || (site.x >= -620 && site.x <= 620 && site.z >= -260 && site.z <= 860));
    assert.equal(isWorldRoad(world.x, world.z), false);
    assert.ok(VEHICLE_CLASSES.some(vehicle => vehicle.id === site.classId));
  }
  assert.ok(sites.every((site, i) => sites.slice(0, i).every(other => Math.hypot(site.x - other.x, site.z - other.z) >= 24)));
});

test('road vehicle roster defines six distinct visual and handling classes', () => {
  assert.deepEqual(VEHICLE_CLASSES.map(vehicle => vehicle.id), ['compact', 'sedan', 'sports', 'suv', 'pickup', 'delivery-van']);
  assert.equal(new Set(VEHICLE_CLASSES.map(vehicle => vehicle.paint)).size, VEHICLE_CLASSES.length);
  assert.equal(new Set(VEHICLE_CLASSES.map(vehicle => vehicle.wheelbase)).size, VEHICLE_CLASSES.length);
  assert.equal(new Set(VEHICLE_CLASSES.map(vehicle => vehicle.massKg)).size, VEHICLE_CLASSES.length);
  assert.equal(new Set(VEHICLE_CLASSES.map(vehicle => `${vehicle.audio.waveform}:${vehicle.audio.baseFrequency}`)).size, VEHICLE_CLASSES.length);
  assert.equal(getVehicleClass('unknown').id, 'compact');
  assert.equal(nextVehicleClass('sedan').id, 'sports');
  assert.equal(nextVehicleClass('delivery-van').id, 'compact');
});

test('each road vehicle class has a distinct reusable body silhouette', () => {
  assert.deepEqual(Object.keys(VEHICLE_BODY_STYLES), ['compact', 'sedan', 'sports', 'suv', 'pickup', 'delivery-van']);
  assert.equal(new Set(Object.values(VEHICLE_BODY_STYLES).map(style => JSON.stringify(style))).size, 6);
  assert.equal(getVehicleBodyStyle('unknown'), VEHICLE_BODY_STYLES.sedan);
  assert.ok(VEHICLE_BODY_STYLES.pickup.extras.length >= 3);
  assert.ok(VEHICLE_BODY_STYLES['delivery-van'].cabin[1] > VEHICLE_BODY_STYLES.sports.cabin[1]);
});

test('only a reachable, fully stopped detailed NPC car can transfer to the player', () => {
  const near = { id: 'near', g: { position: { x: 2, z: 0 } }, stopped: true, currentSpeed: 0 };
  const moving = { id: 'moving', g: { position: { x: 1, z: 0 } }, stopped: false, currentSpeed: 4 };
  const proxy = { id: 'proxy', g: { position: { x: .5, z: 0 } }, stopped: true, currentSpeed: 0, proxyIndex: 0 };
  const traffic = [near, moving, proxy];
  assert.equal(findNearestStoppedTrafficVehicle(traffic, 0, 0), near);
  assert.equal(findNearestStoppedTrafficVehicle([moving, proxy], 0, 0), null);
  assert.equal(transferStoppedTrafficVehicle(near, traffic), true);
  assert.equal(near.owner, 'player');
  assert.deepEqual(traffic, [moving, proxy]);
  assert.equal(transferStoppedTrafficVehicle(near, traffic), false);
});

test('vehicle class profiles produce distinct acceleration, braking, steering and speed limits', () => {
  const compact = getVehicleClass('compact'), sports = getVehicleClass('sports'), van = getVehicleClass('delivery-van');
  const compactSpeed = stepRoadVehicle(0, { accelerating: true }, 1, compact).speed;
  const sportsSpeed = stepRoadVehicle(0, { accelerating: true }, 1, sports).speed;
  const vanSpeed = stepRoadVehicle(0, { accelerating: true }, 1, van).speed;
  assert.ok(sportsSpeed > compactSpeed && compactSpeed > vanSpeed);
  assert.equal(stepRoadVehicle(0, { reverse: true }, 10, van).speed, -van.reverseSpeed);
  assert.ok(stepRoadVehicle(12, { braking: true }, .5, sports).speed < stepRoadVehicle(12, { braking: true }, .5, van).speed);
  assert.equal(stepRoadVehicle(0, { steer: 1 }, 1, sports).yawDelta, 0, 'a stationary car turns its front wheels without spinning in place');
  assert.ok(stepRoadVehicle(5, { steer: 1 }, .1, sports).yawDelta > 0, 'left steering changes heading while rolling forward');
  assert.ok(stepRoadVehicle(20, { steer: 1 }, 1, sports).yawDelta > stepRoadVehicle(20, { steer: 1 }, 1, van).yawDelta);
  assert.ok(stepRoadVehicle(60, { accelerating: true }, 1, sports).speed <= sports.topSpeed);
  assert.deepEqual(roadVehiclePerformance(100), { acceleration: 1, topSpeed: 1 });
  assert.ok(roadVehiclePerformance(50).acceleration < roadVehiclePerformance(100).acceleration);
  assert.ok(roadVehiclePerformance(50).topSpeed < roadVehiclePerformance(100).topSpeed);
  assert.ok(stepRoadVehicle(0, { accelerating: true }, 1, sports, 50).speed < stepRoadVehicle(0, { accelerating: true }, 1, sports, 100).speed);
  assert.ok(vehicleHalfExtents(sports, Math.PI / 4).x > vehicleHalfExtents(sports, 0).x);
});

test('aircraft and boat engine performance degrades with condition and clamps invalid health', () => {
  for (const type of ['plane', 'boat']) {
    assert.deepEqual(engineVehiclePerformance(100, type), { acceleration: 1, topSpeed: 1 });
    const worn = engineVehiclePerformance(50, type);
    assert.ok(worn.acceleration < 1 && worn.acceleration > engineVehiclePerformance(0, type).acceleration);
    assert.ok(worn.topSpeed < 1 && worn.topSpeed > engineVehiclePerformance(0, type).topSpeed);
    assert.deepEqual(engineVehiclePerformance(-20, type), engineVehiclePerformance(0, type));
    assert.deepEqual(engineVehiclePerformance(140, type), engineVehiclePerformance(100, type));
  }
  assert.equal(engineVehiclePerformance(0, 'plane').acceleration, .35);
  assert.equal(engineVehiclePerformance(0, 'boat').topSpeed, .65);
});

test('on-foot walk, run and sprint use separate tuned speeds with sprint priority', () => {
  assert.deepEqual(ON_FOOT_SPEEDS, { walk: 4, run: 6.5, sprint: 9 });
  assert.equal(getOnFootSpeed({ hasInput: false, running: true, sprinting: true }), 0);
  assert.equal(getOnFootSpeed({ hasInput: true }), 4);
  assert.equal(getOnFootSpeed({ hasInput: true, running: true }), 6.5);
  assert.equal(getOnFootSpeed({ hasInput: true, running: true, sprinting: true }), 9);
});

test('camera arm retracts before crossing terrain or a nearby building', () => {
  const anchor = { x: 0, y: 1.25, z: 0 };
  const desired = { x: 0, y: 4.74, z: 8.4 };
  const flatGround = () => 0;
  const clear = resolveCameraObstruction(anchor, desired, flatGround);
  assert.equal(clear.hit, null);
  assert.equal(clear.fraction, 1);
  assert.deepEqual([clear.x, clear.y, clear.z], [desired.x, desired.y, desired.z]);

  const wall = resolveCameraObstruction(anchor, desired, flatGround, [
    { x: 0, z: 4, w: 5, d: 1, h: 4, y: 0 },
  ]);
  assert.equal(wall.hit, 'building');
  assert.ok(wall.fraction > 0 && wall.fraction < 0.5);
  assert.ok(wall.z < 3.5);

  const hill = resolveCameraObstruction(anchor, desired, (_x, z) => z * 0.6);
  assert.equal(hill.hit, 'terrain');
  assert.ok(hill.fraction > 0 && hill.fraction < 1);
  assert.ok(hill.y >= hill.z * 0.6 + 0.42);
});

test('vehicle recovery selects the nearest clear road point with vehicle-sized clearance', () => {
  const road = (x, z) => Math.abs(z - 10) < 2;
  const blocked = [{ x: 0, z: 10, w: 5, d: 5 }];
  const point = findSafeVehiclePosition(0, 0, {
    isWalkable: () => true,
    isOnRoad: road,
    buildings: blocked,
  });
  assert.ok(point);
  assert.ok(Math.abs(point.z - 10) < 2);
  assert.ok(Math.abs(point.x) >= 4.9 || Math.abs(point.z - 10) >= 6.5);
  assert.ok(Math.hypot(point.x, point.z) < 15);
});

test('vehicle recovery rejects unsafe roads and traffic-blocked candidates', () => {
  const noRoad = findSafeVehiclePosition(0, 0, {
    isWalkable: () => true,
    isOnRoad: () => false,
  });
  assert.equal(noRoad, null);

  const trafficBlocked = findSafeVehiclePosition(0, 0, {
    isWalkable: () => true,
    isOnRoad: (x, z) => Math.abs(z) < 1,
    traffic: [{ x: 0, z: 0 }],
    searchRadius: 2,
  });
  assert.equal(trafficBlocked, null);
});

test('vehicle recovery moves off a clear but obstructive current position', () => {
  const point = findSafeVehiclePosition(0, 0, {
    isWalkable: () => true,
    isOnRoad: () => true,
    minDistanceMeters: 6,
    searchRadius: 10,
  });
  assert.ok(point);
  assert.ok(Math.hypot(point.x, point.z) >= 6);
  assert.ok(Math.hypot(point.x, point.z) <= 8);
});

test('vehicle recovery can require an inset road corridor instead of the road edge', () => {
  const point = findSafeVehiclePosition(0, 8, {
    isWalkable: () => true,
    isOnRoad: (_x, z) => Math.abs(z) <= 5,
    minDistanceMeters: 6,
    searchRadius: 12,
  });
  assert.ok(point);
  assert.ok(Math.abs(point.z) <= 5);
  assert.ok(Math.hypot(point.x, point.z - 8) >= 6);
});

test('world grid target is a 40 by 40 array of 250 metre chunks', () => {
  assert.equal(WORLD_GRID.columns, 40);
  assert.equal(WORLD_GRID.rows, 40);
  assert.equal(WORLD_GRID.chunkSize, 250);
  assert.equal(WORLD_GRID.columns * WORLD_GRID.chunkSize, WORLD_GRID.maxX - WORLD_GRID.minX);
  assert.equal(WORLD_GRID.rows * WORLD_GRID.chunkSize, WORLD_GRID.maxZ - WORLD_GRID.minZ);
});

test('chunk addresses cover the full envelope, including maximum edges', () => {
  assert.deepEqual(
    [chunkAddress(-5000, -5000).column, chunkAddress(-5000, -5000).row],
    [0, 0],
  );
  assert.deepEqual(
    [chunkAddress(5000, 5000).column, chunkAddress(5000, 5000).row],
    [39, 39],
  );
  assert.deepEqual(
    [chunkAddress(0, 0).column, chunkAddress(0, 0).row],
    [20, 20],
  );
  assert.equal(chunkAddress(-5000.01, 0), null);
  assert.equal(chunkAddress(0, 5000.01), null);
  assert.equal(chunkAddress(Number.NaN, 0), null);
});

test('chunk identity and generation seed remain stable for the same world cell', () => {
  assert.deepEqual(chunkAddress(1375, -2125), chunkAddress(1375, -2125));
  assert.notEqual(chunkAddress(1375, -2125).id, chunkAddress(1375, -1875).id);
  assert.notEqual(chunkAddress(1375, -2125, 1).seed, chunkAddress(1375, -2125, 2).seed);
});

test('world origin transform preserves local metre scale and round-trips old coordinates', () => {
  assert.deepEqual(legacyToWorld(0, 0), { x: 1000, z: 1300 });
  for (const [x, z] of [[-620, -260], [4, 120], [510, 742], [-300, 925]]) {
    const roundTrip = worldToLegacy(...Object.values(legacyToWorld(x, z)));
    assert.ok(Math.abs(roundTrip.x - x) < 1e-9);
    assert.ok(Math.abs(roundTrip.z - z) < 1e-9);
  }
  assert.equal(WORLD_MANIFEST.envelope.maxX - WORLD_MANIFEST.envelope.minX, 10_000);
  assert.deepEqual(LEGACY_WORLD_BOUNDS, { minX: -6000, maxX: 4000, minZ: -3700, maxZ: 6300 });
});

test('expanded-city roads receive a terrain mesh outside the legacy ground plane', () => {
  assert.equal(isLegacyGroundWorldArea(1000, 1300), true);
  assert.equal(hasRenderableWorldTerrain(1000, 1300), false);
  assert.equal(isWorldLand(1770, 1800), true);
  assert.equal(isLegacyGroundWorldArea(1770, 1800), false);
  assert.equal(hasRenderableWorldTerrain(1770, 1800), true);
});

test('all fourteen regional entries are on land and the sampled land target clears 60 km2', () => {
  assert.equal(REGIONS.length, 14);
  assert.ok(REGIONS.every(({ entry: [x, z] }) => isWorldLand(x, z)));
  assert.equal(sampledLandAreaKm2(100), 85.78);
});

test('regional road graph connects every region and its centerlines are physically traversable', () => {
  assert.equal(connectedRegionIds().size, REGIONS.length);
  assert.ok(roadLengthMeters() >= 180_000);
  const centerlineKey = points => {
    const forward = points.map(([x, z]) => `${x},${z}`).join(';');
    const reverse = points.slice().reverse().map(([x, z]) => `${x},${z}`).join(';');
    return forward < reverse ? forward : reverse;
  };
  assert.equal(new Set(ROAD_EDGES.map(({ id }) => id)).size, ROAD_EDGES.length);
  assert.equal(new Set(ROAD_EDGES.map(({ points }) => centerlineKey(points))).size, ROAD_EDGES.length);
  for (const regionId of new Set(ROAD_EDGES.filter(edge => edge.kind === 'local').map(edge => edge.from))) {
    const hub = REGIONS.find(region => region.id === regionId);
    assert.ok(hub && isWorldRoad(...hub.entry), `${regionId} local streets must join at its accessible regional entry`);
  }
  for (const edge of ROAD_EDGES) {
    for (let segment = 1; segment < edge.points.length; segment += 1) {
      const [ax, az] = edge.points[segment - 1];
      const [bx, bz] = edge.points[segment];
      const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 50);
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        if (edge.kind === 'local') assert.ok(isWorldLand(x, z), `${edge.id} must remain on land`);
        assert.ok(isWorldLand(x, z) || isWorldRoad(x, z), `${edge.id} crosses impassable water near sample ${i}/${steps}`);
      }
    }
  }
});

test('Northern Range elevation rises above 850 metres', () => {
  assert.ok(worldElevation(120, -3500) >= 850);
});

test('aircraft flight envelope clears sampled regional terrain with margin', () => {
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  let maximumTerrain = 0;
  for (let z = minZ; z <= maxZ; z += 200) for (let x = minX; x <= maxX; x += 200) maximumTerrain = Math.max(maximumTerrain, worldElevation(x, z));
  assert.ok(AIRCRAFT_FLIGHT.maximumAltitudeMeters >= maximumTerrain + 100, `aircraft ceiling ${AIRCRAFT_FLIGHT.maximumAltitudeMeters} m must clear sampled peak ${maximumTerrain} m`);
  assert.equal(stepAircraftAltitude(1095, 1, { lifting: true, descending: false, throttle: true, braking: false, speed: 30 }), AIRCRAFT_FLIGHT.maximumAltitudeMeters);
  assert.equal(stepAircraftAltitude(0, 1, { lifting: true, descending: false, throttle: true, braking: false, speed: 20 }), AIRCRAFT_FLIGHT.climbRateMetersPerSecond);
  assert.equal(stepAircraftAltitude(20, 1, { lifting: false, descending: true, throttle: true, braking: false, speed: 20 }), 11);
});

test('seeded regional parcels and detached-house parts exceed the footprint target and avoid roads and water', () => {
  assert.ok(BUILDING_PARCELS.length >= 3000);
  assert.equal(new Set(BUILDING_PARCELS.map(({ id }) => id)).size, BUILDING_PARCELS.length);
  assert.deepEqual(generateBuildingParcels(), BUILDING_PARCELS);
  assert.deepEqual(generateBuildingParcels(WORLD_MANIFEST.seed, { useRoadIndex: false }), BUILDING_PARCELS,
    'indexed road-clearance checks preserve every canonical parcel record and its order');
  assert.ok(BUILDING_PARCELS.every(parcel => {
    const [x, z] = parcel.center;
    const road = ROAD_EDGES.find(edge => parcel.id.startsWith(`parcel-v2-${edge.id}-`));
    const roadBuffer = ['downtown', 'neon-mile'].includes(parcel.hub)
      ? parcel.depth / 2 + roadHalfWidth(road) + 0.5
      : Math.max(18, Math.max(parcel.width, parcel.depth) / 2 + 8);
    return isWorldLand(x, z) && !isWorldRoad(x, z, roadBuffer) && !parcelStructureIntersectsRoads(parcel);
  }));
  const occupiedCells = new Map();
  for (const parcel of BUILDING_PARCELS) {
    const [x, z] = parcel.center;
    const cellX = Math.floor(x / 50);
    const cellZ = Math.floor(z / 50);
    const neighborRange = 2;
    for (let dz = -neighborRange; dz <= neighborRange; dz += 1) {
      for (let dx = -neighborRange; dx <= neighborRange; dx += 1) {
        const neighbors = occupiedCells.get(`${cellX + dx},${cellZ + dz}`) ?? [];
        assert.ok(neighbors.every(other => !parcelFootprintsOverlap(parcel, other)), `${parcel.id} overlaps another parcel`);
      }
    }
    const key = `${cellX},${cellZ}`;
    const cell = occupiedCells.get(key) ?? [];
    cell.push({ x, z, center: [x, z], width: parcel.width, depth: parcel.depth, rotation: parcel.rotation });
    occupiedCells.set(key, cell);
  }
});

test('named regional destinations use unique land coordinates on the shared road graph', () => {
  assert.equal(DESTINATIONS.length, 60);
  assert.deepEqual(generateDestinations(), DESTINATIONS);
  assert.equal(new Set(DESTINATIONS.map(destination => destination.id)).size, DESTINATIONS.length);
  assert.equal(new Set(DESTINATIONS.map(destination => destination.name)).size, DESTINATIONS.length);
  assert.equal(new Set(DESTINATIONS.map(destination => destination.regionId)).size, REGIONS.length);
  for (const destination of DESTINATIONS) {
    const [x, z] = destination.center;
    assert.ok(isWorldLand(x, z), `${destination.name} must be on land`);
    assert.ok(isWorldRoad(x, z, 2), `${destination.name} must touch a traversable road`);
  }
});

test('regional route planner connects the player region to every named destination', () => {
  const roadIds = new Set(ROAD_EDGES.map(edge => edge.id));
  const downtownEntry = REGIONS.find(region => region.id === 'downtown').entry;
  for (const destination of DESTINATIONS) {
    const route = planRegionalRoute({ x: downtownEntry[0], z: downtownEntry[1] }, destination);
    assert.ok(route, `${destination.name} must have a route from Downtown`);
    assert.equal(route.destinationRegion, destination.regionId);
    assert.ok(route.distanceMeters >= 0);
    assert.ok(route.points.length >= 1);
    assert.ok(route.edgeIds.every(id => roadIds.has(id)));
    assert.ok(route.offRoadMeters < 1, `${destination.name} endpoints should connect to nearby road centerlines`);
    const roadPoints = route.points.slice(1, -1);
    for (let i = 1; i < roadPoints.length; i += 1) {
      const [x1, z1] = roadPoints[i - 1];
      const [x2, z2] = roadPoints[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 25));
      for (let step = 0; step <= steps; step += 1) {
        const t = step / steps;
        assert.ok(isWorldRoad(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 3), `${destination.name} route should follow road geometry`);
      }
    }
  }
});

test('regional GPS route follows connected arterial and local road centerlines', () => {
  const destination = DESTINATIONS.find(item => item.name === 'West Cape Fishing Village');
  const origin = legacyToWorld(4, 120);
  const route = planRegionalRoute(origin, destination);
  assert.ok(route);
  const westbrookStreets = ROAD_EDGES.filter(edge => edge.id.startsWith('local-westbrook-'));
  assert.ok(westbrookStreets.length > 0);
  for (const street of westbrookStreets) {
    const [x, z] = street.points[1];
    const streetRoute = planRegionalRoute({ x, z }, destination);
    assert.ok(streetRoute && streetRoute.originAccessMeters < 1, `${street.id} must connect to regional routes`);
  }
  assert.ok(route.offRoadMeters < 25, 'only a short connector should lead from the spawn to the road');
  const roadPoints = route.points.slice(1, -1);
  for (let i = 1; i < roadPoints.length; i += 1) {
    const [x1, z1] = roadPoints[i - 1];
    const [x2, z2] = roadPoints[i];
    const distance = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(1, Math.ceil(distance / 10));
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      assert.ok(isWorldRoad(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 3), 'each GPS segment should follow mapped road geometry');
    }
  }
});

test('bridge GPS keeps an 8 metre road-edge vehicle inside the drivable corridor', () => {
  const origin = legacyToWorld(2333.73, -1914);
  const destination = DESTINATIONS.find(item => item.name === 'Starfish Light');
  const route = planRegionalRoute(origin, destination);
  assert.ok(route);
  assert.ok(route.originAccessMeters > 7.6 && route.originAccessMeters < 8.1);
  assert.equal(route.originAccessToleranceMeters, 7.6);
  assert.equal(getNextRouteInstruction(route).type, 'join-road');
  assert.ok(isWorldRoad(...route.points[1], 0.25), 'the join target should be on the bridge centerline');
});

test('GPS keeps a stable road snap while approaching a nearby parallel road', () => {
  const roads = [
    { id: 'road-a', points: [[0, 0], [100, 0]] },
    { id: 'road-b', points: [[0, 10], [100, 10]] },
    { id: 'connector', points: [[100, 0], [100, 10]] },
  ];
  const regions = [{ id: 'test-region', entry: [0, 0] }];
  const destination = { regionId: 'test-region', center: [90, 0] };
  const first = planRegionalRoute({ x: 10, z: 4.8 }, destination, roads, regions);
  assert.equal(first.originRoadId, 'road-a');

  const slightDrift = planRegionalRoute({ x: 10, z: 5.2 }, destination, roads, regions, {
    preferredOriginRoadId: first.originRoadId,
  });
  assert.equal(slightDrift.originRoadId, 'road-a', 'minor position changes should not flip the join road');

  const clearDeparture = planRegionalRoute({ x: 10, z: 7.1 }, destination, roads, regions, {
    preferredOriginRoadId: first.originRoadId,
  });
  assert.equal(clearDeparture.originRoadId, 'road-b', 'a clearly closer road should still trigger rerouting');
});

test('GPS next-step guidance reports road access, left/right turns and arrival', () => {
  const base = { distanceMeters: 1000, originAccessMeters: 0 };
  assert.deepEqual(getNextRouteInstruction({ ...base, originAccessMeters: 18, points: [[0, 0], [0, 18], [0, 100], [-100, 100]] }), { type: 'join-road', distanceMeters: 18 });
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[0, 0], [0, 100], [-100, 100], [-100, 300]] }), { type: 'left', distanceMeters: 100, turnDegrees: 90 });
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[0, 0], [0, 100], [100, 100], [100, 300]] }), { type: 'right', distanceMeters: 100, turnDegrees: 90 });
  assert.deepEqual(getNextRouteInstruction({ ...base, distanceMeters: 20, points: [[0, 0], [0, 20]] }), { type: 'arrive', distanceMeters: 20 });
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[0, 0], [0, 100], [0, 300]] }), { type: 'continue', distanceMeters: 1000 });
});

test('vehicle GPS guidance aligns heading toward road access and the route before distant turns', () => {
  const base = { distanceMeters: 1000, originAccessMeters: 20, origin: [0, 0] };
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[20, 0], [20, 100], [120, 100]] }, 0), { type: 'join-road', distanceMeters: 20, turnType: 'right', turnDegrees: 90, nextTurnType: 'left', nextTurnDistanceMeters: 20 });
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[-20, 0], [-20, 100], [80, 100]] }, 0), { type: 'join-road', distanceMeters: 20, turnType: 'left', turnDegrees: 90, nextTurnType: 'right', nextTurnDistanceMeters: 20 });
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[0, 0], [0, 20], [100, 20]] }, -Math.PI / 2), { type: 'join-road', distanceMeters: 20, turnType: 'left', turnDegrees: 90, nextTurnType: 'right', nextTurnDistanceMeters: 20 });
  assert.deepEqual(getNextRouteInstruction({ ...base, points: [[0, 0], [0, 20], [100, 20]] }, 0), { type: 'join-road', distanceMeters: 20, nextTurnType: 'right', nextTurnDistanceMeters: 20 });
  assert.deepEqual(getNextRouteInstruction({ distanceMeters: 500, originAccessMeters: 4.4, origin: [0, 0], points: [[0, 0], [0, 4.4], [100, 4.4]] }, 0), { type: 'align', distanceMeters: 0, turnType: 'right', turnDegrees: 90 });
  assert.deepEqual(getNextRouteInstruction({ distanceMeters: 500, originAccessMeters: 4.6, origin: [0, 0], points: [[0, 0], [0, 4.6], [100, 4.6]] }, 0), { type: 'join-road', distanceMeters: 4.6, nextTurnType: 'right', nextTurnDistanceMeters: 4.6 });
  assert.deepEqual(getNextRouteInstruction({ distanceMeters: 500, originAccessMeters: 7.5, originAccessToleranceMeters: 7.6, origin: [0, 0], points: [[0, 0], [0, 7.5], [100, 7.5]] }, 0), { type: 'align', distanceMeters: 0, turnType: 'right', turnDegrees: 90 });
  assert.deepEqual(getNextRouteInstruction({ distanceMeters: 500, originAccessMeters: 7.7, originAccessToleranceMeters: 7.6, origin: [0, 0], points: [[0, 0], [0, 7.7], [100, 7.7]] }, 0), { type: 'join-road', distanceMeters: 7.7, nextTurnType: 'right', nextTurnDistanceMeters: 7.7 });
  assert.deepEqual(getNextRouteInstruction({ distanceMeters: 500, originAccessMeters: 0.27, origin: [0, 0], points: [[0, 0], [0, 0.27], [100, 0.27]] }, 0), { type: 'align', distanceMeters: 0, turnType: 'right', turnDegrees: 90 });
  const onRoad = { distanceMeters: 500, originAccessMeters: 0, origin: [0, 0], points: [[0, 0], [100, 0], [100, 100]] };
  assert.deepEqual(getNextRouteInstruction(onRoad, 0), { type: 'align', distanceMeters: 0, turnType: 'right', turnDegrees: 90 });
  assert.deepEqual(getNextRouteInstruction(onRoad, -Math.PI / 2), { type: 'left', distanceMeters: 100, turnDegrees: 90 });
});

test('air and boat navigation use direct-line distance instead of the road graph', () => {
  const route = planDirectRoute({ x: 0, z: 0 }, { regionId: 'west-cape', center: [3000, 4000] });
  assert.equal(route.distanceMeters, 5000);
  assert.deepEqual(route.edgeIds, []);
  assert.equal(route.guidanceMode, 'direct');
  assert.deepEqual(route.points, [[0, 0], [3000, 4000]]);
  assert.deepEqual(getNextRouteInstruction(route), { type: 'direct', distanceMeters: 5000 });
});

test('authored regional landmarks are unique, all-region, road-clear and parcel-clear', () => {
  assert.equal(LANDMARKS.length, 25);
  assert.equal(new Set(LANDMARKS.map(landmark => landmark.id)).size, 25);
  assert.equal(new Set(LANDMARKS.map(landmark => landmark.name)).size, 25);
  assert.equal(new Set(LANDMARKS.map(landmark => landmark.regionId)).size, REGIONS.length);
  assert.ok(LANDMARKS.every(landmark => LANDMARK_STYLES.includes(landmark.style)));
  for (let i = 0; i < LANDMARKS.length; i += 1) {
    const landmark = LANDMARKS[i];
    const [x, z] = landmark.center;
    assert.ok(isWorldLand(x, z), `${landmark.name} must be on land`);
    assert.ok(!isWorldRoad(x, z, Math.hypot(landmark.width, landmark.depth) / 2 + 8), `${landmark.name} must clear roads`);
    assert.ok(BUILDING_PARCELS.every(parcel => Math.abs(x - parcel.center[0]) >= (landmark.width + parcel.width) / 2 + 4 || Math.abs(z - parcel.center[1]) >= (landmark.depth + parcel.depth) / 2 + 4), `${landmark.name} must clear building parcels`);
    assert.ok(LANDMARKS.slice(i + 1).every(other => Math.abs(x - other.center[0]) >= (landmark.width + other.width) / 2 + 8 || Math.abs(z - other.center[1]) >= (landmark.depth + other.depth) / 2 + 8), `${landmark.name} must not overlap another landmark`);
  }
  const farmstand = LANDMARKS.find(landmark => landmark.name === 'Golden Valley Farmstand');
  const orchardHouse = LANDMARKS.find(landmark => landmark.name === 'Orchard House');
  assert.deepEqual([farmstand.width, farmstand.depth, farmstand.height], [18, 13, 7]);
  assert.equal(orchardHouse.style, 'barn');
  assert.deepEqual([orchardHouse.width, orchardHouse.depth, orchardHouse.height], [25, 19, 10]);
});

test('developed hub land clears the 12 square kilometre target after a road-area allowance', () => {
  const area = sampleDevelopedAreaKm2(25);
  assert.equal(area.samplingStepMeters, 25);
  assert.ok(area.developedLandKm2 >= 12);
  assert.ok(area.routableRoadKm2 > 0);
  assert.ok(area.nonRoadLandKm2 >= 12);
  assert.ok(area.nonRoadLandKm2 <= area.developedLandKm2);
});

test('debug developed-area metric is memoized and preserves its canonical sample', () => {
  const area = getDevelopedAreaKm2();
  assert.deepEqual(area, {
    samplingStepMeters: 25,
    developedLandKm2: 20.13375,
    // The separated Westbrook arterial approaches occupy two more 25 m samples.
    routableRoadKm2: 1.1075,
    nonRoadLandKm2: 20.13375 - 1.1075,
  });
  assert.strictEqual(getDevelopedAreaKm2(), area);
});

test('seeded vegetation includes all tree archetypes and four variants with valid spacing', () => {
  assert.equal(TREES.length, 65_578);
  assert.equal(createHash('sha256').update(JSON.stringify(TREES)).digest('hex'),
    '1411dcf980b08ee6f8612d7ac914ead937be1036d3a741feee89a16ed44ced87',
    'the seeded tree population includes connected mountain-slope forest while retaining road clearance');
  assert.equal(TREE_ARCHETYPES.length, 12);
  assert.ok(TREES.filter(tree => tree.regionId === 'pinewood'
    && tree.center[0] >= 1300 && tree.center[0] <= 2800
    && tree.center[1] >= -3500 && tree.center[1] <= -2000).length >= 12_000,
  'Pinewood needs a continuous dense forest stand rather than uniformly scattered trees');
  const forestPlotCount = (regionId, x, z, halfSize = 100) => TREES.filter(tree =>
    tree.regionId === regionId
      && Math.abs(tree.center[0] - x) <= halfSize
      && Math.abs(tree.center[1] - z) <= halfSize).length;
  for (const plot of [
    { regionId: 'pinewood', x: 2350, z: -3200 },
    { regionId: 'northern-range', x: 250, z: -3800 },
    { regionId: 'pinewood', x: 1300, z: -3300 },
  ]) {
    const treesInPlot = forestPlotCount(plot.regionId, plot.x, plot.z);
    assert.ok(treesInPlot >= 400 && treesInPlot <= 1000,
      `${plot.regionId} forest interior should average one tree per 40–100 m² in its 200 m square plot; got ${treesInPlot}`);
  }
  const mountainCanopy = REGIONAL_FOREST_TREES.filter(tree => tree.regionId === 'northern-range');
  assert.ok(mountainCanopy.length >= 17_000,
    'Northern Range lower slopes should carry connected forest stands instead of scattered trees');
  const pinewoodConnector = REGIONAL_FOREST_TREES.filter(tree => tree.regionId === 'pinewood'
    && tree.center[0] >= 920 && tree.center[0] <= 1660
    && tree.center[1] >= -4250 && tree.center[1] <= -2675);
  assert.ok(pinewoodConnector.length >= 6_000,
    'the Pinewood connector should close the eastern forest transition into the mountain slopes');
  assert.ok(pinewoodConnector.every(tree => tree.elevation <= 730
    && !isWorldRoad(...tree.center, 18)),
  'connector trees should stop at the treeline and leave road approaches clear');
  const northernChunkCounts = new Map();
  for (const tree of TREES.filter(item => item.regionId === 'northern-range')) {
    northernChunkCounts.set(tree.chunk, (northernChunkCounts.get(tree.chunk) ?? 0) + 1);
  }
  assert.ok(Math.max(...northernChunkCounts.values()) <= 900,
    'the denser Northern Range canopy remains bounded within streamed 250 m chunks');
  assert.deepEqual(generateTrees(WORLD_MANIFEST.seed, 100), TREES.slice(0, 100));
  assert.notDeepEqual(generateTrees(WORLD_MANIFEST.seed + 1, 100), TREES.slice(0, 100));
  for (const archetype of TREE_ARCHETYPES) {
    const species = TREES.filter(tree => tree.species === archetype.id);
    assert.ok(species.length > 0, `${archetype.id} must be placed`);
    assert.equal(new Set(species.map(tree => tree.variant)).size, 4, `${archetype.id} must use four variants`);
  }
  const treeCells = new Map();
  const parcelCells = new Map();
  for (const parcel of BUILDING_PARCELS) {
    const [x, z] = parcel.center;
    const key = `${Math.floor(x / 50)},${Math.floor(z / 50)}`;
    const cell = parcelCells.get(key) ?? [];
    cell.push(parcel);
    parcelCells.set(key, cell);
  }
  for (const tree of TREES) {
    const [x, z] = tree.center;
    assert.ok(isWorldLand(x, z), `${tree.id} must be on land`);
    assert.ok(!isWorldRoad(x, z, 12), `${tree.id} must avoid road corridors`);
    const local = worldToLegacy(x, z);
    assert.ok(!(local.x >= -810 && local.x <= 810 && local.z >= -1000 && local.z <= 1030), `${tree.id} must avoid the legacy city core`);
    const parcelCellX = Math.floor(x / 50);
    const parcelCellZ = Math.floor(z / 50);
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const nearbyParcels = parcelCells.get(`${parcelCellX + dx},${parcelCellZ + dz}`) ?? [];
        assert.ok(nearbyParcels.every(parcel => Math.abs(x - parcel.center[0]) >= Math.max(parcel.width, parcel.depth) / 2 + 7 || Math.abs(z - parcel.center[1]) >= Math.max(parcel.width, parcel.depth) / 2 + 7), `${tree.id} overlaps a building parcel`);
      }
    }
    const cellX = Math.floor(x / 20);
    const cellZ = Math.floor(z / 20);
    const minimumTreeSpacing = tree.species === 'orchard' ? 8.5
      : tree.regionId === 'pinewood' ? 6.1
        : tree.regionId === 'northern-range' ? 6.6 : 12;
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const neighbors = treeCells.get(`${cellX + dx},${cellZ + dz}`) ?? [];
        assert.ok(neighbors.every(other => Math.hypot(x - other.x, z - other.z) >= minimumTreeSpacing), `${tree.id} overlaps another tree`);
      }
    }
    const key = `${cellX},${cellZ}`;
    const cell = treeCells.get(key) ?? [];
    cell.push({ x, z });
    treeCells.set(key, cell);
  }
});

test('seeded forest floor logs stay in stands, off roads, and out of clearings', () => {
  const logs = generateForestFloorLogs();
  assert.equal(forestStandAt(2000, -2800), null,
    'the forest road hub should retain a small, intentional meadow clearing');
  assert.equal(forestStandAt(2060, -2800)?.id, 'pinewood-core',
    'Pinewood canopy should resume near the edge instead of leaving a large vacant clearing');
  assert.ok(logs.length >= 1_200, `authored stands should carry visible fallen timber; got ${logs.length}`);
  assert.deepEqual(generateForestFloorLogs(), logs, 'forest logs must stay deterministic across chunk rebuilds');
  assert.equal(new Set(logs.map(log => log.id)).size, logs.length);
  assert.equal(new Set(logs.map(log => `${log.center[0].toFixed(6)},${log.center[1].toFixed(6)}`)).size, logs.length,
    'overlapping authored stands must not double-place logs');
  for (const log of logs) {
    assert.ok(forestStandAt(...log.center), `${log.id} must stay within a forest stand and outside a clearing`);
    assert.ok(isWorldLand(...log.center), `${log.id} must stay on land`);
    assert.ok(!isWorldRoad(...log.center, 7), `${log.id} must stay out of road corridors`);
    assert.ok(log.length >= 2.1 && log.length <= 4.3);
    assert.ok(log.radius >= 0.13 && log.radius <= 0.22);
    assert.ok(!FOREST_CLEARINGS.some(clear => ((log.center[0] - clear.x) / clear.rx) ** 2 + ((log.center[1] - clear.z) / clear.rz) ** 2 < 1));
  }
});

test('ground cover meets shrub and flower-cluster targets with eight archetypes and exclusion masks', () => {
  const SHRUBS = generateGroundCover(WORLD_MANIFEST.seed ^ 0x51a7, 60_000, 'shrub', 10, 5);
  const FLOWER_CLUSTERS = generateFlowerClusters();
  assert.equal(SHRUBS.length, 60_000);
  assert.equal(FLOWER_CLUSTERS.length, 180_000);
  assert.equal(SHRUB_ARCHETYPES.length, 8);
  assert.equal(FLOWER_ARCHETYPES.length, 8);
  assert.equal(new Set(SHRUBS.map(plant => plant.id)).size, SHRUBS.length);
  assert.equal(new Set(FLOWER_CLUSTERS.map(plant => plant.id)).size, FLOWER_CLUSTERS.length);
  assert.deepEqual(new Set(SHRUBS.map(plant => plant.archetype)), new Set(SHRUB_ARCHETYPES));
  assert.deepEqual(new Set(FLOWER_CLUSTERS.map(plant => plant.archetype)), new Set(FLOWER_ARCHETYPES));
  const pinewoodShrubs = SHRUBS.filter(plant => plant.regionId === 'pinewood');
  const valleyShrubs = SHRUBS.filter(plant => plant.regionId === 'golden-valley');
  const valleyHedgerows = valleyShrubs.filter(plant => plant.archetype === 'hedge');
  const pinewoodFlowers = FLOWER_CLUSTERS.filter(plant => plant.regionId === 'pinewood');
  const valleyFlowers = FLOWER_CLUSTERS.filter(plant => plant.regionId === 'golden-valley');
  assert.ok(pinewoodShrubs.length >= 18_000, 'Pinewood needs understory vegetation to fill forest floors');
  assert.ok(valleyShrubs.length >= 7_000, 'Golden Valley needs hedges and grasses around its fields');
  assert.ok(valleyHedgerows.length >= 7_000, 'Golden Valley needs visible hedgerows along field boundaries');
  const alignedHedgerows = valleyHedgerows.filter(({ center: [x, z] }) => {
    const xLine = Math.abs((x + 3000) - Math.round((x + 3000) / 180) * 180);
    const zLine = Math.abs((z + 400) - Math.round((z + 400) / 140) * 140);
    return Math.min(xLine, zLine) < 18;
  });
  assert.ok(alignedHedgerows.length / valleyHedgerows.length > 0.8,
    'most farm hedges should follow the warped field boundaries');
  assert.ok(pinewoodFlowers.length >= 45_000, 'Pinewood needs natural meadow and woodland flowers');
  assert.ok(valleyFlowers.length >= 32_000, 'Golden Valley needs field-edge flowers and meadow cover');
  assert.equal(forestUnderstoryScaleAt(2350, -3200, 'shrub'), 1.5, 'forest shrubs should be visible from player height');
  assert.equal(forestUnderstoryScaleAt(2350, -3200, 'flower'), 2.2, 'forest flower clumps should read at street level');
  assert.equal(forestUnderstoryScaleAt(2000, -2800, 'shrub'), 1, 'the authored clearing keeps meadow-scale plants');
  assert.equal(forestUnderstoryScaleAt(1200, -3200, 'flower'), 2.2,
    'the Northern Range to Pinewood connector should carry forest-scale understory');
  assert.ok(pinewoodShrubs.every(plant => ['flowering-shrub', 'ornamental-grass', 'fern', 'vine'].includes(plant.archetype)),
    'Pinewood understory must use forest species instead of desert or tropical plants');
  assert.ok(valleyShrubs.every(plant => ['hedge', 'ornamental-grass', 'flowering-shrub', 'vine'].includes(plant.archetype)),
    'Golden Valley ground cover must use field and hedgerow species');
  assert.ok(pinewoodFlowers.every(plant => ['daisies', 'purple-clusters', 'yellow-wildflowers', 'white-blossoms', 'mixed-meadow'].includes(plant.archetype)),
    'Pinewood flowers must use woodland and meadow species');
  assert.ok(valleyFlowers.every(plant => ['daisies', 'red-blooms', 'yellow-wildflowers', 'white-blossoms', 'mixed-meadow'].includes(plant.archetype)),
    'Golden Valley flowers must use field and meadow species');
  const parcelCells = new Map();
  for (const parcel of BUILDING_PARCELS) {
    const [x, z] = parcel.center;
    const key = `${Math.floor(x / 50)},${Math.floor(z / 50)}`;
    const cell = parcelCells.get(key) ?? [];
    cell.push(parcel);
    parcelCells.set(key, cell);
  }
  for (const plant of [...SHRUBS, ...FLOWER_CLUSTERS]) {
    const [x, z] = plant.center;
    assert.ok(isWorldLand(x, z), `${plant.id} must be on land`);
    assert.ok(!isWorldRoad(x, z, plant.type === 'shrub' ? 10 : 7), `${plant.id} must avoid roads`);
    const local = worldToLegacy(x, z);
    assert.ok(!(local.x >= -810 && local.x <= 810 && local.z >= -1000 && local.z <= 1030), `${plant.id} must avoid the legacy city core`);
    const cellX = Math.floor(x / 50);
    const cellZ = Math.floor(z / 50);
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const nearby = parcelCells.get(`${cellX + dx},${cellZ + dz}`) ?? [];
        assert.ok(nearby.every(parcel => Math.abs(x - parcel.center[0]) >= Math.max(parcel.width, parcel.depth) / 2 + 4 || Math.abs(z - parcel.center[1]) >= Math.max(parcel.width, parcel.depth) / 2 + 4), `${plant.id} overlaps a building`);
      }
    }
  }
});

test('ground-cover worker payload preserves deterministic chunk placements in transferable buffers', () => {
  const plants = [
    { chunk: '3:4', center: [1.25, -2.5], type: 'shrub', archetype: 'fern', variant: 4 },
    { chunk: '3:4', center: [7, 8], type: 'shrub', archetype: 'vine', variant: 2 },
    { chunk: '4:4', center: [-9.5, 12.25], type: 'flower', archetype: 'mixed-meadow', variant: 7 },
  ];
  const packed = packGroundCoverByChunk(plants, (x, z, margin) => x === 7 && z === 8 && margin === 0.5, 0.5);
  assert.equal(packed.count, 2);
  assert.equal(packed.filteredCount, 1);
  assert.deepEqual([...packed.buckets.keys()], ['3:4', '4:4']);
  assert.ok(packed.buckets.get('3:4') instanceof Float32Array);
  assert.equal(groundCoverPlantCount(packed.buckets.get('3:4')), 1);
  assert.deepEqual(groundCoverPlantAt(packed.buckets.get('3:4'), 0), { center: [1.25, -2.5], archetypeIndex: 4, variant: 4 });
  assert.deepEqual(groundCoverPlantAt(packed.buckets.get('4:4'), 0), { center: [-9.5, 12.25], archetypeIndex: 7, variant: 7 });
  assert.throws(() => groundCoverPlantAt(packed.buckets.get('3:4'), 1), RangeError);

  const first = createGroundCoverWorkerPayload({ seed: 0x1a2b3c4d, shrubCount: 48, flowerCount: 96 });
  const second = createGroundCoverWorkerPayload({ seed: 0x1a2b3c4d, shrubCount: 48, flowerCount: 96 });
  const stableMessages = messages => messages.map(({ generationMs, ...message }) => message);
  assert.deepEqual(stableMessages(first.messages), stableMessages(second.messages));
  assert.deepEqual(first.messages.map(message => message.type), ['shrubs-ready', 'flowers-ready']);
  assert.ok(first.messages.every(message => Object.values(message.byChunk).every(bucket => bucket instanceof Float32Array)));
  assert.equal(first.transfer.length, Object.values(first.messages[0].byChunk).length
    + Object.values(first.messages[1].byChunk).length);
  for (const message of first.messages) {
    const count = Object.values(message.byChunk).reduce((sum, bucket) => sum + groundCoverPlantCount(bucket), 0);
    assert.equal(count, message.count);
    assert.ok(message.filteredCount >= 0);
  }
});

test('vegetation render batches use stable half-chunk cells for tighter frustum culling', () => {
  assert.equal(WORLD_RENDER_CELL_SIZE_METERS, WORLD_GRID.chunkSize / 2);
  assert.equal(worldRenderCellKey(0, 0), '0:0');
  assert.equal(worldRenderCellKey(124.99, 249.99), '0:1');
  assert.equal(worldRenderCellKey(125, 250), '1:2');
  assert.equal(worldRenderCellKey(-0.01, -125), '-1:-1');
  assert.equal(worldRenderCellKey(240, 240, 80), '3:3');
  assert.throws(() => worldRenderCellKey(0, 0, 0), RangeError);
});

test('cooperatively generated ground cover preserves exact seeded output across yields', async () => {
  const options = [WORLD_MANIFEST.seed ^ 0xa613, 1500, 'flower', 7, 2];
  const expected = generateGroundCover(...options);
  let yields = 0;
  const actual = await generateGroundCoverAsync(...options, {
    attemptsPerSlice: 128,
    yieldControl: async () => { yields += 1; },
  });
  assert.ok(yields > 0, 'the async path must yield between bounded batches');
  assert.deepEqual(actual, expected);
});

test('ten named public interiors have unique, land-accessible entrances', () => {
  assert.equal(PUBLIC_INTERIORS.length, 10);
  assert.equal(new Set(PUBLIC_INTERIORS.map(interior => interior.id)).size, 10);
  assert.equal(new Set(PUBLIC_INTERIORS.map(interior => interior.name)).size, 10);
  for (const interior of PUBLIC_INTERIORS) {
    const [x, z] = interior.entrance;
    assert.ok(isWorldLand(x, z), `${interior.name} entrance must be on land`);
    assert.ok(!isWorldRoad(x, z, 1.5), `${interior.name} entrance must not sit in a road`);
    assert.ok(Number.isFinite(interior.elevation) && interior.width >= 10 && interior.depth >= 9);
    const nearby = nearestInteriorEntrance(PUBLIC_INTERIORS, x, z, 0.01);
    assert.equal(nearby?.interior.id, interior.id);
    assert.ok(nearby.distance < 1e-9);
  }
});

test('Westbrook school door and Golden Valley first-aid service match their landmarks', () => {
  const school = PUBLIC_INTERIORS.find(interior => interior.regionId === 'westbrook');
  const landmark = LANDMARKS.find(item => item.id === school.landmarkId);
  assert.equal(school.name, 'Westbrook School Hall');
  assert.equal(school.service, null);
  assert.equal(school.entrance[0], landmark.center[0]);
  assert.equal(school.entrance[1], landmark.center[1] - landmark.depth / 2 - 2);
  assert.deepEqual(school.direction, [0, -1]);
  const shops = PUBLIC_INTERIORS.filter(interior => interior.service === 'first-aid');
  assert.equal(shops.length, 1);
  assert.equal(shops[0].regionId, 'golden-valley');
  assert.equal(shops[0].name, 'Farmstand Market');
  assert.equal(shops[0].landmarkName, 'Golden Valley Farmstand');
  const farmstand = LANDMARKS.find(item => item.id === shops[0].landmarkId);
  assert.deepEqual(shops[0].direction, [1, 0]);
  assert.equal(shops[0].entrance[0], farmstand.center[0] + farmstand.width / 2 + 2);
  assert.equal(shops[0].entrance[1], farmstand.center[1]);
});

test('regional parcels provide forty deterministic facade and roof combinations', () => {
  const facades = new Set(BUILDING_PARCELS.map(parcel => parcel.facadeVariant));
  const roofs = new Set(BUILDING_PARCELS.map(parcel => parcel.roofVariant));
  const kits = new Set(BUILDING_PARCELS.map(parcel => parcel.kit));
  assert.equal(facades.size, 30);
  assert.equal(roofs.size, 60);
  assert.deepEqual([...kits].sort(), ['apartment', 'art-deco', 'detached-house', 'industrial', 'midrise-commercial', 'office-tower', 'resort', 'rural']);
  const kitHeightRanges = {
    apartment: [12, 25], 'art-deco': [14, 27], 'detached-house': [5, 9], industrial: [8, 21],
    'midrise-commercial': [12, 22], 'office-tower': [28, 46], resort: [8, 18], rural: [4, 10],
  };
  assert.deepEqual(generateBuildingParcels(WORLD_MANIFEST.seed), BUILDING_PARCELS);
  for (const parcel of BUILDING_PARCELS) {
    assert.match(parcel.facadeVariant, /^(suburban|farm|desert|industrial|urban|artdeco)-[1-5]$/);
    assert.match(parcel.roofVariant, /^(suburban|farm|desert|industrial|urban|artdeco)-[1-5]-(parapet|service)$/);
    assert.ok(kits.has(parcel.kit));
    assert.ok(parcel.height >= kitHeightRanges[parcel.kit][0] && parcel.height < kitHeightRanges[parcel.kit][1]);
  }
});

test('building clearance includes roofs and raised architectural crowns', () => {
  const allowance = kit => roofSilhouetteAllowance({ kit, width: 18, roofVariant: 'desert-1-parapet' });
  assert.ok(allowance('detached-house') > 3);
  assert.equal(allowance('art-deco'), 2.8);
  assert.equal(allowance('office-tower'), 2.1);
  assert.equal(allowance('apartment'), 0.9);
});

test('interior room transforms round-trip, clamp at walls, and expose a usable exit doorway', () => {
  for (const interior of PUBLIC_INTERIORS) {
    for (const [x, z] of [[0, 0], [2.5, -1.25], [-3, 2]]) {
      const world = interiorWorldPoint(interior, x, z);
      const local = interiorLocalPoint(interior, world.x, world.z);
      assert.ok(Math.abs(local.x - x) < 1e-9);
      assert.ok(Math.abs(local.z - z) < 1e-9);
    }
    const outside = interiorWorldPoint(interior, interior.width, interior.depth);
    const clamped = interiorLocalPoint(interior, ...Object.values(clampInteriorPoint(interior, outside.x, outside.z)));
    assert.ok(clamped.x <= interior.width / 2 - 0.48 + 1e-9);
    assert.ok(clamped.z <= interior.depth / 2 - 0.48 + 1e-9);
    const door = interiorWorldPoint(interior, interior.width / 2 - 0.5, 0);
    assert.ok(isAtInteriorDoor(interior, door.x, door.z));
    assert.equal(isAtInteriorDoor(interior, ...interior.entrance), false);
  }
});

test('GPS respects both circulation directions, including turns back to the same segment',()=>{
  const regions=[{id:'test',entry:[0,0]}];
  for(const direction of [1,-1]){
    const roads=[{id:'ring',roundaboutId:'test',roundaboutDirection:direction,
      points:[[0,0],[100,0],[100,100],[0,100],[0,0]]}];
    const route=(x,to)=>planRegionalRoute({x,z:0},{center:[to,0],regionId:'test'},roads,regions);
    assert.ok(Math.abs(route(80,20).distanceMeters-(direction===1?340:60))<1e-6);
    assert.ok(Math.abs(route(20,80).distanceMeters-(direction===1?60:340))<1e-6);
  }
});

test('changing waypoint or moving off route never reuses stale origin or destination snaps',()=>{
  const [a,b]=DESTINATIONS;
  const [x,z]=REGIONS[0].entry;
  const before=planRegionalRoute({x,z},a);
  const shifted=planRegionalRoute({x:x+100,z:z+50},a);
  assert.deepEqual(shifted.origin,[x+100,z+50]);
  assert.deepEqual(planRegionalRoute({x,z},b).destinationCenter,b.center);
  assert.deepEqual(planRegionalRoute({x,z},a),before);
});
