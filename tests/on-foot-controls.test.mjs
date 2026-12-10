import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cameraRelativeFootMovement,
  footYawFromDisplacement,
  resolveFootMovementStep,
} from '../src/world/on-foot-controls.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9,
  `expected ${actual} to be close to ${expected}`);

test('on-foot left and right follow the camera screen directions', () => {
  const left = cameraRelativeFootMovement(0, { left: true });
  const right = cameraRelativeFootMovement(0, { right: true });
  close(left.x, 1);
  close(left.z, 0);
  close(right.x, -1);
  close(right.z, 0);
});

test('on-foot forward and strafe directions rotate with the camera', () => {
  const forward = cameraRelativeFootMovement(Math.PI / 2, { forward: true });
  const left = cameraRelativeFootMovement(Math.PI / 2, { left: true });
  close(forward.x, 1);
  close(forward.z, 0);
  close(left.x, 0);
  close(left.z, -1);
});

test('on-foot left always moves toward the left side of the camera at every cardinal heading', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const left = cameraRelativeFootMovement(yaw, { left: true });
    const right = cameraRelativeFootMovement(yaw, { right: true });
    const screenRight = { x: -Math.cos(yaw), z: Math.sin(yaw) };
    close(right.x, screenRight.x);
    close(right.z, screenRight.z);
    close(left.x, -screenRight.x);
    close(left.z, -screenRight.z);
  }
});

test('opposing movement inputs cancel', () => {
  assert.deepEqual(cameraRelativeFootMovement(0.73, {
    forward: true,
    back: true,
    left: true,
    right: true,
  }), { x: 0, z: 0 });
});

test('resolved foot steps report open, axis-blocked, and fully blocked displacement', () => {
  const position = { x: 10, z: 20 };
  const delta = { x: 1, z: 1 };
  const open = resolveFootMovementStep(position, delta, () => false);
  assert.deepEqual(open, { x: 11, z: 21, deltaX: 1, deltaZ: 1 });

  const xBlocked = resolveFootMovementStep(position, delta, (x, z) => x > position.x);
  assert.deepEqual(xBlocked, { x: 10, z: 21, deltaX: 0, deltaZ: 1 });

  const zBlocked = resolveFootMovementStep(position, delta, (x, z) => z > position.z);
  assert.deepEqual(zBlocked, { x: 11, z: 20, deltaX: 1, deltaZ: 0 });

  const fullyBlocked = resolveFootMovementStep(position, delta, () => true);
  assert.deepEqual(fullyBlocked, { x: 10, z: 20, deltaX: 0, deltaZ: 0 });
});

test('foot facing follows actual displacement and preserves facing at zero displacement', () => {
  close(footYawFromDisplacement(0, 1, 1.2), 0);
  close(footYawFromDisplacement(1, 0, 1.2), Math.PI / 2);
  close(footYawFromDisplacement(0, 0, -0.7), -0.7);
});
