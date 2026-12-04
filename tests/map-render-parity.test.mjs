import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createRegionalAtlasProjection,
  drawRegionalAtlas,
  regionalAtlasRoadWidthPixels,
} from '../src/world/atlas.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { buildingCollisionVolumes } from '../src/world/building-collision.mjs';
import { legacyToWorld, WORLD_MANIFEST, worldToLegacy } from '../src/world/manifest.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';
import { rotatedFootprintCorners, worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { worldToMinimapCanvas } from '../src/ui/map-geometry.mjs';

const MINIMAP_CENTER = [158, 158];
const MINIMAP_SCALE = 1.12;
const ATLAS_SIZE = { width: 1100, height: 1000 };
const ATLAS_PADDING = { x: 48, y: 36 };
const ATLAS_PROJECTION = createRegionalAtlasProjection(
  ATLAS_SIZE.width, ATLAS_SIZE.height, WORLD_MANIFEST.envelope, ATLAS_PADDING,
);
const BUILDING_FILL = 'rgba(240,229,200,.78)';

function rendererAndMapBound(parcel) {
  const center = worldToLegacy(...parcel.center);
  const rotation = worldYawToLegacy(parcel.rotation);
  const layout = residentialHouseLayout(parcel);
  const mapFootprints = layout
    ? buildingCollisionVolumes({ ...parcel, x: center.x, z: center.z, rotation }).map(volume => ({
      x: volume.x,
      z: volume.z,
      width: volume.w,
      depth: volume.d,
      rotation: volume.rotation,
    }))
    : undefined;

  // This matches main.js regionalBuildingBounds construction: the legacy scene
  // center and yaw feed the renderer, minimap and atlas from one bound object.
  return {
    ...parcel,
    x: center.x,
    z: center.z,
    rotation,
    ...(mapFootprints ? { mapFootprints } : {}),
  };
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
    clearRect() {}, fillRect() {}, drawImage() {}, save() {}, restore() {},
    stroke() {}, setLineDash() {}, arc() {}, fillText() {},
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
  const north = ATLAS_PROJECTION.project(0, maxZ);
  const south = ATLAS_PROJECTION.project(0, minZ);
  const center = ATLAS_PROJECTION.project((minX + maxX) / 2, (minZ + maxZ) / 2);

  assert.ok(Math.abs((east[0] - west[0]) - (south[1] - north[1])) < 1e-9,
    'a square world envelope must retain square proportions inside a rectangular canvas');
  assert.deepEqual(center, [ATLAS_SIZE.width / 2, ATLAS_SIZE.height / 2]);
  assert.ok(Math.abs(ATLAS_PROJECTION.pixelsPerMeter - 0.0928) < 1e-9);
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

test('regional atlas unprojection rejects non-finite canvas positions', () => {
  assert.throws(() => ATLAS_PROJECTION.unproject(Number.NaN, 0), RangeError);
  assert.throws(() => ATLAS_PROJECTION.unproject(0, Number.POSITIVE_INFINITY), RangeError);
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
    moveTo() {}, lineTo() {}, stroke() {}, setLineDash() {}, fill() {}, arc() {}, closePath() {}, rect() {},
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
