import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { DEFAULT_NEW_GAME_START, findSafeNewGameSpawn } from '../src/world/new-game-start.mjs';
import { isWorldLand, legacyToWorld, ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';
import { renderedLocalOffsetToWorld, worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { carTravelDirectionFromYaw, roadHalfWidth } from '../src/world/road-surface.mjs';
import { createStorefrontPlanters } from '../src/world/storefront-planters.mjs';
import { blocksWalking } from '../src/world/building-collision.mjs';

function nearestRoad(x, z) {
  let best = null;
  for (const edge of ROAD_EDGES) for (let index = 1; index < edge.points.length; index += 1) {
    const a = worldToLegacy(...edge.points[index - 1]);
    const b = worldToLegacy(...edge.points[index]);
    const dx = b.x - a.x, dz = b.z - a.z, lengthSquared = dx * dx + dz * dz;
    if (lengthSquared <= 1e-8) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSquared));
    const nearestX = a.x + dx * t, nearestZ = a.z + dz * t;
    const distance = Math.hypot(x - nearestX, z - nearestZ);
    if (!best || distance < best.distance) {
      const length = Math.sqrt(lengthSquared);
      best = { id: edge.id, edge, distance, tx: dx / length, tz: dz / length };
    }
  }
  return best;
}

function insideParcelFootprint(x, z, parcel, margin = 0) {
  const center = worldToLegacy(...parcel.center);
  const dx = x - center.x, dz = z - center.z;
  const cos = Math.cos(parcel.rotation), sin = Math.sin(parcel.rotation);
  const localX = cos * dx + sin * dz;
  const localZ = sin * dx - cos * dz;
  return Math.abs(localX) <= parcel.width / 2 + margin
    && Math.abs(localZ) <= parcel.depth / 2 + margin;
}

function orientedBox(centerX, centerZ, yaw, halfWidth, halfDepth) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return [[-halfWidth, -halfDepth], [halfWidth, -halfDepth],
    [halfWidth, halfDepth], [-halfWidth, halfDepth]].map(([x, z]) => ({
    x: centerX + cos * x + sin * z,
    z: centerZ - sin * x + cos * z,
  }));
}

function boxesOverlap(a, b) {
  for (const polygon of [a, b]) for (let index = 0; index < 2; index += 1) {
    const next = polygon[(index + 1) % polygon.length];
    const dx = next.x - polygon[index].x, dz = next.z - polygon[index].z;
    const axis = { x: -dz, z: dx };
    const project = points => points.map(point => point.x * axis.x + point.z * axis.z);
    const pa = project(a), pb = project(b);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
  }
  return true;
}

test('Continue moves a saved spawn blocked by the generated landscape bed', () => {
  const origin = { x: -337, z: 106 };
  const landscapeBed = {
    id: 'urban-block-7e7b1c8b:gap-planting:0:landscapeBed:0',
    x: -337.49, z: 106.36, w: 2, d: 1.8, width: 2, depth: 1.8,
    h: .4, y: 0, rotation: 0,
  };
  const isSafe = (x, z) => !blocksWalking(landscapeBed, x, z, .48, { y: 0, height: 1.8 });

  assert.equal(isSafe(origin.x, origin.z), false, 'the probed saved point overlaps the generated bed');
  assert.deepEqual(findSafeNewGameSpawn(origin, isSafe), { x: -335, z: 106 },
    'Continue should choose the first clear neighbor using its established search order');
});

test('Continue moves a saved spawn from a narrow alley to open nearby ground', () => {
  const origin = { x: -337, z: 106 };
  const alleyWalls = [-339, -335].map((x, index) => ({
    id: `narrow-alley-building-${index}`, x, z: 106, w: 1.6, d: 20,
    width: 1.6, depth: 20, h: 8, y: 0, rotation: 0,
  }));
  const isSafe = (x, z) => alleyWalls.every(wall =>
    !blocksWalking(wall, x, z, 1.35, { y: 0, height: 1.8 }));

  assert.equal(alleyWalls.every(wall =>
    !blocksWalking(wall, origin.x, origin.z, .48, { y: 0, height: 1.8 })), true,
  'the saved point is technically collision-clear for the player capsule');
  assert.equal(isSafe(origin.x, origin.z), false,
    'nearby building clearance must reject the narrow gap as a spawn');
  const safe = findSafeNewGameSpawn(origin, isSafe);
  assert.deepEqual(safe, { x: -331, z: 106 },
    'Continue should leave the alley and choose open nearby ground');
  assert.equal(isSafe(safe.x, safe.z), true, 'the selected point clears neighboring buildings');
  assert.deepEqual(findSafeNewGameSpawn(origin, isSafe), safe,
    'the open-space search order must remain deterministic');
});

