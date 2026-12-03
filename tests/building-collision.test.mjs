import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksWalking } from '../src/world/building-collision.mjs';
import { resolveCameraObstruction } from '../src/systems/camera-collision.mjs';

test('stepped house leaves its front recesses open but blocks the wing and porch', () => {
  const b = { id: 'parcel-v2-test', kit: 'detached-house', x: 0, z: 0, rotation: 0,
    width: 20, depth: 20, palette: 0 };
  assert.equal(blocksWalking(b, 8, 8, .48), false);
  assert.equal(blocksWalking(b, 0, 8, .48), true);
  assert.equal(blocksWalking(b, 0, 11, .48), true);
  assert.equal(blocksWalking(b, 8, 3, .48), true);
  assert.equal(blocksWalking(b, -3.2, 10.5, .1), true);
});

test('stepped house collision rotates with its visible geometry', () => {
  const b = { id: 'parcel-v2-test', kit: 'detached-house', x: 50, z: 30,
    rotation: Math.PI / 2, width: 20, depth: 20, palette: 0 };
  assert.equal(blocksWalking(b, 58, 22, .48), false);
  assert.equal(blocksWalking(b, 58, 30, .48), true);
});

test('other building collision retains its existing axis-aligned behavior', () => {
  const b = { id: 'legacy', x: 0, z: 0, w: 10, d: 20 };
  assert.equal(blocksWalking(b, 5.2, 0, .3), true);
  assert.equal(blocksWalking(b, 5.4, 0, .3), false);
});

test('camera can see out of a house recess but cannot pass through its wing', () => {
  const b = { id: 'parcel-v2-test', kit: 'detached-house', x: 0, z: 0, y: 0, h: 6,
    rotation: 0, width: 20, depth: 20, palette: 0, w: 20, d: 20 };
  const anchor = { x: 8, y: 1.7, z: 8 };
  const outside = resolveCameraObstruction(anchor, { x: 8, y: 2, z: 16 }, () => 0, [b]);
  const throughWing = resolveCameraObstruction(anchor, { x: 0, y: 2, z: 8 }, () => 0, [b]);
  assert.equal(outside.fraction, 1);
  assert.ok(throughWing.fraction > 0 && throughWing.fraction < 1);
});
