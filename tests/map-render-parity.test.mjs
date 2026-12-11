import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAtlasTerrainCanvas,
  createRegionalAtlasProjection,
  drawRegionalAtlas,
  nearestRegionalAtlasDestination,
  REGIONAL_ATLAS_MAX_ZOOM,
  REGIONAL_ATLAS_MIN_ZOOM,
  regionalAtlasRoadWidthPixels,
} from '../src/world/atlas.mjs';
import { BUILDING_PARCELS, roofSilhouetteAllowance } from '../src/world/buildings.mjs';
import { buildingCollisionVolumes } from '../src/world/building-collision.mjs';
import { legacyToWorld, ROAD_EDGES, WORLD_MANIFEST, worldToLegacy } from '../src/world/manifest.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';
import { playerWorldMarkerMapRotation, rotatedFootprintCorners, worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { worldToMinimapCanvas } from '../src/ui/map-geometry.mjs';
import { regionalBuildingMapBound } from '../src/world/building-map-bounds.mjs';
import { cameraRelativeFootMovement } from '../src/world/on-foot-controls.mjs';

const MINIMAP_CENTER = [158, 158];
const MINIMAP_SCALE = 1.12;
const ATLAS_SIZE = { width: 1100, height: 1000 };
const ATLAS_PADDING = { x: 48, y: 36 };
const ATLAS_PROJECTION = createRegionalAtlasProjection(
  ATLAS_SIZE.width, ATLAS_SIZE.height, WORLD_MANIFEST.envelope, ATLAS_PADDING,
);
const BUILDING_FILL = 'rgba(240,229,200,.78)';

function rendererAndMapBound(parcel) {
  // Exercise the same bound factory called by main.js; map projections below
  // compare its output against the rendered collision-volume geometry.
  return regionalBuildingMapBound(parcel, {
    worldToLegacy,
    worldYawToLegacy,
    terrainHeight: () => 0,
    roofSilhouetteAllowance,
  });
}

function minimapPoint(x, z) {
  return [MINIMAP_CENTER[0] + x * MINIMAP_SCALE, MINIMAP_CENTER[1] + z * MINIMAP_SCALE];
}

function atlasPoint(x, z) {
  const world = legacyToWorld(x, z);
  return ATLAS_PROJECTION.project(world.x, world.z);
}

function polygonsFromFootprints(bound, project) {
  return (bound.mapFootprints ?? [bound]).map(footprint => {
    const x = footprint.x ?? bound.x, z = footprint.z ?? bound.z;
    return rotatedFootprintCorners(
      x, z, footprint.width, footprint.depth, footprint.rotation ?? bound.rotation ?? 0,
    ).map(point => project(point.x, point.z));
  });
}

function renderedComponentPolygons(bound, project) {
  return buildingCollisionVolumes(bound).map(volume => rotatedFootprintCorners(
    volume.x, volume.z, volume.w, volume.d, volume.rotation ?? 0,
  ).map(point => project(point.x, point.z)));
}

function captureAtlasBuildingPolygons(bound) {
  const polygons = [];
  let path = [];
  let buildingPath = false;
  const ctx = {
    fillStyle: '',
    beginPath() { path = []; buildingPath = this.fillStyle === BUILDING_FILL; },
    moveTo(x, y) { path.push([[x, y]]); },
    lineTo(x, y) { path.at(-1)?.push([x, y]); },
    closePath() {},
    fill() { if (buildingPath) polygons.push(...path); },
    clearRect() {}, fillRect() {}, drawImage() {}, save() {}, restore() {}, rect() {}, clip() {},
    stroke() {}, setLineDash() {}, arc() {}, fillText() {}, translate() {}, rotate() {}, clip() {},
    measureText(text) { return { width: text.length * 7 }; },
  };
  drawRegionalAtlas(ctx, {
    ...ATLAS_SIZE,
    envelope: WORLD_MANIFEST.envelope,
    regions: [], roads: [], terrainImage: {}, localToWorld: legacyToWorld,
    buildingBounds: [bound], scenicSpots: [], destinations: [],
    player: { x: bound.x, z: bound.z },
    car: { x: bound.x, z: bound.z },
    plane: { x: bound.x, z: bound.z },
    boat: { x: bound.x, z: bound.z },
  });
  return polygons;
}

function canonicalPolygon(polygon) {
  return polygon.map(([x, y]) => [Number(x.toFixed(5)), Number(y.toFixed(5))])
    .sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
}

function assertSamePolygons(actual, expected, context) {
  assert.equal(actual.length, expected.length, `${context}: polygon count`);
  const actualCanonical = actual.map(canonicalPolygon).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const expectedCanonical = expected.map(canonicalPolygon).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  assert.deepEqual(actualCanonical, expectedCanonical, context);
}

test('regional atlas preserves equal world scale on its square map envelope', () => {
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  const west = ATLAS_PROJECTION.project(minX, 0);
  const east = ATLAS_PROJECTION.project(maxX, 0);
  const north = ATLAS_PROJECTION.project(0, minZ);
  const south = ATLAS_PROJECTION.project(0, maxZ);
  const center = ATLAS_PROJECTION.project((minX + maxX) / 2, (minZ + maxZ) / 2);

  assert.ok(Math.abs((east[0] - west[0]) - (south[1] - north[1])) < 1e-9,
    'a square world envelope must retain square proportions inside a rectangular canvas');
  assert.deepEqual(center, [ATLAS_SIZE.width / 2, ATLAS_SIZE.height / 2]);
  assert.ok(Math.abs(ATLAS_PROJECTION.pixelsPerMeter - 0.0928) < 1e-9);
  assert.ok(north[1] < south[1], 'positive world Z is south, lower on the north-up atlas');
});

test('atlas and minimap both project positive world Z south', () => {
  const world = { x: 1350, z: 1750 };
  const minimapOrigin = worldToMinimapCanvas(world.x, world.z, world.x, world.z);
  const minimapSouth = worldToMinimapCanvas(world.x, world.z + 100, world.x, world.z);
  const atlasOrigin = ATLAS_PROJECTION.project(world.x, world.z);
  const atlasSouth = ATLAS_PROJECTION.project(world.x, world.z + 100);

  assert.ok(minimapSouth[1] > minimapOrigin[1]);
  assert.ok(atlasSouth[1] > atlasOrigin[1]);
});

test('atlas terrain texture samples north at the top and south at the bottom', () => {
  let imageData;
  const documentRef = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            createImageData(width, height) {
              imageData = { data: new Uint8ClampedArray(width * height * 4), width, height };
              return imageData;
            },
            putImageData(image) { imageData = image; },
          };
        },
      };
    },
  };
  createAtlasTerrainCanvas(documentRef, { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, (_x, z) => z > 0);
  const pixel = row => Array.from(imageData.data.slice(row * imageData.width * 4, row * imageData.width * 4 + 3));
  assert.deepEqual(pixel(0), [57, 123, 131], 'the atlas top samples northern negative Z water');
  assert.deepEqual(pixel(imageData.height - 1), [114, 131, 102], 'the atlas bottom samples shaded southern positive Z land');
});

