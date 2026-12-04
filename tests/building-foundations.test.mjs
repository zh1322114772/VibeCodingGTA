import test from 'node:test';
import assert from 'node:assert/strict';
import { createBuildingFoundationSegments } from '../src/world/building-foundations.mjs';

const parcel = Object.freeze({ x: 12, z: -8, width: 12, depth: 18, rotation: 0, y: 4 });

test('flat building sites do not add retaining foundation faces', () => {
  assert.deepEqual(createBuildingFoundationSegments(parcel, () => parcel.y), []);
});

test('sloped sites follow the sampled grade and preserve the front entry opening', () => {
  const segments = createBuildingFoundationSegments(parcel, (_x, z) => 4 + (z + 8) * 0.14);
  assert.ok(segments.length > 8);
  assert.ok(segments.every(segment => Number.isFinite(segment.a.groundY)
    && Number.isFinite(segment.b.groundY)
    && segment.padY === parcel.y));

  const frontZ = parcel.z + parcel.depth / 2 + 0.3;
  const frontSegments = segments.filter(segment => Math.abs(segment.a.z - frontZ) < 1e-8
    && Math.abs(segment.b.z - frontZ) < 1e-8);
  assert.ok(frontSegments.length > 0);
  assert.ok(frontSegments.every(segment => Math.abs((segment.a.x + segment.b.x) / 2 - parcel.x) >= 1.4));
  assert.ok(segments.some(segment => Math.abs(segment.a.groundY - parcel.y) > 1));
});

test('rotated parcels remain deterministic and invalid input returns no geometry plan', () => {
  const rotated = { ...parcel, rotation: Math.PI / 4 };
  const sampler = (x, z) => 4 + x * 0.025 - z * 0.04;
  assert.deepEqual(
    createBuildingFoundationSegments(rotated, sampler),
    createBuildingFoundationSegments(rotated, sampler),
  );
  assert.deepEqual(createBuildingFoundationSegments(null, sampler), []);
  assert.deepEqual(createBuildingFoundationSegments(parcel, null), []);
});
