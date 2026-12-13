import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD_EDGES, legacyToWorld, worldElevation, worldToLegacy } from '../src/world/manifest.mjs';
import { BRIDGE_DECK_OFFSET, bridgeDeckHeightAtPoint, bridgeDeckOffsetAtPoint, bridgeDeckOffsetAtStation, carTravelDirectionFromYaw, carTravelDirectionInWorldFromYaw, createBridgeDeckSurfaceSampler, resolveCameraBelowBridgeDecks } from '../src/world/road-surface.mjs';
import { ackermannSteeringAngles, sampleVehicleSurfacePose, vehicleHasSupportSurface } from '../src/gameplay/vehicle-surface-pose.mjs';
import { VEHICLE_CLASSES, getVehicleClass, stepRoadVehicle } from '../src/gameplay/vehicle-classes.mjs';
import { resolveCameraObstruction, resolveCameraObstructionWithOrbit } from '../src/systems/camera-collision.mjs';

test('bridge decks rise smoothly from terrain and return to terrain at both endpoints', () => {
  const offset = station => bridgeDeckOffsetAtStation(station, 300, 4.2, 100);
  assert.equal(offset(0), 0);
  assert.equal(offset(300), 0);
  assert.ok(Math.abs(offset(50) - 2.1) < 1e-9);
  assert.equal(offset(100), 4.2);
  assert.equal(offset(150), 4.2);
  assert.equal(offset(200), 4.2);
  assert.ok(offset(25) > 0 && offset(25) < offset(50));
  assert.ok(offset(275) > 0 && offset(275) < offset(250));
});

test('bridge height lookup follows the rendered centerline and ignores nearby ground roads', () => {
  const causeway = {
    bridge: true,
    pavedWidthM: 9.6,
    points: [[0, 0], [150, 0], [300, 60]],
  };
  assert.equal(bridgeDeckOffsetAtPoint(causeway, 75, 1), bridgeDeckOffsetAtStation(75, 300));
  assert.equal(bridgeDeckOffsetAtPoint(causeway, 75, 1, 1.5, { x: 1, z: 0 }), bridgeDeckOffsetAtStation(75, 300));
  assert.equal(bridgeDeckOffsetAtPoint(causeway, 75, 1, 1.5, { x: 0, z: 1 }), null);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, 75, 12), null);
  assert.equal(bridgeDeckOffsetAtPoint({ ...causeway, bridge: false }, 75, 0), null);
});

test('car yaw uses the same diagonal forward vector for movement and bridge height', () => {
  const diagonal = {
    bridge: true,
    deckOffsetM: BRIDGE_DECK_OFFSET,
    rampLengthM: 80,
    points: [[0, 0], [150, 150], [300, 300]],
  };
  const yaw = Math.PI / 4;
  const direction = carTravelDirectionFromYaw(yaw);
  assert.ok(Math.abs(direction.x + Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs(direction.z + Math.SQRT1_2) < 1e-12);
  assert.equal(bridgeDeckOffsetAtPoint(diagonal, 150, 150, 1.5, direction), BRIDGE_DECK_OFFSET);
  assert.throws(() => carTravelDirectionFromYaw(Number.NaN), RangeError);
});

test('diagonal bridge sampling converts legacy car direction into reflected world Z', () => {
  const diagonal = {
    id: 'diagonal-bridge', bridge: true, pavedWidthM: 9.6,
    deckOffsetM: BRIDGE_DECK_OFFSET, rampLengthM: 40,
    points: [[0, 0], [150, 150], [300, 300]],
  };
  const yaw = -Math.PI / 4;
  const legacyDirection = carTravelDirectionFromYaw(yaw);
  const worldDirection = carTravelDirectionInWorldFromYaw(yaw);
  assert.ok(Math.abs(worldDirection.x - Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs(worldDirection.z - Math.SQRT1_2) < 1e-12);
  const sampleDeck = createBridgeDeckSurfaceSampler([diagonal], () => 0);
  assert.equal(sampleDeck(150, 150, worldDirection, .25)?.y, BRIDGE_DECK_OFFSET);
  assert.equal(sampleDeck(150, 150, legacyDirection, .25), null);
});

test('every authored bridge keeps the selected deck in both travel directions', () => {
  const bridges = ROAD_EDGES.filter(edge => edge.bridge);
  assert.ok(bridges.length > 0, 'the shared road graph needs authored bridges');
  const sampleDeck = createBridgeDeckSurfaceSampler(bridges, worldElevation, { directionAlignment: .25 });
  const sampleStation = (edge, station) => {
    let remaining = station;
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (remaining <= length || index === edge.points.length - 1) {
        const t = Math.max(0, Math.min(1, remaining / length));
        return { x: ax + dx * t, z: az + dz * t, dx: dx / length, dz: dz / length };
      }
      remaining -= length;
    }
    assert.fail(`bridge ${edge.id} has no sampleable segment`);
  };

  for (const edge of bridges) {
    const length = edge.points.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point[0] - edge.points[index][0], point[1] - edge.points[index][1]), 0);
    for (const fraction of [.05, .25, .5, .75, .95]) {
      const point = sampleStation(edge, length * fraction);
      const expected = bridgeDeckHeightAtPoint(edge, point.x, point.z, worldElevation, .1);
      for (const sign of [1, -1]) {
        const direction = { x: point.dx * sign, z: point.dz * sign };
        const sampled = sampleDeck(point.x, point.z, direction, .8, edge.id);
        assert.equal(sampled?.edgeId, edge.id, `${edge.id} at ${fraction} in direction ${sign}`);
        assert.ok(Math.abs(sampled.y - expected) < 1e-9,
          `${edge.id} deck height differs at ${fraction} in direction ${sign}`);
      }
    }
  }
});