test('regional atlas terrain distinguishes farm fields, forest stands and mountain relief', () => {
  let imageData;
  const documentRef = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            createImageData(width, height) {
              imageData = { data: new Uint8ClampedArray(width * height * 4), width, height };
              return imageData;
            },
            putImageData(image) { imageData = image; },
          };
        },
      };
    },
  };
  const resolution = 400;
  const envelope = { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 };
  createAtlasTerrainCanvas(documentRef, envelope, () => true, {
    resolution,
    elevationAt: (_x, z) => z < -2600 ? 460 - Math.abs(z + 3400) * 0.12 : 0,
    regions: [],
  });

  const pixelAt = (x, z) => {
    const column = Math.floor((x - envelope.minX) / (envelope.maxX - envelope.minX) * resolution);
    const row = Math.floor((z - envelope.minZ) / (envelope.maxZ - envelope.minZ) * resolution);
    const offset = (row * imageData.width + column) * 4;
    return Array.from(imageData.data.slice(offset, offset + 3));
  };
  const lowland = pixelAt(0, 0);
  assert.notDeepEqual(pixelAt(-3000, -400), lowland, 'Golden Valley reads as patterned crop and pasture');
  assert.notDeepEqual(pixelAt(2000, -2800), lowland, 'Pinewood reads as a connected forest stand');
  assert.notDeepEqual(pixelAt(100, -3400), lowland, 'the Northern Range shows elevation and contour shading');
});

