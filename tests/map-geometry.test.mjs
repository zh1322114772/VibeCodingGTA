import test from 'node:test';
import assert from 'node:assert/strict';
import { headingToMapRotation, playerMarkerMapRotation, renderedLocalOffsetToWorld, rotatedFootprintCorners, worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { polylineIntersectsBounds } from '../src/ui/map-geometry.mjs';
import { playerWorldMarkerMapRotation, worldToMinimapCanvas } from '../src/ui/map-geometry.mjs';
import { sampleMinimapLandMask } from '../src/ui/minimap-terrain.mjs';
import { legacyToWorld, ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';

test('map arrow rotation points along the player forward vector', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const forwardAxis of ['+z', '-z']) {
      for (const reverse of [false, true]) {
        const rotation = headingToMapRotation(yaw, forwardAxis, { reverse });
        const mapForward = { x: Math.sin(rotation), y: -Math.cos(rotation) };
        const axisSign = forwardAxis === '+z' ? 1 : -1;
        const directionSign = reverse ? -1 : 1;
        const worldDirectionOnMap = {
          x: axisSign * directionSign * Math.sin(yaw),
          y: axisSign * directionSign * Math.cos(yaw),
        };
        assert.ok(Math.abs(mapForward.x - worldDirectionOnMap.x) < 1e-9);
        assert.ok(Math.abs(mapForward.y - worldDirectionOnMap.y) < 1e-9);
      }
    }
  }
});

test('runtime player marker policy follows movement vectors in every mode', () => {
  const modes = ['onFoot', 'car', 'plane', 'boat'];
  const speeds = [-2, -0.01, 0, 2];
  for (const mode of modes) {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      for (const speed of speeds) {
        const rotation = playerMarkerMapRotation({ mode, yaw, speed });
        const arrow = { x: Math.sin(rotation), y: -Math.cos(rotation) };
        const vehicle = mode !== 'onFoot';
        const axisSign = vehicle ? -1 : 1;
        const reverse = (mode === 'car' || mode === 'boat') && speed < -0.05;
        const directionSign = reverse ? -1 : 1;
        const expected = {
          x: axisSign * directionSign * Math.sin(yaw),
          y: axisSign * directionSign * Math.cos(yaw),
        };
        assert.ok(Math.abs(arrow.x - expected.x) < 1e-9,
          `${mode} yaw=${yaw} speed=${speed} should point along movement X`);
        assert.ok(Math.abs(arrow.y - expected.y) < 1e-9,
          `${mode} yaw=${yaw} speed=${speed} should point along movement Z`);
      }
    }
  }
});

test('runtime player marker policy rejects unknown modes and invalid headings', () => {
  assert.throws(() => playerMarkerMapRotation({ mode: 'airship', yaw: 0, speed: 0 }), RangeError);
  assert.throws(() => playerMarkerMapRotation({ mode: 'car', yaw: Number.NaN, speed: 0 }), RangeError);
  assert.throws(() => playerMarkerMapRotation({ mode: 'boat', yaw: 0, speed: Number.POSITIVE_INFINITY }), RangeError);
});

test('north-up minimap projection follows source-world X/Z and keeps positive Z south', () => {
  assert.deepEqual(worldToMinimapCanvas(110, 240, 100, 200), [169.2, 202.8]);
  assert.deepEqual(worldToMinimapCanvas(100, 190, 100, 200), [158, 146.8]);
  assert.throws(() => worldToMinimapCanvas(0, 0, 0, 0, { pixelsPerMeter: 0 }), RangeError);
});

