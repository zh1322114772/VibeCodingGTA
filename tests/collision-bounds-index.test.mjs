import test from 'node:test';
import assert from 'node:assert/strict';
import { collisionBoundsCellKeys, createCollisionBoundsIndex } from '../src/world/collision-bounds-index.mjs';
import { bridgeGuardrailCollisionBound } from '../src/world/bridge-guardrails.mjs';
import { bridgeSupportCollisionBound } from '../src/world/bridge-supports.mjs';

const envelope = { minX: 0, maxX: 512, minZ: 0, maxZ: 512 };

function exhaustiveAabb(bound, center) {
  const width = Math.max(bound.w ?? 0,
    (bound.width ?? bound.w ?? 0) * Math.abs(Math.cos(bound.rotation || 0))
      + (bound.depth ?? bound.d ?? 0) * Math.abs(Math.sin(bound.rotation || 0)));
  const depth = Math.max(bound.d ?? 0,
    (bound.width ?? bound.w ?? 0) * Math.abs(Math.sin(bound.rotation || 0))
      + (bound.depth ?? bound.d ?? 0) * Math.abs(Math.cos(bound.rotation || 0)));
  return { minX: center.x - width / 2, maxX: center.x + width / 2,
    minZ: center.z - depth / 2, maxZ: center.z + depth / 2 };
}

function exhaustiveCandidates(entries, query, queryCenter) {
  const q = exhaustiveAabb(query, queryCenter);
  return entries.filter(({ bound, center }) => {
    const b = exhaustiveAabb(bound, center);
    return b.minX <= q.maxX && b.maxX >= q.minX && b.minZ <= q.maxZ && b.maxZ >= q.minZ;
  }).map(({ bound }) => bound);
}

function assertCandidateParity(entries, queries) {
  const index = createCollisionBoundsIndex(envelope);
  for (const { bound, center } of entries) index.add(bound, center);
  for (const { bound, center } of queries) {
    const expected = exhaustiveCandidates(entries, bound, center);
    const actual = index.query(bound, center);
    for (const candidate of expected) {
      assert.ok(actual.includes(candidate), `index omitted exhaustive candidate ${candidate.id}`);
    }
    assert.equal(new Set(actual).size, actual.length, 'query deduplicates bounds spanning multiple cells');
  }
  return index;
}

test('collision footprints enter every 64 metre cell touched by their full AABB', () => {
  const bound = { w: 12, d: 12 };
  const keys = collisionBoundsCellKeys(bound, { x: 64, z: 64 }, envelope);
  assert.deepEqual(keys, ['0:0', '1:0', '0:1', '1:1']);
});

test('collision footprints crossing a chunk seam also cover both adjacent grid cells', () => {
  const bound = { width: 16, depth: 8 };
  const keys = collisionBoundsCellKeys(bound, { x: 250, z: 256 }, envelope);
  assert.deepEqual(keys, ['3:3', '4:3', '3:4', '4:4']);
});

test('rotated static footprints use their full conservative AABB instead of local width/depth', () => {
  const parcel = { width: 8, depth: 32, w: 8, d: 32, rotation: Math.PI / 2 };
  const keys = collisionBoundsCellKeys(parcel, { x: 50, z: 80 }, envelope);
  assert.ok(keys.includes('1:1'), 'the rotated long side reaches across x=64 into the next collision cell');
});

test('bridge support and guardrail bounds fit the shared grid using their collision AABBs', () => {
  const support = bridgeSupportCollisionBound({
    x: 62, z: 100, y: 0, h: 8, width: 5, depth: 5, rotation: Math.PI / 4,
  }, (x, z) => ({ x, z }));
  const rail = bridgeGuardrailCollisionBound({
    id: 'angled-rail', center: { x: 60, z: 180 }, start: { x: 54, z: 174 }, end: { x: 66, z: 186 },
    deckHeight: 6, width: 12, height: 1.1, depth: .25,
  }, (x, z) => ({ x, z }));

  assert.ok(collisionBoundsCellKeys(support, support, envelope).includes('1:1'),
    'the support AABB spans the cell beyond its center');
  assert.ok(collisionBoundsCellKeys(rail, rail, envelope).includes('1:2'),
    'the rotated guardrail AABB is indexed on both sides of the 64 m boundary');
});