test('regional atlas keeps major road classes readable at the whole-map zoom', () => {
  const scale = 0.001;
  const width = roadClass => regionalAtlasRoadWidthPixels({ roadClass, pavedWidthM: 7.6 }, scale);
  assert.ok(width('highway') > width('arterial'));
  assert.ok(width('arterial') > width('collector'));
  assert.ok(width('collector') > width('local'));
});

test('regional atlas unprojects world corners and canvas clicks through its centered inset', () => {
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  const worldPoints = [
    [(minX + maxX) / 2, (minZ + maxZ) / 2],
    [minX, minZ], [minX, maxZ], [maxX, minZ], [maxX, maxZ],
  ];
  for (const [x, z] of worldPoints) {
    const [canvasX, canvasY] = ATLAS_PROJECTION.project(x, z);
    assert.deepEqual(ATLAS_PROJECTION.unproject(canvasX, canvasY), { x, z });
  }

  const { bounds } = ATLAS_PROJECTION;
  assert.ok(Math.abs(bounds.x - 86) < 1e-9,
    'the square world is inset horizontally inside the 1100×1000 canvas');
  const canvasClicks = [
    [bounds.x, bounds.y],
    [bounds.x + bounds.width, bounds.y + bounds.height],
    [bounds.x + bounds.width * 0.37, bounds.y + bounds.height * 0.62],
  ];
  for (const [canvasX, canvasY] of canvasClicks) {
    const world = ATLAS_PROJECTION.unproject(canvasX, canvasY);
    const projected = ATLAS_PROJECTION.project(world.x, world.z);
    assert.ok(Math.abs(projected[0] - canvasX) < 1e-9);
    assert.ok(Math.abs(projected[1] - canvasY) < 1e-9);
  }
});

test('regional atlas project/unproject round trips at minimum and maximum zoom', () => {
  const envelope = { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 };
  const samples = [[-4200, 3600], [-250, 725], [4800, -4100]];
  for (const zoom of [REGIONAL_ATLAS_MIN_ZOOM, REGIONAL_ATLAS_MAX_ZOOM]) {
    const projection = createRegionalAtlasProjection(1100, 1000, envelope, undefined,
      { zoom, panX: 280, panZ: -190 });
    for (const [x, z] of samples) {
      const [canvasX, canvasY] = projection.project(x, z);
      const world = projection.unproject(canvasX, canvasY);
      assert.ok(Math.abs(world.x - x) < 1e-9, `zoom ${zoom}: world X round trip`);
      assert.ok(Math.abs(world.z - z) < 1e-9, `zoom ${zoom}: world Z round trip`);
    }
  }
});

test('regional atlas pan is clamped to the world at minimum and maximum zoom', () => {
  const envelope = { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 };
  const minimum = createRegionalAtlasProjection(1100, 1000, envelope, undefined,
    { zoom: REGIONAL_ATLAS_MIN_ZOOM, panX: 8000, panZ: -8000 });
  assert.equal(minimum.panX, 0, 'whole-world view cannot pan beyond the envelope');
  assert.equal(minimum.panZ, 0, 'whole-world view cannot pan beyond the envelope');

  const maximum = createRegionalAtlasProjection(1100, 1000, envelope, undefined,
    { zoom: REGIONAL_ATLAS_MAX_ZOOM, panX: 8000, panZ: -8000 });
  const maxPanX = (envelope.maxX - envelope.minX - maximum.bounds.width / maximum.pixelsPerMeter) / 2;
  const maxPanZ = (envelope.maxZ - envelope.minZ - maximum.bounds.height / maximum.pixelsPerMeter) / 2;
  assert.ok(Math.abs(maximum.panX - maxPanX) < 1e-9, 'positive pan stops at the eastern edge');
  assert.ok(Math.abs(maximum.panZ + maxPanZ) < 1e-9, 'negative pan stops at the northern edge');
});