test('north-up player marker points along reflected world travel in every mode', () => {
  const cardinals = [
    { yaw: 0, onFoot: [0, -1], vehicle: [0, 1] },
    { yaw: Math.PI / 2, onFoot: [1, 0], vehicle: [-1, 0] },
    { yaw: Math.PI, onFoot: [0, 1], vehicle: [0, -1] },
    { yaw: -Math.PI / 2, onFoot: [-1, 0], vehicle: [1, 0] },
  ];
  for (const mode of ['onFoot', 'car', 'plane', 'boat']) {
    for (const { yaw, onFoot, vehicle: vehicleHeading } of cardinals) {
      for (const speed of [-2, 0, 2]) {
        const rotation = playerWorldMarkerMapRotation({ mode, yaw, speed });
        const arrow = { x: Math.sin(rotation), y: -Math.cos(rotation) };
        const vehicle = mode !== 'onFoot';
        const reverse = (mode === 'car' || mode === 'boat') && speed < -0.05;
        const heading = vehicle ? vehicleHeading : onFoot;
        const direction = reverse ? -1 : 1;
        const expected = { x: heading[0] * direction, y: heading[1] * direction };
        assert.ok(Math.abs(arrow.x - expected.x) < 1e-9, `${mode} yaw=${yaw} speed=${speed} X`);
        assert.ok(Math.abs(arrow.y - expected.y) < 1e-9, `${mode} yaw=${yaw} speed=${speed} Z`);
      }
    }
  }
});

test('map footprint corners preserve parcel size and renderer yaw convention', () => {
  const corners = rotatedFootprintCorners(10, 20, 8, 4, 0);
  assert.deepEqual(corners, [
    { x: 6, z: 18 }, { x: 14, z: 18 }, { x: 14, z: 22 }, { x: 6, z: 22 },
  ]);

  const quarterTurn = rotatedFootprintCorners(0, 0, 8, 4, Math.PI / 2);
  const expected = [
    { x: -2, z: 4 }, { x: -2, z: -4 }, { x: 2, z: -4 }, { x: 2, z: 4 },
  ];
  quarterTurn.forEach((corner, index) => {
    assert.ok(Math.abs(corner.x - expected[index].x) < 1e-9);
    assert.ok(Math.abs(corner.z - expected[index].z) < 1e-9);
  });
});

test('reflected regional parcel footprints keep the same world corners on the legacy scene', () => {
  const worldCenter = { x: 2841.5, z: 2460.25 };
  const width = 19.4, depth = 16.2, worldYaw = 0.63;
  const localCenter = worldToLegacy(worldCenter.x, worldCenter.z);
  const localYaw = worldYawToLegacy(worldYaw);
  const worldCorners = rotatedFootprintCorners(worldCenter.x, worldCenter.z, width, depth, worldYaw);
  const expectedLocalCorners = worldCorners.map(corner => worldToLegacy(corner.x, corner.z));
  const renderedLocalCorners = rotatedFootprintCorners(localCenter.x, localCenter.z, width, depth, localYaw);

  for (const expected of expectedLocalCorners) {
    assert.ok(renderedLocalCorners.some(actual => Math.hypot(actual.x - expected.x, actual.z - expected.z) < 1e-9),
      'rendered/collision footprint corners must map back to the source world parcel corners');
  }
  const roundTrip = renderedLocalCorners.map(corner => legacyToWorld(corner.x, corner.z));
  for (const expected of worldCorners) {
    assert.ok(roundTrip.some(actual => Math.hypot(actual.x - expected.x, actual.z - expected.z) < 1e-9),
      'atlas footprint remains the original world-oriented parcel');
  }
});

test('authored road samples convert to the same source coordinates used by the atlas', () => {
  // Atlas paths draw the authored points directly; regional scene roads and
  // minimap roads both convert those same samples through worldToLegacy.
  const roads = ROAD_EDGES.filter(edge => edge.id === 'downtown-neon-mile'
    || edge.id === 'neon-mile-ocean-drive');
  assert.equal(roads.length, 2);

  for (const road of roads) {
    for (const [x, z] of road.points) {
      const scenePoint = worldToLegacy(x, z);
      const recoveredAtlasPoint = legacyToWorld(scenePoint.x, scenePoint.z);
      assert.ok(Math.hypot(recoveredAtlasPoint.x - x, recoveredAtlasPoint.z - z) < 1e-9,
        `${road.id} scene/minimap road point maps back to its atlas coordinate`);
    }
  }
});