test('out-of-envelope bounds use the overflow path and invalid dimensions are rejected', () => {
  assert.equal(collisionBoundsCellKeys({ w: 4, d: 4 }, { x: -20, z: 40 }, envelope), null);
  assert.throws(() => collisionBoundsCellKeys({ w: Number.NaN, d: 4 }, { x: 20, z: 20 }, envelope), RangeError);
  assert.throws(() => collisionBoundsCellKeys({ w: 4, d: 4 }, { x: 20, z: 20 }, envelope, 0), RangeError);
});

test('indexed candidates match exhaustive AABB candidates at collision-cell boundaries', () => {
  const entries = [
    { bound: { id: 'edge-left', width: 8, depth: 8 }, center: { x: 60, z: 64 } },
    { bound: { id: 'edge-right', width: 8, depth: 8 }, center: { x: 68, z: 64 } },
    { bound: { id: 'corner', width: 12, depth: 12 }, center: { x: 64, z: 64 } },
    { bound: { id: 'far', width: 10, depth: 10 }, center: { x: 180, z: 180 } },
  ];
  const queries = [
    { bound: { width: 5, depth: 5 }, center: { x: 64, z: 64 } },
    { bound: { width: 16, depth: 6, rotation: Math.PI / 4 }, center: { x: 64, z: 62 } },
  ];
  const index = assertCandidateParity(entries, queries);
  assert.ok(index.query(queries[0].bound, queries[0].center).length < entries.length,
    'the cell index reduces candidates while preserving all possible AABB overlaps');
});

test('indexed bridge supports and guardrails retain every exhaustive blocker near a boundary', () => {
  const supportBounds = bridgeSupportCollisionBound({
    x: 63, z: 125, y: 0, h: 8, width: 7, depth: 7, rotation: Math.PI / 4,
  }, (x, z) => ({ x, z }));
  const support = { ...supportBounds, id: 'bridge-support' };
  const rail = { ...bridgeGuardrailCollisionBound({
    id: 'bridge-guardrail', center: { x: 64, z: 180 }, start: { x: 52, z: 168 }, end: { x: 76, z: 192 },
    deckHeight: 6, width: 24, height: 1.1, depth: .25,
  }, (x, z) => ({ x, z })) };
  const entries = [
    { bound: support, center: support },
    { bound: rail, center: rail },
    { bound: { id: 'nearby-building', width: 20, depth: 18, rotation: .3 }, center: { x: 82, z: 177 } },
  ];
  const queries = [
    { bound: { width: 5, depth: 5 }, center: { x: 63, z: 125 } },
    { bound: { width: 12, depth: 4, rotation: Math.PI / 2 }, center: { x: 64, z: 180 } },
  ];
  assertCandidateParity(entries, queries);
});

test('regional building and tree bounds preserve candidates across cell and chunk seams', () => {
  const entries = [
    { bound: { id: 'regional-building', width: 44, depth: 24, rotation: Math.PI / 4, w: 40, d: 32 }, center: { x: 248, z: 255 } },
    { bound: { id: 'regional-tree', w: 1.2, d: 1.2, h: 22 }, center: { x: 256, z: 252 } },
    { bound: { id: 'regional-planter', width: 16, depth: 3, rotation: Math.PI / 2 }, center: { x: 267, z: 260 } },
    { bound: { id: 'unrelated-tree', w: .9, d: .9, h: 16 }, center: { x: 380, z: 380 } },
  ];
  const queries = [
    { bound: { width: 4.8, depth: 2.4, rotation: .4 }, center: { x: 255, z: 254 } },
    { bound: { width: 6, depth: 3, rotation: Math.PI / 2 }, center: { x: 269, z: 260 } },
  ];
  assertCandidateParity(entries, queries);
});