test('regional atlas destination clicks use the transformed projection and reject gutters', () => {
  const envelope = { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 };
  const destination = { id: 'test-waypoint', center: [1250, -750] };
  const projection = createRegionalAtlasProjection(1100, 1000, envelope, undefined,
    { zoom: 4, panX: 200, panZ: -100 });
  const [canvasX, canvasY] = projection.project(...destination.center);
  assert.equal(nearestRegionalAtlasDestination(projection, canvasX, canvasY, [destination]), destination,
    'a click over the transformed destination selects its waypoint');
  assert.equal(nearestRegionalAtlasDestination(projection, 20, 20, [destination]), null,
    'canvas gutters outside the world view cannot select a waypoint');
  assert.equal(nearestRegionalAtlasDestination(projection, canvasX, canvasY, [destination], 0), destination,
    'a direct click can select an exact destination at zero tolerance');
});

test('regional atlas unprojection rejects non-finite canvas positions', () => {
  assert.throws(() => ATLAS_PROJECTION.unproject(Number.NaN, 0), RangeError);
  assert.throws(() => ATLAS_PROJECTION.unproject(0, Number.POSITIVE_INFINITY), RangeError);
});

test('regional atlas player arrow follows the minimap heading at four cardinals and in reverse', () => {
  const localPlayer = { x: -431.25, z: 267.5 };
  const worldPlayer = legacyToWorld(localPlayer.x, localPlayer.z);
  const expectedPosition = ATLAS_PROJECTION.project(worldPlayer.x, worldPlayer.z);
  const cases = [];
  for (const mode of ['onFoot', 'car', 'plane', 'boat']) {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      cases.push({ mode, yaw, speed: 4 });
      if (mode === 'car' || mode === 'boat') cases.push({ mode, yaw, speed: -4 });
    }
  }

  for (const playerMarker of cases) {
    const translations = [], rotations = [], paths = [];
    let path = null;
    const context = {
      clearRect() {}, fillRect() {}, drawImage() {}, save() {}, restore() {},
      beginPath() { path = []; paths.push(path); },
      moveTo(...point) { path.push(['M', ...point]); },
      lineTo(...point) { path.push(['L', ...point]); },
      closePath() { path.push(['Z']); },
      fill() {}, stroke() {}, setLineDash() {}, arc() {}, rect() {}, clip() {}, fillText() {},
      translate(x, y) { translations.push([x, y]); }, rotate(angle) { rotations.push(angle); },
      measureText(text) { return { width: text.length * 6 }; },
    };
    drawRegionalAtlas(context, {
      ...ATLAS_SIZE,
      envelope: WORLD_MANIFEST.envelope,
      regions: [], roads: [], terrainImage: {}, localToWorld: legacyToWorld,
      buildingBounds: [], scenicSpots: [], destinations: [],
      player: localPlayer, playerMarker,
      car: localPlayer, plane: localPlayer, boat: localPlayer,
    });

    assert.deepEqual(translations.at(-1), expectedPosition,
      `${playerMarker.mode} yaw=${playerMarker.yaw} speed=${playerMarker.speed}: player dot and arrow share the projected position`);
    const expectedRotation = playerWorldMarkerMapRotation(playerMarker);
    assert.ok(Math.abs(rotations.at(-1) - expectedRotation) < 1e-12,
      `${playerMarker.mode} yaw=${playerMarker.yaw} speed=${playerMarker.speed}: atlas uses minimap heading`);
    assert.deepEqual(paths.at(-1), [
      ['M', 0, -25], ['L', 6, 5], ['L', 0, 1], ['L', -6, 5], ['Z'],
    ], 'the atlas draws a direction arrow rather than a fixed north stem');

    const renderedTip = [
      expectedPosition[0] + Math.sin(expectedRotation) * 25,
      expectedPosition[1] - Math.cos(expectedRotation) * 25,
    ];
    const vehicle = playerMarker.mode !== 'onFoot';
    const reverse = (playerMarker.mode === 'car' || playerMarker.mode === 'boat') && playerMarker.speed < -0.05;
    const direction = reverse ? -1 : 1;
    const forwardSign = vehicle ? -1 : 1;
    const sourceWorldDirection = [
      forwardSign * direction * Math.sin(playerMarker.yaw),
      -forwardSign * direction * Math.cos(playerMarker.yaw),
    ];
    const expectedTip = [
      expectedPosition[0] + sourceWorldDirection[0] * 25,
      expectedPosition[1] + sourceWorldDirection[1] * 25,
    ];
    assert.ok(Math.hypot(renderedTip[0] - expectedTip[0], renderedTip[1] - expectedTip[1]) < 1e-9,
      'the rotated arrow tip follows the projected source-world travel vector');
  }
});

