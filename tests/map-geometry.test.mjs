import test from 'node:test';
import assert from 'node:assert/strict';
import { headingToMapRotation, rotatedFootprintCorners } from '../src/world/map-geometry.mjs';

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
