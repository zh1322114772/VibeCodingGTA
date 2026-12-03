import assert from 'node:assert/strict';
import test from 'node:test';
import { cameraRelativeFootMovement } from '../src/world/on-foot-controls.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9,
  `expected ${actual} to be close to ${expected}`);

test('on-foot left and right follow the camera screen directions', () => {
  const left = cameraRelativeFootMovement(0, { left: true });
  const right = cameraRelativeFootMovement(0, { right: true });
  close(left.x, -1);
  close(left.z, 0);
  close(right.x, 1);
  close(right.z, 0);
});

test('on-foot forward and strafe directions rotate with the camera', () => {
  const forward = cameraRelativeFootMovement(Math.PI / 2, { forward: true });
  const left = cameraRelativeFootMovement(Math.PI / 2, { left: true });
  close(forward.x, 1);
  close(forward.z, 0);
  close(left.x, 0);
  close(left.z, 1);
});

test('opposing movement inputs cancel', () => {
  assert.deepEqual(cameraRelativeFootMovement(0.73, {
    forward: true,
    back: true,
    left: true,
    right: true,
  }), { x: 0, z: 0 });
});
