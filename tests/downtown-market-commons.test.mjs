import test from 'node:test';
import assert from 'node:assert/strict';
import { createDowntownMarketCommonsPlan } from '../src/world/downtown-market-commons.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES, WORLD_MANIFEST, legacyToWorld, worldToLegacy } from '../src/world/manifest.mjs';

const FACE_ID = 'urban-block-f50c6b65';
const TARGET_FACE = extractUrbanBlockFaces(ROAD_EDGES, {
  parcels: BUILDING_PARCELS,
  designAccessibleEmptyFaces: true,
}).find(face => face.id === FACE_ID);
assert.ok(TARGET_FACE, 'the authored garden must stay anchored to its measured Downtown block');

const center = worldToLegacy(TARGET_FACE.centroid[0] - 12, TARGET_FACE.centroid[1] + 14);
const entrances = TARGET_FACE.plan.accessPoints.map(access => {
  const point = worldToLegacy(access.point[0], access.point[1]);
  return [point.x - center.x, point.z - center.z];
});
const plan = createDowntownMarketCommonsPlan({ center: [center.x, center.z], entrances });

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function rectangle(parcel) {
  const [x, z] = parcel.center, cosine = Math.cos(parcel.rotation), sine = Math.sin(parcel.rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const localX = sx * parcel.width / 2, localZ = sz * parcel.depth / 2;
    return [x + cosine * localX - sine * localZ, z + sine * localX + cosine * localZ];
  });
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1,
    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function pointPolygonDistance(point, polygon) {
  if (pointInPolygon(point, polygon)) return 0;
  let closest = Infinity;
  for (let index = 0; index < polygon.length; index += 1) {
    closest = Math.min(closest, pointSegmentDistance(point, polygon[index], polygon[(index + 1) % polygon.length]));
  }
  return closest;
}

function pathSegments(path) {
  const points = path.points.map(([x, z]) => [center.x + x, center.z + z]);
  const count = path.role === 'loop' ? points.length : points.length - 1;
  return Array.from({ length: count }, (_, index) => [points[index], points[(index + 1) % points.length]]);
}

function localToWorld(point) {
  return legacyToWorld(center.x + point[0], center.z + point[1]);
}

test('Downtown Market Commons is a detailed public-space plan with real sidewalk entries', () => {
  assert.equal(plan.id, 'downtown-market-commons');
  assert.equal(plan.name, 'Market Commons');
  assert.equal(plan.regionId, 'downtown');
  assert.equal(TARGET_FACE.parcelCount, 17, 'the garden must preserve the existing road-front building lots');
  assert.equal(plan.paths.filter(path => path.role === 'loop').length, 2);
  assert.equal(plan.paths.filter(path => path.role === 'entry').length, 2);
  assert.equal(plan.beds.length, 8);
  assert.equal(plan.trees.length, 48);
  assert.equal(plan.benches.length, 12);
  assert.equal(plan.lamps.length, 16);
  assert.equal(plan.colliders.length, 1 + plan.beds.length + plan.benches.length + plan.lamps.length);
  assert.deepEqual(plan.paths.filter(path => path.role === 'entry').map(path => path.points[0]), entrances);
});

test('commons paths and features stay within the urban face and clear its building parcels', () => {
  const worldParcels = BUILDING_PARCELS.filter(parcel => parcel.hub === TARGET_FACE.regionId
    && pointInPolygon(parcel.center, TARGET_FACE.polygon));
  const parcelPolygons = worldParcels.map(rectangle);

  for (const path of plan.paths) {
    const segments = pathSegments(path);
    for (const [a, b] of segments) {
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let step = 0; step <= steps; step += 1) {
        const t = step / Math.max(1, steps);
        const local = [a[0] - center.x + (b[0] - a[0]) * t, a[1] - center.z + (b[1] - a[1]) * t];
        const world = localToWorld(local);
        assert.ok(pointInPolygon([world.x, world.z], TARGET_FACE.polygon), `${path.id} escaped the block face`);
        for (let parcelIndex = 0; parcelIndex < parcelPolygons.length; parcelIndex += 1) {
          const distance = pointPolygonDistance([world.x, world.z], parcelPolygons[parcelIndex]);
          assert.ok(distance >= path.width / 2 + .2,
            `${path.id} clips ${worldParcels[parcelIndex].id} (clearance ${distance.toFixed(2)} m)`);
        }
      }
    }
  }

  for (const tree of plan.trees) {
    const world = localToWorld([tree.x, tree.z]);
    assert.ok(pointInPolygon([world.x, world.z], TARGET_FACE.polygon), `${tree.species} is outside the block`);
    for (const parcel of parcelPolygons) {
      assert.ok(pointPolygonDistance([world.x, world.z], parcel) >= 4,
        `${tree.species} overlaps a building parcel`);
    }
  }

  for (const collider of plan.colliders) {
    const world = localToWorld([collider.x, collider.z]);
    const clearanceRadius = Math.hypot(collider.width, collider.depth) / 2 + .25;
    assert.ok(pointInPolygon([world.x, world.z], TARGET_FACE.polygon), `${collider.id} is outside the block`);
    for (const parcel of parcelPolygons) {
      assert.ok(pointPolygonDistance([world.x, world.z], parcel) >= clearanceRadius,
        `${collider.id} overlaps a building parcel`);
    }
  }
});

test('commons plan is placed in the same world frame and remains deterministic', () => {
  const again = createDowntownMarketCommonsPlan({ center: [center.x, center.z], entrances });
  assert.deepEqual(again, plan);
  const worldCenter = legacyToWorld(...plan.center);
  assert.ok(pointInPolygon([worldCenter.x, worldCenter.z], TARGET_FACE.polygon));
  assert.ok(Math.abs(TARGET_FACE.area - 69_040.7495) < 1, 'the measured site identity should remain stable');
  assert.equal(WORLD_MANIFEST.legacyOrigin.reflectZ, true);
});
