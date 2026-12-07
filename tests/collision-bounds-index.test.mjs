import test from 'node:test';
import assert from 'node:assert/strict';
import { collisionBoundsCellKeys } from '../src/world/collision-bounds-index.mjs';
import { bridgeGuardrailCollisionBound } from '../src/world/bridge-guardrails.mjs';
import { bridgeSupportCollisionBound } from '../src/world/bridge-supports.mjs';

const envelope = { minX: 0, maxX: 512, minZ: 0, maxZ: 512 };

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
