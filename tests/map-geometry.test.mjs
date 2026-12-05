import test from 'node:test';
import assert from 'node:assert/strict';
import { headingToMapRotation, playerMarkerMapRotation, playerWorldMarkerMapRotation as runtimePlayerWorldMarkerMapRotation, renderedLocalOffsetToWorld, rotatedFootprintCorners, worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { polylineIntersectsBounds } from '../src/ui/map-geometry.mjs';
import { minimapRoadCullMarginMeters, minimapRoadWidthPixels, playerWorldMarkerMapRotation, worldToMinimapCanvas } from '../src/ui/map-geometry.mjs';
import { sampleMinimapLandMask } from '../src/ui/minimap-terrain.mjs';
import {
  cameraRelativeFootMovement,
  footYawFromDisplacement,
  resolveFootMovementStep,
} from '../src/world/on-foot-controls.mjs';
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

test('local radar road strokes use authored paved width at its source-world scale', () => {
  assert.ok(Math.abs(minimapRoadWidthPixels({ pavedWidthM: 15.2 }) - 17.024) < 1e-9,
    'a 15.2 m highway renders at the 1.12 px/m radar scale');
  assert.ok(Math.abs(minimapRoadWidthPixels({ pavedWidthM: 7.6 }) - 8.512) < 1e-9,
    'a 7.6 m local road retains its narrower world width');
  assert.equal(minimapRoadWidthPixels({ pavedWidthM: 7.6 }, 0.1), 2.5,
    'subpixel roads use a small readability floor when zoomed out');
  assert.throws(() => minimapRoadWidthPixels({ pavedWidthM: 0 }), RangeError);
  assert.throws(() => minimapRoadWidthPixels({ pavedWidthM: 7.6 }, 0), RangeError);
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

test('atlas and minimap use the same reflected player marker rotation', () => {
  for (const mode of ['onFoot', 'car', 'plane', 'boat']) {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      for (const speed of [-4, 0, 4]) {
        assert.ok(Math.abs(runtimePlayerWorldMarkerMapRotation({ mode, yaw, speed })
          - playerWorldMarkerMapRotation({ mode, yaw, speed })) < 1e-12,
        `${mode} yaw=${yaw} speed=${speed}`);
      }
    }
  }
});

test('runtime minimap arrow follows camera-relative foot travel and signed vehicle motion through the screen projection', () => {
  const center = { x: 2841.5, z: 2460.25 };
  const scale = 1.12;
  const projectTravel = (localX, localZ) => {
    const worldCenter = legacyToWorld(center.x, center.z);
    const worldAfter = legacyToWorld(center.x + localX, center.z + localZ);
    const originPixel = worldToMinimapCanvas(worldCenter.x, worldCenter.z, worldCenter.x, worldCenter.z);
    const travelPixel = worldToMinimapCanvas(worldAfter.x, worldAfter.z, worldCenter.x, worldCenter.z);
    return [(travelPixel[0] - originPixel[0]) / scale, (travelPixel[1] - originPixel[1]) / scale];
  };
  const markerPixelDirection = (mode, yaw, speed) => {
    const rotation = playerWorldMarkerMapRotation({ mode, yaw, speed });
    // This is the tip vector produced by the live Canvas path: rotate a
    // triangle authored with its tip at (0, -1) around the fixed map center.
    return [Math.sin(rotation), -Math.cos(rotation)];
  };
  const assertDirection = (actual, expected, context) => {
    const magnitude = Math.hypot(...expected);
    assert.ok(magnitude > 0, `${context}: nonzero runtime movement`);
    assert.ok(Math.abs(actual[0] - expected[0] / magnitude) < 1e-9, `${context}: canvas X`);
    assert.ok(Math.abs(actual[1] - expected[1] / magnitude) < 1e-9, `${context}: canvas Y`);
  };

  for (const cameraYaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const input of [
      { forward: true }, { back: true }, { left: true }, { right: true },
    ]) {
      const travel = cameraRelativeFootMovement(cameraYaw, input);
      // main.js sets avatar yaw from the actual input vector before it draws
      // the marker, then legacyToWorld reflects scene Z into source-world Z.
      const yaw = Math.atan2(travel.x, travel.z);
      assertDirection(markerPixelDirection('onFoot', yaw, Math.hypot(travel.x, travel.z)),
        projectTravel(travel.x, travel.z), `on foot camera=${cameraYaw} input=${JSON.stringify(input)}`);
    }
  }

  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const speed of [4, -4]) {
      // main.js advances cars along local -Z; negative speed is reverse.
      const localTravel = [-Math.sin(yaw) * speed, -Math.cos(yaw) * speed];
      assertDirection(markerPixelDirection('car', yaw, speed),
        projectTravel(...localTravel), `car yaw=${yaw} speed=${speed}`);
    }
  }

  const worldCenter = legacyToWorld(center.x, center.z);
  assert.deepEqual(worldToMinimapCanvas(worldCenter.x, worldCenter.z, worldCenter.x, worldCenter.z), [158, 158],
    'the live player position and fixed marker center use the same north-up projection');
});