test('on-foot strafe movement and map arrow agree at every cardinal camera heading', () => {
  for (const cameraYaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const input of [{ forward: true }, { back: true }, { left: true }, { right: true }]) {
      const movement = cameraRelativeFootMovement(cameraYaw, input);
      const yaw = Math.atan2(movement.x, movement.z);
      const rotation = playerWorldMarkerMapRotation({ mode: 'onFoot', yaw, speed: 1 });
      const mapDirection = [Math.sin(rotation), -Math.cos(rotation)];
      const expectedWorldDirection = [movement.x, -movement.z];

      assert.ok(Math.hypot(mapDirection[0] - expectedWorldDirection[0],
        mapDirection[1] - expectedWorldDirection[1]) < 1e-9,
      `camera=${cameraYaw}, input=${JSON.stringify(input)}: arrow follows the actual reflected world movement`);
    }
  }
});

test('regional atlas road strokes follow authored pavement width at map scale', () => {
  const local = regionalAtlasRoadWidthPixels({ kind: 'local' }, 0.1);
  const highway = regionalAtlasRoadWidthPixels({ pavedWidthM: 15.2 }, 0.1);
  const zoomedOut = regionalAtlasRoadWidthPixels({ kind: 'local' }, 0.02);

  assert.ok(Math.abs(local - 0.76) < 1e-9, 'a 7.6 m local road should use its physical map width');
  assert.ok(Math.abs(highway - 1.52) < 1e-9, 'a 15.2 m highway should remain visibly wider');
  assert.equal(zoomedOut, 0.75, 'subpixel roads retain only a small readability floor');
});

test('regional atlas waypoint labels use the same centered projection as map content', () => {
  const labels = [];
  const context = {
    clearRect() {}, fillRect() {}, drawImage() {}, save() {}, restore() {}, beginPath() {},
    moveTo() {}, lineTo() {}, stroke() {}, setLineDash() {}, fill() {}, arc() {}, closePath() {}, rect() {}, clip() {},
    translate() {}, rotate() {},
    measureText(text) { return { width: text.length * 6 }; },
    fillText(text, x, y) { labels.push({ text, x, y }); },
  };
  const projection = createRegionalAtlasProjection(
    ATLAS_SIZE.width, ATLAS_SIZE.height, WORLD_MANIFEST.envelope, ATLAS_PADDING,
  );

  drawRegionalAtlas(context, {
    ...ATLAS_SIZE,
    envelope: WORLD_MANIFEST.envelope,
    regions: [], roads: [], terrainImage: {}, localToWorld: (x, z) => ({ x, z }),
    buildingBounds: [], scenicSpots: [], destinations: [],
    player: { x: 0, z: 0 }, car: { x: 0, z: 0 }, plane: { x: 0, z: 0 }, boat: { x: 0, z: 0 },
    destinationRoute: { points: [[0, 0], [1, 1]], distanceMeters: 1200 },
    destinationName: 'Sample',
  });

  assert.ok(labels.some(({ text, x, y }) => text === 'WAYPOINT / Sample / 1.2 KM'
    && x === projection.bounds.x + 17 && y === projection.bounds.y + 20));
});

