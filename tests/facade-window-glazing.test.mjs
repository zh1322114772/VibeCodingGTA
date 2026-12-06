import test from 'node:test';
import assert from 'node:assert/strict';
import { facadeWindowGlazingPose, windowEmissiveIntensity } from '../src/world/facade-window-glazing.mjs';

test('facade glazing follows front and side window normals without changing the frame pose', () => {
  const front = facadeWindowGlazingPose({ x: 4, y: 12, z: 9, yaw: 0, sx: 1.4, sy: 1.5 });
  assert.deepEqual(front.position, [4, 12, 9.007]);
  assert.equal(front.yaw, 0);
  assert.ok(Math.abs(front.scale[0] - 1.064) < 1e-12);
  assert.ok(Math.abs(front.scale[1] - 1.14) < 1e-12);
  assert.equal(front.scale[2], 1);

  const side = facadeWindowGlazingPose({ x: 4, y: 12, z: 9, yaw: Math.PI / 2, sx: 1.4, sy: 1.5 });
  assert.ok(Math.abs(side.position[0] - 4.007) < 1e-12);
  assert.equal(side.position[1], 12);
  assert.ok(Math.abs(side.position[2] - 9) < 1e-12);
  assert.equal(side.yaw, Math.PI / 2);
});

test('window emission fades through daylight and stays bounded at night', () => {
  assert.equal(windowEmissiveIntensity(0), 0);
  assert.equal(windowEmissiveIntensity(0.5), 0.41);
  assert.equal(windowEmissiveIntensity(1), 0.82);
  assert.equal(windowEmissiveIntensity(2), 0.82);
  assert.equal(windowEmissiveIntensity(-1), 0);
});

test('facade glazing rejects invalid dimensions and lighting values', () => {
  assert.throws(() => facadeWindowGlazingPose({ x: 0, y: 0, z: 0, yaw: 0, sx: 0, sy: 1 }), RangeError);
  assert.throws(() => facadeWindowGlazingPose({ x: 0, y: 0, z: 0, yaw: NaN, sx: 1, sy: 1 }), RangeError);
  assert.throws(() => windowEmissiveIntensity(NaN), RangeError);
  assert.throws(() => windowEmissiveIntensity(0.5, -1), RangeError);
});
