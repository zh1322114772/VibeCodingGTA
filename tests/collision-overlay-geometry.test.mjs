import test from 'node:test';
import assert from 'node:assert/strict';
import { COLLISION_OVERLAY_MAX_SEGMENTS, createCollisionOverlayGeometry } from '../src/world/collision-overlay-geometry.mjs';

const box = (overrides = {}) => ({
  id: 'test-building', x: 10, z: 20, y: 3, width: 2, depth: 4, h: 6, rotation: 0,
  ...overrides,
});

test('collision overlay emits deterministic line-list boxes with stable collider identities', () => {
  const bounds = [box(), box({ id: 'tree-2', x: -8, y: 1 })];
  const first = createCollisionOverlayGeometry(bounds);
  const second = createCollisionOverlayGeometry(bounds);
  assert.deepEqual([...first.positions], [...second.positions]);
  assert.deepEqual(first.colliderIds, ['test-building', 'tree-2']);
  assert.deepEqual(first.colliderIds, second.colliderIds);
  assert.equal(first.segmentCount, 24);
  assert.equal(first.positions.length, first.segmentCount * 6);
  assert.equal(first.invalidCount, 0);
  assert.equal(first.truncatedCount, 0);
  assert.equal(COLLISION_OVERLAY_MAX_SEGMENTS, 12_288);
});

test('collision overlay respects rotated X/Z footprints and lower/upper collision heights', () => {
  const vertices = createCollisionOverlayGeometry([box({ rotation: Math.PI / 2 })]).positions;
  const point = index => [...vertices.slice(index * 3, index * 3 + 3)];

  // The first bottom edge rotates around Y with the runtime/map X/Z convention.
  assert.deepEqual(point(0), [8, 3, 21]);
  assert.deepEqual(point(1), [8, 3, 19]);
  // Bottom and top loops close, and the final four edges are vertical.
  assert.deepEqual(point(8), [8, 9, 21]);
  assert.deepEqual(point(16), [8, 3, 21]);
  assert.deepEqual(point(17), [8, 9, 21]);
  assert.ok([...vertices].every(Number.isFinite));
});

test('collision overlay accepts legacy w/d bound dimensions used by the collision index', () => {
  const result = createCollisionOverlayGeometry([{ id: 'legacy-bound', x: 1, z: 2, y: 0, w: 3, d: 5, h: 4, rotation: 0 }]);
  assert.deepEqual(result.colliderIds, ['legacy-bound']);
  assert.equal(result.segmentCount, 12);
  assert.deepEqual([...result.positions.slice(0, 6)], [-.5, 0, -.5, 2.5, 0, -.5]);
});

test('malformed and Float32-overflow bounds are skipped without emitting non-finite vertices', () => {
  const result = createCollisionOverlayGeometry([
    box(),
    box({ id: 'nan', x: Number.NaN }),
    box({ id: 'missing-depth', depth: undefined }),
    box({ id: 'zero-height', h: 0 }),
    box({ id: 'float-overflow', x: Number.MAX_VALUE }),
  ]);
  assert.deepEqual(result.colliderIds, ['test-building']);
  assert.equal(result.invalidCount, 4);
  assert.equal(result.segmentCount, 12);
  assert.ok([...result.positions].every(Number.isFinite));
});

test('segment cap emits only whole boxes and reports omitted valid bounds', () => {
  const bounds = [box(), box({ id: 'second', x: 30 }), box({ id: 'third', x: 60 })];
  const result = createCollisionOverlayGeometry(bounds, { maxSegments: 13 });
  assert.equal(result.segmentCount, 12);
  assert.equal(result.positions.length, 72);
  assert.deepEqual(result.colliderIds, ['test-building']);
  assert.equal(result.truncatedCount, 2);
  assert.equal(result.invalidCount, 0);
  assert.equal(createCollisionOverlayGeometry(bounds, { maxSegments: 0 }).segmentCount, 0);
  assert.throws(() => createCollisionOverlayGeometry(bounds, { maxSegments: -1 }), RangeError);
  assert.throws(() => createCollisionOverlayGeometry({}), TypeError);
});