test('generated diagonal commercial parcel matches renderer, local radar and atlas', () => {
  const parcel = BUILDING_PARCELS.find(item => item.kit === 'midrise-commercial'
    && Math.abs(Math.sin(item.rotation)) > 0.2 && Math.abs(Math.cos(item.rotation)) > 0.2);
  assert.ok(parcel, 'a generated diagonal commercial parcel exists');
  const bound = rendererAndMapBound(parcel);
  const rendererMapPolygons = renderedComponentPolygons(bound, minimapPoint);
  const minimapPolygons = polygonsFromFootprints(bound, minimapPoint);
  const atlasPolygons = captureAtlasBuildingPolygons(bound);
  assertSamePolygons(minimapPolygons, rendererMapPolygons, `${parcel.id}: local radar vs rendered shell`);
  assertSamePolygons(atlasPolygons, renderedComponentPolygons(bound, atlasPoint), `${parcel.id}: atlas vs rendered shell`);
});

test('asymmetric detached-house rendered parts appear at the same corners in both maps', () => {
  const parcel = BUILDING_PARCELS.find(item => item.kit === 'detached-house'
    && Math.abs(Math.sin(item.rotation)) > 0.2 && Math.abs(Math.cos(item.rotation)) > 0.2
    && residentialHouseLayout(item)?.wings.some(wing => Math.abs(wing.x) > 0.1));
  assert.ok(parcel, 'a generated diagonal detached house with an asymmetric wing exists');
  const bound = rendererAndMapBound(parcel);
  const minimapPolygons = polygonsFromFootprints(bound, minimapPoint);
  const atlasPolygons = captureAtlasBuildingPolygons(bound);

  const mismatches = [];
  for (const [label, actual, expected] of [
    ['local radar', minimapPolygons, renderedComponentPolygons(bound, minimapPoint)],
    ['atlas', atlasPolygons, renderedComponentPolygons(bound, atlasPoint)],
  ]) {
    try {
      assertSamePolygons(actual, expected, `${parcel.id}: ${label} must include every rendered house component`);
    } catch (error) {
      mismatches.push(error.message);
    }
  }
  assert.deepEqual(mismatches, [], mismatches.join('\n'));
});

test('local minimap projects reflected legacy parcel corners at their source-world positions', () => {
  const parcel = BUILDING_PARCELS.find(item => item.kit === 'midrise-commercial'
    && Math.abs(Math.sin(item.rotation)) > 0.2 && Math.abs(Math.cos(item.rotation)) > 0.2);
  assert.ok(parcel, 'a generated diagonal commercial parcel exists');
  const bound = rendererAndMapBound(parcel);
  const footprint = bound;
  const localCorners = rotatedFootprintCorners(
    footprint.x, footprint.z, footprint.width, footprint.depth, footprint.rotation,
  );
  const projectedFromScene = localCorners.map(corner => {
    const world = legacyToWorld(corner.x, corner.z);
    return worldToMinimapCanvas(world.x, world.z, parcel.center[0], parcel.center[1]);
  });
  const projectedFromWorld = rotatedFootprintCorners(
    parcel.center[0], parcel.center[1], parcel.width, parcel.depth, parcel.rotation,
  ).map(corner => worldToMinimapCanvas(corner.x, corner.z, parcel.center[0], parcel.center[1]));

  const canonical = points => points.map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))])
    .sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  assert.deepEqual(canonical(projectedFromScene), canonical(projectedFromWorld),
    `${parcel.id}: source-world and rendered parcel corners occupy the same north-up minimap pixels`);
});

