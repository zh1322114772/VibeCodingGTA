import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCinemaLandmarkGeometry } from '../src/world/cinema-landmark-geometry.mjs';

test('cinema landmark is a bounded, colored high-detail instancing mesh', () => {
  const geometry = createCinemaLandmarkGeometry(THREE);
  const positions = geometry.getAttribute('position');
  const colors = geometry.getAttribute('color');
  assert.ok(positions.count > 4_000, `expected detailed facade geometry, got ${positions.count} vertices`);
  assert.equal(colors.count, positions.count);
  assert.ok(geometry.index.count > 6_000);
  assert.ok(geometry.boundingBox.min.x >= -0.57 && geometry.boundingBox.max.x <= 0.57);
  assert.ok(geometry.boundingBox.min.y >= 0 && geometry.boundingBox.max.y <= 1);
  assert.ok(geometry.boundingBox.min.z >= -0.57 && geometry.boundingBox.max.z <= 0.57);
  assert.ok(geometry.boundingSphere.radius < 1);
  geometry.dispose();
});

test('cinema landmark geometry requires the renderer geometry API', () => {
  assert.throws(() => createCinemaLandmarkGeometry(null), TypeError);
  assert.throws(() => createCinemaLandmarkGeometry({}), TypeError);
});