test('rendered asymmetric building offsets map back to their actual source-world positions', () => {
  const worldCenter = { x: 2841.5, z: 2460.25 };
  const width = 19.4, depth = 16.2, worldYaw = 0.63;
  const center = worldToLegacy(worldCenter.x, worldCenter.z);
  const sceneYaw = worldYawToLegacy(worldYaw);
  const localPoint = { x: 2.75, z: 5.1 };
  const renderedPoint = {
    x: center.x + Math.cos(sceneYaw) * localPoint.x + Math.sin(sceneYaw) * localPoint.z,
    z: center.z - Math.sin(sceneYaw) * localPoint.x + Math.cos(sceneYaw) * localPoint.z,
  };
  const renderedWorld = legacyToWorld(renderedPoint.x, renderedPoint.z);
  const expectedOffset = renderedLocalOffsetToWorld(worldYaw, localPoint.x, localPoint.z);

  assert.ok(Math.hypot(
    renderedWorld.x - (worldCenter.x + expectedOffset.x),
    renderedWorld.z - (worldCenter.z + expectedOffset.z),
  ) < 1e-9, 'the map, renderer and source-world collision projection share the reflected local frame');

  const sourceCorners = rotatedFootprintCorners(worldCenter.x, worldCenter.z, width, depth, worldYaw);
  const localCorners = rotatedFootprintCorners(center.x, center.z, width, depth, sceneYaw);
  const recoveredCorners = localCorners.map(corner => legacyToWorld(corner.x, corner.z));
  for (const corner of sourceCorners) {
    assert.ok(recoveredCorners.some(actual => Math.hypot(actual.x - corner.x, actual.z - corner.z) < 1e-9),
      'rendered parcel bounds remain aligned to source-world atlas footprints');
  }
});

test('minimap road culling retains crossing segments with distant vertices', () => {
  const player = { x: -900, z: 50 };
  const halfExtent = 157 / 1.12;
  const bounds = {
    minX: player.x - halfExtent,
    maxX: player.x + halfExtent,
    minZ: player.z - halfExtent,
    maxZ: player.z + halfExtent,
  };
  const downtownPortSegment = [
    { x: 0, z: 0 },
    { x: -1800, z: 100 },
    { x: -2200, z: -500 },
    { x: -1000, z: -2000 },
  ];

  assert.ok(downtownPortSegment.every(point => Math.abs(point.x - player.x) > 190 || Math.abs(point.z - player.z) > 190));
  assert.equal(polylineIntersectsBounds(downtownPortSegment, bounds, 5), true);
  assert.equal(polylineIntersectsBounds([{ x: 500, z: 500 }, { x: 700, z: 700 }], bounds, 5), false);
});

test('minimap land mask samples shared world coordinates through reflected local Z', () => {
  const pixels = sampleMinimapLandMask({
    centerX: 0,
    centerZ: 0,
    size: 3,
    displayWidth: 3,
    pixelsPerMeter: 1,
    localToWorld: (x, z) => ({ x: x + 100, z: 200 - z }),
    isLand: (x, z) => x >= 100 && z > 200,
  });
  const colors = Array.from({ length: 9 }, (_, index) => [...pixels.slice(index * 4, index * 4 + 3)]);
  assert.deepEqual(colors, [
    [57, 123, 131], [117, 135, 105], [117, 135, 105],
    [57, 123, 131], [57, 123, 131], [57, 123, 131],
    [57, 123, 131], [57, 123, 131], [57, 123, 131],
  ]);
});

test('north-up land mask samples source-world Z from top to bottom', () => {
  const pixels = sampleMinimapLandMask({
    centerX: 0,
    centerZ: 0,
    size: 3,
    displayWidth: 3,
    pixelsPerMeter: 1,
    localToWorld: (x, z) => ({ x, z }),
    isLand: (_x, z) => z < 0,
  });
  const land = [117, 135, 105], water = [57, 123, 131];
  const colors = Array.from({ length: 9 }, (_, index) => [...pixels.slice(index * 4, index * 4 + 3)]);
  assert.deepEqual(colors, [land, land, land, water, water, water, water, water, water]);
});