test('four tire contacts stay on the selected authored bridge through curves, ramps, and both directions', () => {
  const bridges = ROAD_EDGES.filter(edge => edge.bridge);
  const sampleDeck = createBridgeDeckSurfaceSampler(bridges, worldElevation, { directionAlignment: .25 });
  const sampleStation = (edge, station) => {
    let remaining = station;
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (remaining <= length || index === edge.points.length - 1) {
        const t = Math.max(0, Math.min(1, remaining / length));
        return { x: ax + dx * t, z: az + dz * t, dx: dx / length, dz: dz / length };
      }
      remaining -= length;
    }
    assert.fail(`bridge ${edge.id} has no sampleable segment`);
  };

  for (const edge of bridges) {
    const length = edge.points.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point[0] - edge.points[index][0], point[1] - edge.points[index][1]), 0);
    for (const fraction of [.02, .05, .25, .5, .75, .95, .98]) {
      const center = sampleStation(edge, length * fraction);
      for (const sign of [1, -1]) {
        const forward = { x: center.dx * sign, z: center.dz * sign };
        const right = { x: forward.z, z: -forward.x };
        for (const vehicle of VEHICLE_CLASSES) {
          const halfWheelbase = vehicle.wheelbase / 2;
          const halfTrack = vehicle.widthScale;
          for (const longitudinal of [-halfWheelbase, halfWheelbase]) {
            for (const lateral of [-halfTrack, halfTrack]) {
              const x = center.x + forward.x * longitudinal + right.x * lateral;
              const z = center.z + forward.z * longitudinal + right.z * lateral;
              const sampled = sampleDeck.forEdge(edge.id, x, z);
              assert.equal(sampled?.edgeId, edge.id,
                `${edge.id} ${vehicle.id} tire at ${fraction} in direction ${sign}`);
              const expected = bridgeDeckHeightAtPoint(edge, x, z, worldElevation, 8);
              assert.ok(Math.abs(sampled.y - expected) < 1e-9,
                `${edge.id} ${vehicle.id} tire height at ${fraction} in direction ${sign}`);
            }
          }
        }
      }
    }
  }
});

