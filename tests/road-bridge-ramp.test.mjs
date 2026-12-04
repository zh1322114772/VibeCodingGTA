import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { BRIDGE_DECK_OFFSET, bridgeDeckHeightAtPoint, bridgeDeckOffsetAtPoint, bridgeDeckOffsetAtStation, carTravelDirectionFromYaw, resolveCameraBelowBridgeDecks } from '../src/world/road-surface.mjs';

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
