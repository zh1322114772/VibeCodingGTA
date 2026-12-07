import test from 'node:test';
import assert from 'node:assert/strict';
import { urbanBlockFurnishingParts } from '../src/world/urban-block-furnishing-parts.mjs';

const feature = (kind, width = 3.2, depth = 3.2, height = 4.6) => ({ kind, width, depth, height });

test('all authored furnishing component transforms retain their detailed multi-part shapes', () => {
  const expectedCounts = { fountain: 3, sculpture: 2, raisedBed: 4, tree: 3, bench: 4, lamp: 2 };
  for (const [kind, count] of Object.entries(expectedCounts)) {
    const parts = urbanBlockFurnishingParts(feature(kind));
    assert.equal(parts.length, count, `${kind} keeps all authored pieces`);
    assert.ok(parts.every(part => ['box', 'cylinder', 'foliage'].includes(part.geometry)));
    assert.ok(parts.every(part => typeof part.material === 'string'));
    assert.ok(parts.every(part => part.position.length === 3 && part.position.every(Number.isFinite)));
    assert.ok(parts.every(part => part.scale.length === 3 && part.scale.every(value => Number.isFinite(value) && value > 0)));
    assert.ok(Object.isFrozen(parts) && parts.every(part => Object.isFrozen(part.position) && Object.isFrozen(part.scale)));
  }
});

test('furnishing component planner rejects unsupported and dimensionless features', () => {
  assert.throws(() => urbanBlockFurnishingParts(null), TypeError);
  assert.throws(() => urbanBlockFurnishingParts(feature('unknown')), TypeError);
  assert.throws(() => urbanBlockFurnishingParts(feature('tree', 0)), TypeError);
});
