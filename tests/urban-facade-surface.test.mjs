import test from 'node:test';
import assert from 'node:assert/strict';
import { urbanFacadeSurfaceStyle } from '../src/world/urban-facade-surface.mjs';

const KITS = ['office-tower', 'art-deco', 'midrise-commercial', 'apartment'];

test('urban building kits receive distinct surface families and stable material response', () => {
  const finishes = new Set();
  for (const kit of KITS) {
    const style = urbanFacadeSurfaceStyle(kit);
    assert.ok(style, `${kit} must have a facade surface`);
    assert.ok(style.roughness >= 0 && style.roughness <= 1);
    assert.ok(style.metalness >= 0 && style.metalness <= 1);
    assert.ok(style.bumpScale > 0);
    finishes.add(style.finish);
    assert.deepEqual(style, urbanFacadeSurfaceStyle(kit));
  }
  assert.equal(finishes.size, KITS.length);
  assert.equal(urbanFacadeSurfaceStyle('detached-house'), null);
});