test('on-foot minimap arrow follows post-collision displacement and keeps prior facing when blocked', () => {
  const start = { x: 10, z: 20 }, delta = { x: 1, z: 1 };
  const cases = [
    { name: 'open step', blocked: () => false, expected: [1, 1] },
    { name: 'blocked X axis', blocked: x => x > start.x, expected: [0, 1] },
    { name: 'blocked Z axis', blocked: (_x, z) => z > start.z, expected: [1, 0] },
  ];

  for (const scenario of cases) {
    const step = resolveFootMovementStep(start, delta, scenario.blocked);
    const yaw = footYawFromDisplacement(step.deltaX, step.deltaZ, 0.37);
    const rotation = playerWorldMarkerMapRotation({ mode: 'onFoot', yaw, speed: 1 });
    const arrowDirection = [Math.sin(rotation), -Math.cos(rotation)];
    const projectedTravel = [scenario.expected[0], -scenario.expected[1]];
    const length = Math.hypot(...projectedTravel);
    assert.ok(Math.hypot(arrowDirection[0] - projectedTravel[0] / length,
      arrowDirection[1] - projectedTravel[1] / length) < 1e-9,
    `${scenario.name}: arrow follows the actual post-collision world displacement`);
  }

  const fullyBlocked = resolveFootMovementStep(start, delta, () => true);
  const retainedYaw = footYawFromDisplacement(fullyBlocked.deltaX, fullyBlocked.deltaZ, 0.37);
  assert.equal(retainedYaw, 0.37, 'a fully blocked step preserves the last facing');
  const retainedRotation = playerWorldMarkerMapRotation({ mode: 'onFoot', yaw: retainedYaw, speed: 0 });
  assert.ok(Math.abs(retainedRotation - playerWorldMarkerMapRotation({ mode: 'onFoot', yaw: 0.37, speed: 0 })) < 1e-12,
    'a stationary marker continues to use the preserved avatar facing');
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

test('rotated map footprints reject degenerate and non-finite parcel bounds', () => {
  for (const args of [
    [0, 0, 0, 4, 0],
    [0, 0, 4, -1, 0],
    [0, Number.NaN, 4, 4, 0],
    [0, 0, 4, 4, Number.POSITIVE_INFINITY],
  ]) {
    assert.throws(() => rotatedFootprintCorners(...args), RangeError);
  }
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

test('road culling includes exact rectangle edges and expanded-boundary tangencies', () => {
  const bounds = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
  assert.equal(polylineIntersectsBounds([{ x: -5, z: -5 }, { x: 0, z: 0 }], bounds), true,
    'a segment ending exactly at a rectangle corner is retained');
  assert.equal(polylineIntersectsBounds([{ x: -5, z: 0 }, { x: 15, z: 0 }], bounds), true,
    'a segment running along a rectangle edge is retained');
  assert.equal(polylineIntersectsBounds([{ x: 2, z: 10 }, { x: 8, z: 10 }], bounds), true,
    'a segment on the far edge is retained');
  assert.equal(polylineIntersectsBounds([{ x: 2, z: 12 }, { x: 8, z: 12 }], bounds, 2), true,
    'a segment tangent to the margin-expanded edge is retained');
  assert.equal(polylineIntersectsBounds([{ x: 2, z: 12.001 }, { x: 8, z: 12.001 }], bounds, 2), false,
    'a segment just beyond the expanded edge is culled');
  assert.equal(polylineIntersectsBounds([{ x: 0, z: 0 }, { x: 0, z: 0 }], bounds), true,
    'a degenerate segment on the boundary is retained');
  assert.equal(polylineIntersectsBounds([{ x: Number.NaN, z: 0 }, { x: 12, z: 12 }], bounds), false,
    'a non-finite segment is ignored');
});

test('local radar culling keeps a wide road whose rendered stroke overlaps the clipped map edge', () => {
  const pixelsPerMeter = 1.12;
  const mapRadiusPixels = 157;
  const mapHalfExtentMeters = mapRadiusPixels / pixelsPerMeter;
  const road = { pavedWidthM: 15.2 };
  const halfStrokeMeters = minimapRoadWidthPixels(road, pixelsPerMeter) / (2 * pixelsPerMeter);
  const bounds = {
    minX: -mapHalfExtentMeters,
    maxX: mapHalfExtentMeters,
    minZ: -mapHalfExtentMeters,
    maxZ: mapHalfExtentMeters,
  };
  const centerline = mapHalfExtentMeters + 7;
  const segment = [{ x: centerline, z: -5 }, { x: centerline, z: 5 }];

  assert.ok(centerline * pixelsPerMeter - halfStrokeMeters * pixelsPerMeter < mapRadiusPixels,
    'the 17.024px rendered road stroke reaches inside the 157px circular clip');
  assert.equal(polylineIntersectsBounds(segment, bounds, 5), false,
    'the previous fixed 5m margin wrongly discarded this still-visible road edge');
  assert.equal(minimapRoadCullMarginMeters(road, pixelsPerMeter), 7.6,
    'the cull margin reaches the rendered road half-stroke');
  assert.equal(polylineIntersectsBounds(segment, bounds, minimapRoadCullMarginMeters(road, pixelsPerMeter)), true,
    'runtime culling retains the segment while its stroke overlaps the clipped map edge');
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
