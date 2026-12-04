import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { LANDMARKS } from '../src/world/landmarks.mjs';
import { legacyToWorld, ROAD_EDGES, worldToLegacy } from '../src/world/manifest.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';

function parkPoint(park, x, z) {
  const cosine = Math.cos(park.rotation), sine = Math.sin(park.rotation);
  return { x: park.center[0] + cosine * x + sine * z, z: park.center[1] - sine * x + cosine * z };
}

function rectangleAxes(rectangle) {
  return [
    [Math.cos(rectangle.rotation), -Math.sin(rectangle.rotation)],
    [Math.sin(rectangle.rotation), Math.cos(rectangle.rotation)],
  ];
}

function rectanglesOverlap(first, second, clearance = 0) {
  const axes = [...rectangleAxes(first), ...rectangleAxes(second)];
  for (const [axisX, axisZ] of axes) {
    const centerDistance = Math.abs((second.x - first.x) * axisX + (second.z - first.z) * axisZ);
    const radius = rectangle => {
      const [widthAxis, depthAxis] = rectangleAxes(rectangle);
      return rectangle.width / 2 * Math.abs(widthAxis[0] * axisX + widthAxis[1] * axisZ)
        + rectangle.depth / 2 * Math.abs(depthAxis[0] * axisX + depthAxis[1] * axisZ);
    };
    if (centerDistance >= radius(first) + radius(second) + clearance) return false;
  }
  return true;
}

function distanceToSegment(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared)) : 0;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

test('Lantern Garden is a deterministic, connected public space with more than 100 m² of programmed land', () => {
  const park = createNeonMileGardenPlan();
  assert.deepEqual(park, createNeonMileGardenPlan());
  assert.equal(park.id, 'neon-mile-lantern-garden');
  assert.deepEqual(park.center, [1090, -740]);
  assert.ok(park.width * park.depth > 100);
  assert.equal(park.trees.length, 8);
  assert.equal(park.beds.length, 6);
  assert.ok(park.beds.every(bed => bed.shrubs.length >= 6 && bed.flowers.length >= 3));
  assert.deepEqual(park.paths.map(path => path.id), [
    'main-promenade', 'garden-loop', 'north-entry', 'south-entry', 'outer-sidewalk',
  ]);
  assert.equal(park.paths.find(path => path.id === 'outer-sidewalk').role, 'sidewalk');
  assert.ok(park.colliders.some(collider => collider.id === 'fountain'));
  assert.ok(park.gates.length >= 3);
});

test('the garden fits the open Neon Mile block and its frontage walkway clears road and building footprints', () => {
  const park = createNeonMileGardenPlan();
  const sceneOutline = park.outline.map(([x, z]) => parkPoint(park, x, z));
  const roadSegments = ROAD_EDGES.flatMap(edge => edge.points.slice(1).map((point, index) => {
    const a = worldToLegacy(...edge.points[index]), b = worldToLegacy(...point);
    return { edge, a, b };
  }));

  for (let x = -park.width / 2 + 2; x < park.width / 2; x += 4) {
    for (let z = -park.depth / 2 + 2; z < park.depth / 2; z += 4) {
      const scene = parkPoint(park, x, z);
      for (const { edge, a, b } of roadSegments) {
        assert.ok(distanceToSegment(scene.x, scene.z, a.x, a.z, b.x, b.z)
          > roadHalfWidth(edge) + 0.4, `park surface clears ${edge.id}`);
      }
    }
  }

  const parkRect = { x: park.center[0], z: park.center[1], width: park.width, depth: park.depth, rotation: park.rotation };
  for (const parcel of BUILDING_PARCELS) {
    const center = worldToLegacy(...parcel.center);
    const building = {
      x: center.x + Math.sin(parcel.rotation) * 1.4,
      z: center.z + Math.cos(parcel.rotation) * 1.4,
      width: parcel.width,
      depth: parcel.depth + 2.8,
      rotation: parcel.rotation,
    };
    assert.equal(rectanglesOverlap(parkRect, building, 0.5), false, `${parcel.id} remains clear of the park`);
  }
  for (const landmark of LANDMARKS) {
    const center = worldToLegacy(...landmark.center);
    assert.equal(rectanglesOverlap(parkRect, {
      x: center.x, z: center.z, width: landmark.width, depth: landmark.depth, rotation: 0,
    }, 0.5), false, `${landmark.name} remains clear of the park`);
  }

  const sidewalk = park.paths.find(path => path.id === 'outer-sidewalk');
  assert.ok(sidewalk.points.length >= 2);
  const frontageRoad = ROAD_EDGES.find(edge => edge.id === park.accessRoadId);
  assert.ok(frontageRoad, 'a named public road must front the park walkway');
  for (const [x, z] of sidewalk.points) {
    const scene = parkPoint(park, x, z), raw = legacyToWorld(scene.x, scene.z);
    for (let index = 1; index < frontageRoad.points.length; index += 1) {
      assert.ok(distanceToSegment(raw.x, raw.z, ...frontageRoad.points[index - 1], ...frontageRoad.points[index])
        >= roadHalfWidth(frontageRoad) - 0.05, 'the promenade sidewalk stays outside the road surface');
    }
  }
  assert.ok(sceneOutline.length >= 8);
});

test('the path network preserves a clear walking route from three road gates to the central plaza', () => {
  const park = createNeonMileGardenPlan();
  const primary = park.paths.find(path => path.id === 'main-promenade');
  const width = primary.width;
  assert.ok(width >= 1.4);
  for (const gate of [[22, -24], [22, 0], [22, 24]]) {
    assert.ok(park.gates.some(([x, z]) => Math.hypot(x - gate[0], z - gate[1]) < 0.01));
    assert.ok(park.paths.some(path => path.points.some(([x, z]) => Math.hypot(x - gate[0], z - gate[1]) < 1.6)));
  }
  assert.ok(park.plaza.radius > 6);
  assert.ok(park.fountain.basinRadius < park.plaza.radius);
});

test('every garden path keeps player-width clearance from beds, benches, lamps, fountain, and stone edges', () => {
  const park = createNeonMileGardenPlan();
  for (const path of park.paths) {
    const segmentCount = path.role === 'loop' ? path.points.length : path.points.length - 1;
    for (let index = 0; index < segmentCount; index += 1) {
      const start = path.points[index], end = path.points[(index + 1) % path.points.length];
      const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const samples = Math.max(1, Math.ceil(length / 0.5));
      for (let sample = 0; sample <= samples; sample += 1) {
        const t = sample / samples;
        const x = start[0] + (end[0] - start[0]) * t;
        const z = start[1] + (end[1] - start[1]) * t;
        for (const collider of park.colliders) {
          const yaw = collider.yaw || 0;
          const dx = x - collider.x, dz = z - collider.z;
          const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
          const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
          const clear = Math.abs(localX) >= collider.width / 2 + path.width / 2
            || Math.abs(localZ) >= collider.depth / 2 + path.width / 2;
          assert.ok(clear, `${path.id} overlaps ${collider.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
  }
});