test('four representative sites keep rendered roads and building corners within one minimap pixel', () => {
  const sites = [
    {
      name: 'downtown intersection',
      roadId: 'downtown-neon-mile',
      roadPoint: [1500, 1430],
      parcelId: 'parcel-v2-local-downtown-east-boulevard-51-1',
    },
    {
      name: 'angled neighborhood street',
      roadId: 'local-westbrook-east-loop',
      roadPoint: [-1110, 1050],
      parcelId: 'parcel-v2-local-westbrook-east-loop-3-2--1',
    },
    {
      name: 'legacy-to-regional boundary',
      roadId: 'downtown-neon-mile',
      roadPoint: [1915, 1866],
      parcelId: 'parcel-v2-local-neon-mile-arts-market-esplanade-5-1',
    },
    {
      name: 'rural road',
      roadId: 'local-golden-valley-farmstead-loop',
      roadPoint: [-2780, -360],
      parcelId: 'parcel-v2-local-golden-valley-farmstead-loop-3-1',
    },
  ];
  const maxErrorPx = 1;
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  for (const site of sites) {
    const road = ROAD_EDGES.find(edge => edge.id === site.roadId);
    assert.ok(road, `${site.name}: authored road exists`);
    assert.ok(road.points.some(([x, z]) => x === site.roadPoint[0] && z === site.roadPoint[1]),
      `${site.name}: reference point is on the authored road`);

    const parcel = BUILDING_PARCELS.find(item => item.id === site.parcelId);
    assert.ok(parcel, `${site.name}: reference parcel exists`);
    const bound = rendererAndMapBound(parcel);
    const center = site.roadPoint;

    // Regional roads are authored in source-world coordinates. Rendering them
    // through the reflected legacy scene and back must preserve their position
    // under the same north-up minimap projection used for parcel corners.
    const renderedRoadPoints = road.points.map(([x, z]) => {
      const local = worldToLegacy(x, z);
      const recovered = legacyToWorld(local.x, local.z);
      return worldToMinimapCanvas(recovered.x, recovered.z, center[0], center[1]);
    });
    for (let index = 0; index < road.points.length; index += 1) {
      const [x, z] = road.points[index];
      const expected = worldToMinimapCanvas(x, z, center[0], center[1]);
      assert.ok(distance(renderedRoadPoints[index], expected) <= maxErrorPx,
        `${site.name}: road point ${index} must stay within ${maxErrorPx} map pixel`);
    }

    // Compare the visible rendered component corners after world conversion
    // with the map's source-world parcel footprints, at this site's map zoom.
    const rendered = renderedComponentPolygons(bound, (x, z) => {
      const world = legacyToWorld(x, z);
      return worldToMinimapCanvas(world.x, world.z, center[0], center[1]);
    });
    const mapped = polygonsFromFootprints(bound, (x, z) => {
      const world = legacyToWorld(x, z);
      return worldToMinimapCanvas(world.x, world.z, center[0], center[1]);
    });
    assert.equal(mapped.length, rendered.length, `${site.name}: visible component count`);
    const unmatched = rendered.flatMap(polygon => {
      const match = mapped.find(candidate => candidate.length === polygon.length
        && polygon.every(point => candidate.some(other => distance(point, other) <= maxErrorPx)));
      return match ? [] : [polygon];
    });
    assert.deepEqual(unmatched, [], `${site.name}: every rendered corner maps within ${maxErrorPx} pixel`);

    // Exercise the atlas painter at the same acceptance sites. This compares
    // the polygons it actually emits with the visible shell/collision parts,
    // rather than only checking the shared footprint helper in isolation.
    const atlasPolygons = captureAtlasBuildingPolygons(bound);
    const atlasRendered = renderedComponentPolygons(bound, atlasPoint);
    const atlasUnmatched = atlasRendered.flatMap(polygon => {
      const match = atlasPolygons.find(candidate => candidate.length === polygon.length
        && polygon.every(point => candidate.some(other => distance(point, other) <= maxErrorPx)));
      return match ? [] : [polygon];
    });
    assert.equal(atlasPolygons.length, atlasRendered.length,
      `${site.name}: atlas paints every visible rendered building component`);
    assert.deepEqual(atlasUnmatched, [],
      `${site.name}: atlas rendered corners stay within ${maxErrorPx} pixel`);
  }
});
