import test from 'node:test';
import assert from 'node:assert/strict';
import { ChunkLodTransitionQueue } from '../src/world/chunk-lod-transition-queue.mjs';

const job = (key, currentLod, targetLod, distance, group = { key }) => ({
  key, group, currentLod, targetLod, distanceSquared: distance ** 2,
});

test('prioritizes nearby promotions before far promotions and far demotions', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([
    job('far-upgrade', 'simplified', 'full', 800),
    job('near-demotion', 'full', 'simplified', 200),
    job('far-demotion', 'full', 'coarse', 1200),
    job('near-upgrade', 'coarse', 'full', 150),
  ]);

  assert.deepEqual(queue.take(4).map(item => item.key), [
    'near-upgrade', 'far-upgrade', 'far-demotion', 'near-demotion',
  ]);
  assert.equal(queue.size, 0);
});

test('deduplicates a chunk to its latest desired transition', () => {
  const queue = new ChunkLodTransitionQueue();
  const latestGroup = { key: 'same', generation: 2 };
  queue.sync([
    job('same', 'simplified', 'full', 100),
    job('same', 'full', 'coarse', 900, latestGroup),
  ]);

  assert.equal(queue.size, 1);
  assert.deepEqual(queue.take(1), [
    job('same', 'full', 'coarse', 900, latestGroup),
  ]);
});

test('drops stale work and consumes completed jobs exactly once', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([
    job('evicted', 'simplified', 'full', 10, { active: false }),
    job('active', 'simplified', 'full', 20, { active: true }),
  ]);

  const taken = queue.take(2, item => item.group.active);
  assert.deepEqual(taken.map(item => item.key), ['active']);
  assert.equal(queue.size, 0);
  assert.deepEqual(queue.take(2), []);
});

test('eviction cancellation releases a queued chunk immediately', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([job('evicted', 'simplified', 'full', 10)]);

  assert.equal(queue.cancel('evicted'), true);
  assert.equal(queue.size, 0);
  assert.deepEqual(queue.take(1), []);
  assert.equal(queue.cancel('evicted'), false);
});

test('enforces the caller frame cap and retains work not yet started', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([
    job('a', 'coarse', 'simplified', 100),
    job('b', 'coarse', 'simplified', 200),
    job('c', 'coarse', 'simplified', 300),
  ]);

  assert.deepEqual(queue.take(1).map(item => item.key), ['a']);
  assert.equal(queue.size, 2);
  assert.deepEqual(queue.take(1).map(item => item.key), ['b']);
  assert.equal(queue.size, 1);
});

test('enforces the transition cap across repeated scheduler calls in one animation frame', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([
    job('a', 'coarse', 'full', 100),
    job('b', 'coarse', 'full', 200),
  ]);

  assert.deepEqual(queue.takeForFrame(12, 1).map(item => item.key), ['a']);
  assert.deepEqual(queue.takeForFrame(12, 1), []);
  assert.equal(queue.size, 1);
  assert.deepEqual(queue.takeForFrame(13, 1).map(item => item.key), ['b']);
  assert.equal(queue.size, 0);
});

test('frame-scoped scheduling rejects invalid animation frame IDs', () => {
  const queue = new ChunkLodTransitionQueue();
  assert.throws(() => queue.takeForFrame(-1, 1), RangeError);
  assert.throws(() => queue.takeForFrame(1.5, 1), RangeError);
  assert.throws(() => queue.takeForFrame(Number.MAX_SAFE_INTEGER + 1, 1), RangeError);
});

test('stale work consumes the frame budget even when no transition is returned', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([
    job('stale-first', 'coarse', 'full', 10, { active: false }),
    job('still-valid', 'coarse', 'full', 20, { active: true }),
  ]);

  assert.deepEqual(queue.takeForFrame(21, 1, item => item.group.active), []);
  assert.deepEqual(queue.takeForFrame(21, 1, item => item.group.active), []);
  assert.equal(queue.size, 1);
  assert.deepEqual(queue.takeForFrame(22, 1, item => item.group.active).map(item => item.key), ['still-valid']);
});

test('does not scan past the frame cap when prioritized jobs have gone stale', () => {
  const queue = new ChunkLodTransitionQueue();
  queue.sync([
    job('stale-first', 'coarse', 'full', 10, { active: false }),
    job('still-valid', 'coarse', 'full', 20, { active: true }),
  ]);

  assert.deepEqual(queue.take(1, item => item.group.active), []);
  assert.equal(queue.size, 1);
  assert.deepEqual(queue.take(1, item => item.group.active).map(item => item.key), ['still-valid']);
});
