import test from 'node:test';
import assert from 'node:assert/strict';
import { headingToMapRotation, rotatedFootprintCorners } from '../src/world/map-geometry.mjs';
import { polylineIntersectsBounds } from '../src/ui/map-geometry.mjs';

test('map arrow rotation points along the player forward vector', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const forwardAxis of ['+z', '-z']) {
      const rotation = headingToMapRotation(yaw, forwardAxis);
      const mapForward = { x: Math.sin(rotation), y: -Math.cos(rotation) };
      const sign = forwardAxis === '+z' ? 1 : -1;
      const worldForwardOnMap = { x: sign * Math.sin(yaw), y: sign * Math.cos(yaw) };
      assert.ok(Math.abs(mapForward.x - worldForwardOnMap.x) < 1e-9);
      assert.ok(Math.abs(mapForward.y - worldForwardOnMap.y) < 1e-9);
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
