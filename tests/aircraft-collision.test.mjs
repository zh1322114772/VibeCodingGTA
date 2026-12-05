import test from 'node:test';
import assert from 'node:assert/strict';
import { buildingCollisionVolumes } from '../src/world/building-collision.mjs';
import { AIRCRAFT_COLLISION_FOOTPRINT, aircraftOverlapsCollisionVolumes, aircraftOverlapsObstacle } from '../src/world/aircraft-collision.mjs';

const aircraftAt = (x, z, y = 0, yaw = 0) => ({ x, z, y, yaw, ...AIRCRAFT_COLLISION_FOOTPRINT });

test('aircraft footprint collides with an obstacle that overlaps in XZ and height', () => {
  const plane = aircraftAt(0, 0, 4);
  const obstacle = { x: 0, z: 0, width: 2, depth: 2, rotation: 0, y: 5, height: 3 };

  assert.equal(aircraftOverlapsObstacle(plane, obstacle), true);
});

test('rotated obstacle AABB corner stays clear outside both oriented footprints', () => {
  const angle = Math.PI / 4;
  const plane = { x: 0, z: 0, y: 0, yaw: 0, width: 1, depth: 1,
    bottomOffset: 0, topOffset: 2 };
  const obstacle = { x: 3.5, z: 3.5, width: 10, depth: 2, rotation: angle, y: 0, height: 5 };

  assert.equal(aircraftOverlapsObstacle(plane, obstacle), false,
    'the point is inside the rotated obstacle AABB but outside its OBB');
});

test('aircraft passes just above an obstacle roof', () => {
  const plane = aircraftAt(0, 0, 8);
  const obstacle = { x: 0, z: 0, width: 8, depth: 8, y: 0, height: 5 };

  assert.equal(aircraftOverlapsObstacle(plane, obstacle), false,
    'aircraft bottom is above the roof, so horizontal overlap alone is insufficient');
});

test('aircraft collides when its vertical interval overlaps the obstacle', () => {
  const plane = aircraftAt(0, 0, 3);
  const obstacle = { x: 0, z: 0, width: 8, depth: 8, y: 5.5, height: 4 };

  assert.equal(aircraftOverlapsObstacle(plane, obstacle), true,
    'the plane vertical interval intersects the obstacle despite being above its base');
});

test('component-volume adapter keeps the open center between visible supports clear', () => {
  const plane = { x: 0, z: 0, y: 0, yaw: 0, width: 1, depth: 1,
    bottomOffset: 0, topOffset: 2 };
  const gantry = { id: 'test-gantry', kit: 'port-yard-detail', kind: 'gantryCrane',
    x: 0, z: 0, width: 11, depth: 4.5, y: 0, h: 10.5, rotation: 0 };
  const supports = buildingCollisionVolumes(gantry);

  assert.equal(aircraftOverlapsCollisionVolumes(plane, supports), false,
    'open gantry/canopy space stays traversable when only support components are supplied');
  assert.equal(aircraftOverlapsCollisionVolumes({ ...plane, x: supports[0].x, z: supports[0].z }, supports), true,
    'the same adapter still collides against a support occupying the aircraft footprint');
});

test('aircraft footprint checks circular collision volumes without square corners', () => {
  const plane = { x: 0, z: 0, y: 0, yaw: 0, width: 1, depth: 1,
    bottomOffset: 0, topOffset: 2 };
  const trunk = { x: 1, z: 1, y: 0, h: 4, shape: 'circle', radius: .2 };

  assert.equal(aircraftOverlapsCollisionVolumes(plane, [trunk]), false,
    'the trunk circle does not grow into its axis-aligned square corner');
  assert.equal(aircraftOverlapsCollisionVolumes(plane, [{ ...trunk, x: .6, z: 0 }]), true,
    'a circle overlapping the aircraft OBB still collides');
});