test('four tire samples retain the selected deck at a grade-separated bridge crossing', () => {
  const lowerDeck = {
    id: 'lower-east-west', bridge: true, pavedWidthM: 9.6, deckOffsetM: 4.2,
    points: [[-200, 0], [200, 0]],
  };
  const upperDeck = {
    id: 'upper-north-south', bridge: true, pavedWidthM: 9.6, deckOffsetM: 9.2,
    points: [[0, -200], [0, 200]],
  };
  const sampleDeck = createBridgeDeckSurfaceSampler([lowerDeck, upperDeck], () => 0);
  for (const edge of [lowerDeck, upperDeck]) {
    for (const sign of [1, -1]) {
      const forward = edge === lowerDeck ? { x: sign, z: 0 } : { x: 0, z: sign };
      const right = { x: forward.z, z: -forward.x };
      const vehicle = VEHICLE_CLASSES.find(candidate => candidate.id === 'sedan');
      for (const longitudinal of [-vehicle.wheelbase / 2, vehicle.wheelbase / 2]) {
        for (const lateral of [-vehicle.widthScale, vehicle.widthScale]) {
          const x = forward.x * longitudinal + right.x * lateral;
          const z = forward.z * longitudinal + right.z * lateral;
          const sampled = sampleDeck.forEdge(edge.id, x, z);
          assert.equal(sampled?.edgeId, edge.id);
          assert.ok(Math.abs(sampled.y - edge.deckOffsetM) < 1e-9,
            `${edge.id} tire must stay on its selected deck at the crossing`);
        }
      }
    }
  }
});

test('bridge sampling without a preferred edge follows heading and reports alignment for the previous deck', () => {
  const lowerDeck = {
    id: 'lower-east-west', bridge: true, pavedWidthM: 9.6, deckOffsetM: 4.2,
    points: [[-200, 0], [200, 0]],
  };
  const upperDeck = {
    id: 'upper-north-south', bridge: true, pavedWidthM: 9.6, deckOffsetM: 9.2,
    points: [[0, -200], [0, 200]],
  };
  const sampleDeck = createBridgeDeckSurfaceSampler([lowerDeck, upperDeck], () => 0);
  const eastbound = { x: 1, z: 0 };
  const northbound = { x: 0, z: 1 };

  assert.equal(sampleDeck(0, 0, eastbound, .8, null)?.edgeId, lowerDeck.id,
    'an elevated perpendicular deck must not override the road matching travel');
  assert.equal(sampleDeck(0, 0, northbound, .8, null)?.edgeId, upperDeck.id);
  assert.equal(sampleDeck.forEdge(lowerDeck.id, 0, 0, eastbound)?.alignment, 1);
  assert.equal(sampleDeck.forEdge(upperDeck.id, 0, 0, eastbound)?.alignment, 0);
  assert.equal(sampleDeck.forEdge(lowerDeck.id, 0, 0, northbound, 5)?.alignment, 0,
    'a previous deck can be measured for latch decisions after the vehicle turns across it');
  assert.equal(sampleDeck.forEdge(lowerDeck.id, 0, 12, eastbound, 8), null,
    'a stale bridge identity cannot provide surface support outside its bounded corridor');
  assert.equal(sampleDeck(0, 12, eastbound, .8, null), null,
    'fresh surface acquisition also rejects the unsupported bridge position');
  assert.equal(sampleDeck.forEdge(lowerDeck.id, 0, 0, eastbound, NaN), null,
    'invalid distance bounds fail closed');
});

test('initial surface acquisition follows an aligned at-grade road under an overpass', () => {
  const bridge = ROAD_EDGES.find(edge => edge.id === 'port-azure-terminal-expressway-overpass');
  const groundRoad = ROAD_EDGES.find(edge => edge.id === 'local-port-azure-container-terminal-loop');
  assert.ok(bridge && groundRoad, 'the Port Azure overpass and terminal loop remain in the shared road graph');

  // The loop segment crosses the overpass near x=-455, z=3246 at an angle. Its
  // heading is sufficiently aligned to the bridge that bridge-only sampling
  // incorrectly returns the elevated deck for a car actually on the loop.
  const [groundA, groundB] = [groundRoad.points[24], groundRoad.points[25]];
  const [bridgeA, bridgeB] = [bridge.points[1], bridge.points[2]];
  const [x, z] = groundB;
  const directionAlong = ([a, b]) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { x: (b[0] - a[0]) / length, z: (b[1] - a[1]) / length };
  };
  const groundDirection = directionAlong([groundA, groundB]);
  const bridgeDirection = directionAlong([bridgeA, bridgeB]);
  const bridges = ROAD_EDGES.filter(edge => edge.bridge);
  const sampler = createBridgeDeckSurfaceSampler(bridges, worldElevation, {
    directionAlignment: .25,
    groundRoads: ROAD_EDGES.filter(edge => !edge.bridge),
  });

  assert.equal(sampler(x, z, groundDirection, .8), null,
    'ground-aligned travel must keep terrain support instead of snapping to the overpass');
  assert.equal(sampler(x, z, bridgeDirection, .8)?.edgeId, bridge.id,
    'bridge-aligned travel still acquires the elevated deck at the same location');
  assert.equal(sampler(x, z, groundDirection, .8, bridge.id)?.edgeId, bridge.id,
    'a previously latched bridge remains selected through the at-grade crossing');
});

