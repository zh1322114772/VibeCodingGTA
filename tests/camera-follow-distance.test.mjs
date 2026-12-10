import assert from 'node:assert/strict';
import test from 'node:test';
import { easeCameraFollowDistance } from '../src/systems/camera-follow-distance.mjs';

const FRAME = 1 / 60;

test('unobstructed third-person distance stays stable at 8.4 metres', () => {
  let distance = 8.4;
  for (let frame = 0; frame < 120; frame += 1)
    distance = easeCameraFollowDistance(distance, 8.4, FRAME);
  assert.equal(distance, 8.4);
});

test('obstruction eases inward monotonically without crossing the bounded target', () => {
  let distance = 8.4;
  for (let frame = 0; frame < 60; frame += 1) {
    const next = easeCameraFollowDistance(distance, 2, FRAME);
    assert.ok(next <= distance && next >= 2);
    distance = next;
  }
  assert.ok(distance > 2 && distance < 2.01,
    'the damped follow distance approaches the safe target without overshooting');
});

test('outward recovery is slower and remains bounded by the 8.4 metre default', () => {
  const inwardFirstStep = easeCameraFollowDistance(8.4, 2, FRAME);
  let distance = 2;
  const outwardFirstStep = easeCameraFollowDistance(distance, 8.4, FRAME);
  assert.ok(outwardFirstStep - distance < 8.4 - inwardFirstStep,
    'outward recovery uses the slower easing rate');

  for (let frame = 0; frame < 60; frame += 1) {
    const next = easeCameraFollowDistance(distance, 8.4, FRAME);
    assert.ok(next >= distance && next <= 8.4);
    distance = next;
  }
  assert.ok(distance < 8.4 && distance > 8.1,
    'recovery approaches the default smoothly rather than snapping to it');
});

test('follow distance clamps to the supported range and rejects invalid time steps', () => {
  assert.equal(easeCameraFollowDistance(12, 12, 0), 8.4);
  assert.equal(easeCameraFollowDistance(-1, -1, FRAME), 0);
  assert.throws(() => easeCameraFollowDistance(4, 8, -FRAME), RangeError);
  assert.throws(() => easeCameraFollowDistance(Number.NaN, 8, FRAME), RangeError);
});
