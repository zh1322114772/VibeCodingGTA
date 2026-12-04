import assert from 'node:assert/strict';
import test from 'node:test';
import { drawRegionalAtlas } from '../src/world/atlas.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { buildingCollisionVolumes } from '../src/world/building-collision.mjs';
import { legacyToWorld, WORLD_MANIFEST, worldToLegacy } from '../src/world/manifest.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';
import { rotatedFootprintCorners, worldYawToLegacy } from '../src/world/map-geometry.mjs';

const MINIMAP_CENTER = [158, 158];
const MINIMAP_SCALE = 1.12;
const ATLAS_SIZE = { width: 1100, height: 1000 };
const ATLAS_PADDING = { x: 48, y: 36 };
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
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  const mapWidth = ATLAS_SIZE.width - ATLAS_PADDING.x * 2;
  const mapHeight = ATLAS_SIZE.height - ATLAS_PADDING.y * 2;
  return [
    ATLAS_PADDING.x + (world.x - minX) / (maxX - minX) * mapWidth,
    ATLAS_PADDING.y + (maxZ - world.z) / (maxZ - minZ) * mapHeight,
  ];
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