test('continuous sedan travel keeps its pose on a raised bridge in both directions', () => {
  const edge = ROAD_EDGES.find(candidate => candidate.id === 'westbrook-south-suburban-interchange-overpass');
  assert.ok(edge, 'the representative raised bridge is present in the shared road graph');
  const bridgeDeck = createBridgeDeckSurfaceSampler([edge], worldElevation, { directionAlignment: .25 });
  assert.equal(vehicleHasSupportSurface({ walkableLand: false, bridgeDeck: { y: 7.5 } }), true,
    'a raised bridge deck is a valid driving surface over non-walkable terrain');
  assert.equal(vehicleHasSupportSurface({ walkableLand: false, bridgeDeck: null }), false,
    'uncovered water remains a blocked driving surface');
  assert.equal(vehicleHasSupportSurface({ walkableLand: true, bridgeDeck: null }), true,
    'ordinary land remains drivable');
  const vehicle = getVehicleClass('sedan');
  const totalLength = Math.hypot(edge.points[1][0] - edge.points[0][0], edge.points[1][1] - edge.points[0][1]);

  for (const sign of [1, -1]) {
    const from = sign > 0 ? edge.points[0] : edge.points[1];
    const to = sign > 0 ? edge.points[1] : edge.points[0];
    const dx = (to[0] - from[0]) / totalLength, dz = (to[1] - from[1]) / totalLength;
    const yaw = Math.atan2(-dx, dz);
    const worldDirection = carTravelDirectionInWorldFromYaw(yaw);
    const localStart = worldToLegacy(from[0], from[1]);
    let x = localStart.x, z = localStart.z, distance = 0, speed = 0, previousY = null;
    let selectedEdgeId = null;

    while (distance < totalLength - 1e-6) {
      const dt = 1 / 60;
      const driving = stepRoadVehicle(speed, { accelerating: true }, dt, vehicle);
      speed = driving.speed;
      const stepDistance = Math.min(speed * dt, totalLength - distance);
      x -= Math.sin(yaw) * stepDistance;
      z -= Math.cos(yaw) * stepDistance;
      distance += stepDistance;

      const world = legacyToWorld(x, z);
      const deck = bridgeDeck(world.x, world.z, worldDirection, 2.8, selectedEdgeId);
      selectedEdgeId = deck?.edgeId ?? null;
      assert.equal(selectedEdgeId, edge.id, `${edge.id} remains selected at ${distance.toFixed(1)} m, direction ${sign}`);

      const pose = sampleVehicleSurfacePose({
        x, z, yaw, wheelbase: vehicle.wheelbase, track: 2 * vehicle.widthScale,
        sampleHeight: (wheelX, wheelZ) => {
          const tireWorld = legacyToWorld(wheelX, wheelZ);
          const tireDeck = selectedEdgeId
            ? bridgeDeck.forEdge(selectedEdgeId, tireWorld.x, tireWorld.z)
            : bridgeDeck(tireWorld.x, tireWorld.z, worldDirection, .8);
          return tireDeck?.y ?? worldElevation(tireWorld.x, tireWorld.z) + .035;
        },
      });
      assert.ok(pose, `${edge.id} has finite tire contacts at ${distance.toFixed(1)} m, direction ${sign}`);
      assert.ok(Math.abs(pose.y - deck.y) < .2,
        `${edge.id} body follows the selected deck at ${distance.toFixed(1)} m, direction ${sign}`);
      if (previousY !== null) assert.ok(Math.abs(pose.y - previousY) < .2,
        `${edge.id} has no frame-to-frame height drop at ${distance.toFixed(1)} m, direction ${sign}`);
      previousY = pose.y;
    }
  }
});