test('Continue preserves an already safe saved spawn exactly', () => {
  const origin = { x: -337, z: 106 };
  assert.equal(findSafeNewGameSpawn(origin, () => true), origin,
    'safe saved progress must retain its original coordinate object');
});

test('new games start on a walkable urban frontage beside a reachable road vehicle', () => {
  const { player, vehicle } = DEFAULT_NEW_GAME_START;
  assert.ok(Number.isFinite(DEFAULT_NEW_GAME_START.cameraYaw), 'the first city view has a defined camera heading');
  const playerWorld = legacyToWorld(player.x, player.z);
  assert.equal(isWorldLand(playerWorld.x, playerWorld.z), true);

  const cityParcels = BUILDING_PARCELS.filter(parcel => parcel.hub === 'neon-mile'
    && ['office-tower', 'apartment', 'art-deco', 'midrise-commercial'].includes(parcel.kit));
  const nearestParcel = cityParcels.map(parcel => ({
    parcel,
    center: worldToLegacy(...parcel.center),
  })).map(value => ({ ...value, distance: Math.hypot(player.x - value.center.x, player.z - value.center.z) }))
    .sort((a, b) => a.distance - b.distance)[0];
  assert.ok(nearestParcel.distance < 30, 'the starting view must have a developed city frontage nearby');
  assert.equal(insideParcelFootprint(player.x, player.z, nearestParcel.parcel, .7), false,
    'the player spawn must clear the building shell');

  const viewDirection = { x: Math.sin(DEFAULT_NEW_GAME_START.cameraYaw), z: Math.cos(DEFAULT_NEW_GAME_START.cameraYaw) };
  const framedFrontage = cityParcels.map(parcel => {
    const center = worldToLegacy(...parcel.center);
    const dx = center.x - player.x, dz = center.z - player.z, distance = Math.hypot(dx, dz);
    return { distance, forwardDot: (dx * viewDirection.x + dz * viewDirection.z) / Math.max(distance, 1e-9) };
  }).some(parcel => parcel.distance >= 15 && parcel.distance <= 60 && parcel.forwardDot >= .85);
  assert.equal(framedFrontage, true, 'the starting camera must face a nearby developed frontage');

  const playerRoad = nearestRoad(player.x, player.z);
  const vehicleRoad = nearestRoad(vehicle.x, vehicle.z);
  assert.equal(playerRoad.id, vehicleRoad.id, 'player and starter vehicle must use one street frontage');
  assert.ok(playerRoad.distance >= roadHalfWidth(playerRoad.edge) + 1.5
    && playerRoad.distance <= roadHalfWidth(playerRoad.edge) + 5,
  'player should start on the adjacent sidewalk');
  assert.ok(vehicleRoad.distance + 1 <= roadHalfWidth(vehicleRoad.edge),
    'the starter vehicle must fit within the paved road edge');
  assert.ok(Math.hypot(player.x - vehicle.x, player.z - vehicle.z) <= 4.1,
    'the starter vehicle should be immediately reachable');
  const roadYaw = Math.atan2(-vehicleRoad.tx, -vehicleRoad.tz);
  const travel = carTravelDirectionFromYaw(vehicle.yaw);
  assert.ok(Math.abs(vehicle.yaw - roadYaw) < .01, 'the starter vehicle should align with the curved street');
  assert.ok(travel.x * vehicleRoad.tx + travel.z * vehicleRoad.tz > .999,
    'the rendered car forward axis should follow the road tangent');

  const vehicleFootprint = orientedBox(vehicle.x, vehicle.z, vehicle.yaw, 1.2, 2.5);
  assert.equal(vehicleFootprint.every(corner => {
    const road = nearestRoad(corner.x, corner.z);
    return road.id === vehicleRoad.id && road.distance <= roadHalfWidth(road.edge);
  }), true, 'the complete starter car footprint must remain within the authored paved road');
  const frontagePlanters = BUILDING_PARCELS.flatMap(parcel => createStorefrontPlanters(parcel).map(bed => {
    const center = worldToLegacy(...parcel.center);
    const offset = renderedLocalOffsetToWorld(parcel.rotation, bed.localX, bed.localZ);
    return orientedBox(center.x + offset.x, center.z + offset.z, worldYawToLegacy(parcel.rotation),
      bed.width / 2 + .25, bed.depth / 2 + .25);
  }));
  assert.equal(frontagePlanters.some(planter => boxesOverlap(vehicleFootprint, planter)), false,
    'the full starter car footprint must clear generated storefront planter collision boxes');
});

