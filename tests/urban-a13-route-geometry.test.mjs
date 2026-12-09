import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUrbanA13RouteGeometry } from '../src/world/urban-a13-route-geometry.mjs';

const options = { columns: 6, rows: 5, origin: [10, -4], cellSizeM: 2, width: 2.4 };

function signedArea(quad) {
  return quad.reduce((sum, [x, z], index) => {
    const [nextX, nextZ] = quad[(index + 1) % quad.length];
    return sum + x * nextZ - nextX * z;
  }, 0) / 2;
}

test('simplifies straight route cells to endpoint cell centers and emits corridor geometry', () => {
  const result = buildUrbanA13RouteGeometry({ cells: [6, 7, 8, 9], startCell: 6, endCell: 9 }, options);
  assert.deepEqual(result.points, [[11, -1], [17, -1]]);
  assert.deepEqual(result.networkSegments, [{ a: [11, -1], b: [17, -1], width: 2.4 }]);
  assert.equal(result.quads.length, 3, 'corridor and square footprints cap its endpoints');
  assert.ok(result.quads.every(quad => quad.length === 4 && signedArea(quad) > 0));
  assert.ok(Object.isFrozen(result) && Object.isFrozen(result.points) && Object.isFrozen(result.quads));
  assert.ok(Object.isFrozen(result.points[0]) && Object.isFrozen(result.quads[0][0]));
  assert.ok(Object.isFrozen(result.networkSegments[0]) && Object.isFrozen(result.networkSegments[0].a));
});

test('preserves a corner as a simplified point and connects its two corridors', () => {
  const result = buildUrbanA13RouteGeometry({
    cells: [6, 7, 8, 14, 20], startCell: 6, endCell: 20,
  }, options);
  assert.deepEqual(result.points, [[11, -1], [15, -1], [15, 3]]);
  assert.equal(result.networkSegments.length, 2);
  assert.deepEqual(result.networkSegments.map(segment => [segment.a, segment.b]), [
    [[11, -1], [15, -1]], [[15, -1], [15, 3]],
  ]);
  assert.equal(result.quads.length, 5, 'two corridors and three junction/cap footprints');
  assert.ok(result.quads.every(quad => signedArea(quad) > 0));
});

test('retains both endpoints and the reversal point for a reversing route', () => {
  const result = buildUrbanA13RouteGeometry({
    cells: [6, 7, 6, 0], startCell: 6, endCell: 0,
  }, options);
  assert.deepEqual(result.points, [[11, -1], [13, -1], [11, -1], [11, -3]]);
  assert.deepEqual(result.networkSegments.map(({ a, b }) => [a, b]), [
    [[11, -1], [13, -1]], [[13, -1], [11, -1]], [[11, -1], [11, -3]],
  ]);
  assert.equal(result.quads.length, 7);
});

test('single-cell route retains its endpoint and creates a junction footprint', () => {
  const result = buildUrbanA13RouteGeometry({ cells: [8], startCell: 8, endCell: 8 }, options);
  assert.deepEqual(result.points, [[15, -1]]);
  assert.deepEqual(result.networkSegments, []);
  assert.equal(result.quads.length, 1);
  assert.ok(signedArea(result.quads[0]) > 0);
});

test('rejects invalid endpoints, non-neighbor steps, dimensions, and overlong routes', () => {
  assert.throws(() => buildUrbanA13RouteGeometry({ cells: [6, 8], startCell: 6, endCell: 8 }, options), TypeError);
  assert.throws(() => buildUrbanA13RouteGeometry({ cells: [6, 6], startCell: 6, endCell: 6 }, options), TypeError);
  assert.throws(() => buildUrbanA13RouteGeometry({ cells: [6, 7], startCell: 7, endCell: 7 }, options), TypeError);
  assert.throws(() => buildUrbanA13RouteGeometry({ cells: [6, 36], startCell: 6, endCell: 36 }, options), RangeError);
  assert.throws(() => buildUrbanA13RouteGeometry({
    cells: new Array(20_001).fill(0), startCell: 0, endCell: 0,
  }, options), RangeError);
  assert.throws(() => buildUrbanA13RouteGeometry({ cells: [6], startCell: 6, endCell: 6 }, {
    ...options, columns: 1_000_001,
  }), TypeError);
  assert.throws(() => buildUrbanA13RouteGeometry({ cells: [6], startCell: 6, endCell: 6 }, {
    ...options, width: 0,
  }), TypeError);
});
