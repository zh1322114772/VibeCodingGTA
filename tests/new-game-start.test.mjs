import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { DEFAULT_NEW_GAME_START } from '../src/world/new-game-start.mjs';
import { isWorldLand, legacyToWorld, ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';
import { carTravelDirectionFromYaw, roadHalfWidth } from '../src/world/road-surface.mjs';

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
});