test('out-of-envelope entries and queries retain conservative overflow parity', () => {
  const entries = [
    { bound: { id: 'edge-building', w: 20, d: 12 }, center: { x: 8, z: 250 } },
    { bound: { id: 'outside-tree', w: 1, d: 1 }, center: { x: -8, z: 240 } },
    { bound: { id: 'distant', w: 8, d: 8 }, center: { x: 450, z: 450 } },
  ];
  const queries = [
    { bound: { w: 4, d: 4 }, center: { x: 0, z: 250 } },
    { bound: { w: 4, d: 4 }, center: { x: -12, z: 240 } },
  ];
  assertCandidateParity(entries, queries);
});

test('cell-neighborhood queries retain exhaustive candidates across cell and chunk seams', () => {
  const entries = [
    { bound: { id: 'cell-edge-building', width: 18, depth: 12, rotation: .2 }, center: { x: 191, z: 255 } },
    { bound: { id: 'chunk-edge-building', width: 54, depth: 24, rotation: Math.PI / 4 }, center: { x: 248, z: 255 } },
    { bound: { id: 'tree-on-seam', w: 1.2, d: 1.2 }, center: { x: 256, z: 256 } },
    { bound: { id: 'outside-overflow', w: 2, d: 2 }, center: { x: -4, z: 256 } },
    { bound: { id: 'distant', w: 8, d: 8 }, center: { x: 448, z: 448 } },
  ];
  const index = createCollisionBoundsIndex(envelope);
  for (const { bound, center } of entries) index.add(bound, center);

  for (const { center, radius } of [
    { center: { x: 255, z: 256 }, radius: 1 },
    { center: { x: 64, z: 250 }, radius: 0 },
  ]) {
    const columns = Math.ceil((envelope.maxX - envelope.minX) / 64);
    const rows = Math.ceil((envelope.maxZ - envelope.minZ) / 64);
    const column = Math.max(0, Math.min(columns - 1, Math.floor(center.x / 64)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(center.z / 64)));
    const minX = Math.max(envelope.minX, (column - radius) * 64);
    const maxX = Math.min(envelope.maxX, (column + radius + 1) * 64);
    const minZ = Math.max(envelope.minZ, (row - radius) * 64);
    const maxZ = Math.min(envelope.maxZ, (row + radius + 1) * 64);
    const expected = entries.filter(({ bound, center: itemCenter }) => {
      const aabb = exhaustiveAabb(bound, itemCenter);
      return aabb.minX <= maxX && aabb.maxX >= minX && aabb.minZ <= maxZ && aabb.maxZ >= minZ;
    }).map(({ bound }) => bound);
    const actual = index.queryCellNeighborhood(center, radius);
    for (const candidate of expected) {
      assert.ok(actual.includes(candidate), `neighborhood omitted candidate ${candidate.id}`);
    }
    assert.equal(new Set(actual).size, actual.length, 'neighborhood query deduplicates bounds across cells');
  }

  assert.deepEqual(index.queryCellNeighborhood({ x: -1, z: 256 }), entries.map(entry => entry.bound),
    'an out-of-envelope center uses every inserted bound');
  assert.throws(() => index.queryCellNeighborhood({ x: 256, z: 256 }, -1), RangeError);
  assert.throws(() => index.queryCellNeighborhood({ x: 256, z: 256 }, 1.5), RangeError);
  assert.throws(() => index.queryCellNeighborhood({ x: Number.NaN, z: 256 }), RangeError);
  const reusableOutput = [];
  assert.equal(index.queryCellNeighborhood({ x: 255, z: 256 }, 1, reusableOutput), reusableOutput,
    'hot-path callers can reuse their candidate buffer');
  assert.deepEqual(reusableOutput, index.queryCellNeighborhood({ x: 255, z: 256 }, 1));
  assert.throws(() => index.queryCellNeighborhood({ x: 256, z: 256 }, 1, null), TypeError);
});