test('vehicle surface pose aligns pitch and roll to its tire contact heights', () => {
  const flat = sampleVehicleSurfacePose({ x: 0, z: 0, yaw: 0, sampleHeight: () => 4 });
  assert.deepEqual({ y: flat.y, pitch: flat.pitch, roll: flat.roll }, { y: 4, pitch: 0, roll: 0 });

  const uphill = sampleVehicleSurfacePose({ x: 0, z: 0, yaw: 0, sampleHeight: (_x, z) => -z * .08 });
  assert.ok(uphill.pitch > 0, 'the nose rises when the front wheels are higher');
  assert.ok(Math.abs(uphill.pitch - Math.atan(.08)) < 1e-12);

  const crossSlope = sampleVehicleSurfacePose({ x: 0, z: 0, yaw: 0, sampleHeight: x => x * .1 });
  assert.ok(crossSlope.roll > 0, 'the body leans toward the higher right-side wheels');
  assert.ok(Math.abs(crossSlope.roll - Math.atan(.1)) < 1e-12);
  assert.equal(sampleVehicleSurfacePose({ x: 0, z: 0, yaw: 0, sampleHeight: () => NaN }), null);
});

test('front wheels use tighter Ackermann angle on the inside of a turn', () => {
  const leftTurn = ackermannSteeringAngles(1);
  const rightTurn = ackermannSteeringAngles(-1);
  assert.ok(leftTurn.left > leftTurn.right);
  assert.ok(Math.abs(rightTurn.right) > Math.abs(rightTurn.left));
  assert.deepEqual(ackermannSteeringAngles(0), { left: 0, right: 0 });
});

test('follow camera stays below an overhead bridge when its anchor is on the surface road', () => {
  const bridge = {
    bridge: true,
    pavedWidthM: 15.2,
    deckOffsetM: BRIDGE_DECK_OFFSET,
    rampLengthM: 20,
    points: [[0, 0], [100, 0]],
  };
  const anchor = { x: 50, y: 1.25, z: 0 };
  const desired = { x: 50, y: 6, z: -8 };
  resolveCameraBelowBridgeDecks(anchor, desired, [bridge], (x, z) => ({ x, z }), () => 0);
  assert.equal(desired.y, BRIDGE_DECK_OFFSET - 0.45);

  const bridgeTopAnchor = { x: 50, y: BRIDGE_DECK_OFFSET + 1, z: 0 };
  const bridgeTopCamera = { x: 50, y: 8, z: -8 };
  resolveCameraBelowBridgeDecks(bridgeTopAnchor, bridgeTopCamera, [bridge], (x, z) => ({ x, z }), () => 0);
  assert.equal(bridgeTopCamera.y, 8);
  assert.throws(() => resolveCameraBelowBridgeDecks(anchor, desired, [bridge], null, () => 0), RangeError);
});