test('the authored Lantern Row driving lane stays clear through its next curved block', () => {
  const road = ROAD_EDGES.find(edge => edge.id === 'local-neon-mile-lantern-row');
  const segments = [];
  let totalLength = 0, spawnStation = null, spawnRoadDistance = Infinity;
  for (let index = 1; index < road.points.length; index += 1) {
    const a = worldToLegacy(...road.points[index - 1]);
    const b = worldToLegacy(...road.points[index]);
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    const segment = { a, dx, dz, length, start: totalLength, tx: dx / length, tz: dz / length };
    segments.push(segment);
    const along = Math.max(0, Math.min(length,
      (DEFAULT_NEW_GAME_START.vehicle.x - a.x) * segment.tx
      + (DEFAULT_NEW_GAME_START.vehicle.z - a.z) * segment.tz));
    const nearestX = a.x + segment.tx * along, nearestZ = a.z + segment.tz * along;
    const lateral = Math.hypot(DEFAULT_NEW_GAME_START.vehicle.x - nearestX,
      DEFAULT_NEW_GAME_START.vehicle.z - nearestZ);
    if (lateral < spawnRoadDistance) {
      spawnRoadDistance = lateral;
      spawnStation = segment.start + along;
    }
    totalLength += length;
  }
  assert.ok(spawnRoadDistance < 4, 'the starter car must project onto Lantern Row');

  const pointAt = station => {
    const segment = segments.find(item => station <= item.start + item.length) ?? segments.at(-1);
    const along = Math.max(0, Math.min(segment.length, station - segment.start));
    const x = segment.a.x + segment.tx * along, z = segment.a.z + segment.tz * along;
    const rightX = -segment.tz, rightZ = segment.tx;
    return { x: x + rightX * 2.1, z: z + rightZ * 2.1,
      yaw: Math.atan2(-segment.tx, -segment.tz) };
  };

  const obstacles = BUILDING_PARCELS.flatMap(parcel => {
    const center = worldToLegacy(...parcel.center);
    const rotation = worldYawToLegacy(parcel.rotation);
    const building = { id: parcel.id, x: center.x, z: center.z, width: parcel.width,
      depth: parcel.depth, rotation };
    const planters = createStorefrontPlanters(parcel).map(bed => {
      const offset = renderedLocalOffsetToWorld(parcel.rotation, bed.localX, bed.localZ);
      return { id: `${parcel.id}-planter-${bed.role}`, ...worldToLegacy(...[
        parcel.center[0] + offset.x, parcel.center[1] + offset.z,
      ]), width: bed.width, depth: bed.depth, rotation };
    });
    return [building, ...planters];
  });

  for (let station = spawnStation + 8; station <= spawnStation + 44; station += 4) {
    const pose = pointAt(station);
    const footprint = orientedBox(pose.x, pose.z, pose.yaw, 1.225, 2.5);
    const blocking = obstacles.find(obstacle => boxesOverlap(footprint,
      orientedBox(obstacle.x, obstacle.z, obstacle.rotation,
        obstacle.width / 2 + .25, obstacle.depth / 2 + .25)));
    assert.equal(blocking, undefined,
      `a car following the authored lane at station ${station.toFixed(1)} must clear ${blocking?.id ?? 'all frontage collision bounds'}`);
  }
});
