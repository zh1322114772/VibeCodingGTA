import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createRenderPoseBuffer } from '../src/core/render-pose-buffer.mjs';

test('interpolates transform position, rotation, and scale, then restores simulation state', () => {
  const object = new THREE.Object3D();
  const buffer = createRenderPoseBuffer(THREE, [object]);

  buffer.beginStep();
  object.position.set(10, 4, -2);
  object.rotation.y = Math.PI / 2;
  object.scale.set(2, 3, 4);
  assert.equal(buffer.endStep(), true);

  assert.equal(buffer.apply(.25), .25);
  assert.deepEqual(object.position.toArray(), [2.5, 1, -.5]);
  assert.ok(Math.abs(object.rotation.y - Math.PI / 8) < 1e-9);
  assert.deepEqual(object.scale.toArray(), [1.25, 1.5, 1.75]);

  buffer.restore();
  assert.deepEqual(object.position.toArray(), [10, 4, -2]);
  assert.ok(Math.abs(object.rotation.y - Math.PI / 2) < 1e-9);
  assert.deepEqual(object.scale.toArray(), [2, 3, 4]);
});

test('snaps both poses across a gameplay-mode transition', () => {
  const object = new THREE.Object3D();
  let mode = 'onFoot';
  const buffer = createRenderPoseBuffer(THREE, [object], { getMode: () => mode });

  buffer.beginStep();
  object.position.x = 5;
  mode = 'car';
  assert.equal(buffer.endStep(), false);
  buffer.apply(0);
  assert.equal(object.position.x, 5);
  assert.equal(buffer.state.snappedForDiscontinuity, true);
});

test('snaps large teleports and supports an explicit reset after an external move', () => {
  const object = new THREE.Object3D();
  const buffer = createRenderPoseBuffer(THREE, [object], { teleportDistance: 12 });

  buffer.beginStep();
  object.position.x = 13;
  assert.equal(buffer.endStep(), false);
  buffer.apply(0);
  assert.equal(object.position.x, 13);

  object.position.set(-40, 2, 8);
  buffer.snap();
  buffer.apply(0);
  assert.deepEqual(object.position.toArray(), [-40, 2, 8]);
});

test('interpolates independent player, vehicle, and camera objects without linking their state', () => {
  const avatar = new THREE.Object3D();
  const vehicle = new THREE.Object3D();
  const camera = new THREE.PerspectiveCamera();
  const buffer = createRenderPoseBuffer(THREE, [avatar, vehicle, camera]);

  buffer.beginStep();
  avatar.position.x = 2;
  vehicle.position.z = -8;
  camera.position.y = 6;
  buffer.endStep();
  buffer.apply(.5);

  assert.equal(avatar.position.x, 1);
  assert.equal(vehicle.position.z, -4);
  assert.equal(camera.position.y, 3);
});

test('rejects invalid objects and teleport thresholds', () => {
  assert.throws(() => createRenderPoseBuffer({}, []), TypeError);
  assert.throws(() => createRenderPoseBuffer(THREE, [{}]), TypeError);
  assert.throws(() => createRenderPoseBuffer(THREE, [], { teleportDistance: 0 }), RangeError);
});