test('third-person camera clears a tight alley and remains outside a blocking rear wall', () => {
  const anchor = { x: 0, y: 1.25, z: 0 };
  const desired = { x: 0, y: 3.6, z: -8.4 };
  const alleyWalls = [
    { id: 'alley-left', x: -2.2, z: -.5, w: .35, d: 4, y: 0, h: 9, rotation: 0 },
    { id: 'alley-right', x: 2.2, z: -.5, w: .35, d: 4, y: 0, h: 9, rotation: 0 },
  ];
  const clearAlley = resolveCameraObstruction(anchor, desired, () => 0, alleyWalls);
  assert.equal(clearAlley.fraction, 1, 'a centered camera keeps the full 8.4 m follow offset between visible walls');
  const preferredOrbit = resolveCameraObstructionWithOrbit(anchor, desired, () => 0, alleyWalls);
  assert.equal(preferredOrbit.orbitOffsetDegrees, 0,
    'an unobstructed rear view keeps the player-controlled camera bearing');

  const blockedAlley = resolveCameraObstruction(anchor, desired, () => 0, [
    ...alleyWalls,
    { id: 'alley-rear-wall', x: 0, z: -7.4, w: 4.5, d: .4, y: 0, h: 9, rotation: 0 },
  ]);
  assert.ok(blockedAlley.fraction > 0 && blockedAlley.fraction < 1);
  assert.ok(blockedAlley.z > -7.15,
    'the camera is clipped before the rear wall instead of crossing it');
  assert.ok(Math.hypot(blockedAlley.x - anchor.x, blockedAlley.y - anchor.y, blockedAlley.z - anchor.z) > 1,
    'a valid clearance remains between the camera and the on-foot actor');

  const orbitClearance = resolveCameraObstructionWithOrbit(anchor, desired, () => 0, [
    ...alleyWalls,
    { id: 'alley-rear-wall', x: 0, z: -7.4, w: 4.5, d: .4, y: 0, h: 9, rotation: 0 },
  ]);
  assert.equal(orbitClearance.fraction, 1);
  assert.ok(orbitClearance.orbitOffsetDegrees > 0,
    'the smallest clear side bearing is selected before reducing camera distance');
  assert.equal(orbitClearance.orbitOffsetDegrees, 30,
    'the fan prefers the first viable angle instead of a wider orbit');
  assert.ok(Math.abs(orbitClearance.orbitOffsetDegrees) <= 45,
    'orbit adjustment stays inside the bounded rear-camera fan');
  assert.ok(Math.hypot(orbitClearance.x - anchor.x, orbitClearance.z - anchor.z) >= 8.39,
    'the clear orbit keeps nearly the full horizontal follow distance');

  const fullRearWall = [{ id: 'wide-rear-wall', x: 0, z: -4.2, w: 24, d: .5, y: 0, h: 9, rotation: 0 }];
  const originalClip = resolveCameraObstruction(anchor, desired, () => 0, fullRearWall);
  const noOrbit = resolveCameraObstructionWithOrbit(anchor, desired, () => 0, fullRearWall);
  assert.equal(noOrbit.orbitOffsetDegrees, 0);
  assert.deepEqual({ x: noOrbit.x, y: noOrbit.y, z: noOrbit.z, fraction: noOrbit.fraction, hit: noOrbit.hit },
    originalClip, 'when every fan ray is blocked, retain the original clipped camera result');
});

test('the authored Starfish causeway transitions between shore heights without following the water mask', () => {
  const causeway = ROAD_EDGES.find(edge => edge.id === 'ocean-drive-starfish-causeway');
  assert.ok(causeway, 'the shared road graph needs its authored causeway');
  const [startX, startZ] = causeway.points[0];
  const [midX, midZ] = causeway.points[Math.floor(causeway.points.length / 2)];
  const [endX, endZ] = causeway.points.at(-1);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, startX, startZ), 0);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, midX, midZ), 0);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, endX, endZ), 0);
  assert.equal(bridgeDeckHeightAtPoint(causeway, startX, startZ, worldElevation), worldElevation(startX, startZ));
  assert.equal(bridgeDeckHeightAtPoint(causeway, endX, endZ, worldElevation), worldElevation(endX, endZ));
  let maximumGrade = 0, station = 0, previousHeight = worldElevation(startX, startZ);
  for (let index = 1; index < causeway.points.length; index += 1) {
    const [ax, az] = causeway.points[index - 1], [bx, bz] = causeway.points[index];
    const length = Math.hypot(bx - ax, bz - az), steps = Math.ceil(length / 2);
    for (let step = 1; step <= steps; step += 1) {
      const fraction = step / steps;
      const x = ax + (bx - ax) * fraction, z = az + (bz - az) * fraction;
      const height = bridgeDeckHeightAtPoint(causeway, x, z, worldElevation, 0.1);
      maximumGrade = Math.max(maximumGrade, Math.abs(height - previousHeight) / (length / steps));
      previousHeight = height;
    }
    station += length;
  }
  assert.ok(station > 1500, 'the causeway remains connected across the channel');
  assert.ok(maximumGrade <= 0.12, `rendered causeway grade stays <=12%; observed ${(maximumGrade * 100).toFixed(2)}%`);
});

test('bridge elevation helpers reject malformed deck profiles', () => {
  assert.throws(() => bridgeDeckOffsetAtStation(0, 0), RangeError);
  assert.throws(() => bridgeDeckOffsetAtStation(0, 100, -1), RangeError);
  assert.throws(() => bridgeDeckOffsetAtPoint({ bridge: true, points: [[0, 0]] }, 0, 0), RangeError);
  assert.throws(() => bridgeDeckOffsetAtPoint({ bridge: true, points: [[0, 0], [1, 0]] }, 0, 0, 1, { x: 0, z: 0 }), RangeError);
});
