import test from 'node:test';
import assert from 'node:assert/strict';
import { groundSurfaceVertexPositions } from '../src/world/ground-surface-vertices.mjs';

test('grounded surface triangles follow the sampled terrain at every vertex', () => {
  const positions = new Float32Array([2, -0.105, 3, 10, -0.105, -4]);
  const result = groundSurfaceVertexPositions(positions, (x, z) => x * 0.25 - z * 0.5, 0.04);
  assert.equal(result, positions);
  assert.ok(Math.abs(positions[1] - -0.96) < 1e-6);
  assert.ok(Math.abs(positions[4] - 4.54) < 1e-6);
  assert.deepEqual([positions[0], positions[2], positions[3], positions[5]], [2, 3, 10, -4]);
});

test('grounded surface alignment rejects invalid buffers and terrain samples', () => {
  assert.throws(() => groundSurfaceVertexPositions([0, 0, 0], () => 0), TypeError);
  assert.throws(() => groundSurfaceVertexPositions(new Float32Array([0, 0]), () => 0), TypeError);
  assert.throws(() => groundSurfaceVertexPositions(new Float32Array([0, 0, 0]), () => NaN), RangeError);
});
