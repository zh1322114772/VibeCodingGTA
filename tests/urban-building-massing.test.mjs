import test from 'node:test';
import assert from 'node:assert/strict';
import {
  urbanBuildingDimensionsAt,
  urbanBuildingShellGeometryData,
  urbanBuildingProfile,
  urbanBuildingShellTriangles,
} from '../src/world/urban-building-massing.mjs';

const CITY_KITS = ['office-tower', 'art-deco', 'midrise-commercial', 'apartment'];

test('core city kits use distinct, deterministic stepped massing profiles', () => {
  const signatures = new Set();
  for (const kit of CITY_KITS) {
    const profile = urbanBuildingProfile(kit);
    assert.ok(profile.length >= 3);
    assert.deepEqual(profile, urbanBuildingProfile(kit));
    assert.equal(profile[0].start, 0);
    assert.equal(profile.at(-1).end, 1);
    for (let index = 1; index < profile.length; index += 1) {
      assert.equal(profile[index - 1].end, profile[index].start);
      assert.ok(profile[index].width <= profile[index - 1].width);
      assert.ok(profile[index].depth <= profile[index - 1].depth);
    }
    assert.equal(urbanBuildingDimensionsAt(kit, 0).width, 1);
    assert.ok(urbanBuildingDimensionsAt(kit, .999).width < 1);
    const triangles = urbanBuildingShellTriangles(kit);
    const geometry = urbanBuildingShellGeometryData(kit);
    assert.deepEqual(triangles, urbanBuildingShellTriangles(kit));
    assert.deepEqual(geometry.positions, triangles);
    assert.equal(geometry.uvs.length, triangles.length / 3 * 2);
    assert.ok(geometry.uvs.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    assert.ok(triangles.length >= 72 && triangles.length % 9 === 0);
    assert.ok(triangles.every(Number.isFinite));
    for (let index = 0; index < triangles.length; index += 3) {
      const [x, y, z] = triangles.slice(index, index + 3);
      assert.ok(Math.abs(x) <= .5 && Math.abs(z) <= .5);
      assert.ok(y >= -.5 && y <= .5);
    }
    for (let index = 0; index < triangles.length; index += 9) {
      const a = triangles.slice(index, index + 3);
      const b = triangles.slice(index + 3, index + 6);
      const c = triangles.slice(index + 6, index + 9);
      const u = b.map((value, axis) => value - a[axis]);
      const v = c.map((value, axis) => value - a[axis]);
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      assert.ok(Math.hypot(...normal) > 1e-8, `${kit} must not contain degenerate faces`);
      if (Math.abs(normal[1]) > 1e-8) assert.ok(normal[1] > 0, `${kit} top faces point upward`);
      else assert.ok(normal[0] * (a[0] + b[0] + c[0]) + normal[2] * (a[2] + b[2] + c[2]) > 0,
        `${kit} facade faces point outwards`);
      const uv = geometry.uvs.slice(index / 3 * 2, index / 3 * 2 + 6);
      const uvArea = Math.abs((uv[2] - uv[0]) * (uv[5] - uv[1]) - (uv[3] - uv[1]) * (uv[4] - uv[0]));
      assert.ok(uvArea > 1e-10, `${kit} shell faces need non-degenerate texture coordinates`);
    }
    signatures.add(profile.map(section => `${section.width}:${section.depth}`).join('|'));
  }
  assert.equal(signatures.size, CITY_KITS.length);
});

test('unsupported building kits retain the standard rectangular shell', () => {
  assert.equal(urbanBuildingProfile('detached-house'), null);
  assert.deepEqual(urbanBuildingDimensionsAt('detached-house', .75), { width: 1, depth: 1 });
  assert.deepEqual(urbanBuildingShellTriangles('detached-house'), []);
  assert.deepEqual(urbanBuildingShellGeometryData('detached-house'), { positions: [], uvs: [] });
});

test('massing height lookup clamps to the profile and rejects invalid heights', () => {
  assert.deepEqual(urbanBuildingDimensionsAt('office-tower', -1), urbanBuildingDimensionsAt('office-tower', 0));
  assert.deepEqual(urbanBuildingDimensionsAt('office-tower', 2), urbanBuildingDimensionsAt('office-tower', 1));
  assert.throws(() => urbanBuildingDimensionsAt('office-tower', Number.NaN), RangeError);
});
