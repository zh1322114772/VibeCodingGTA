import test from 'node:test';
import assert from 'node:assert/strict';
import { populateInstanceBatches } from '../src/world/instanced-mesh-batches.mjs';

function mesh(capacity) {
  return {
    count: capacity,
    instanceMatrix: { needsUpdate: false },
    instanceColor: { needsUpdate: false },
    boundsCalls: 0,
    computeBoundingSphere() { this.boundsCalls++; },
  };
}

test('populates in stable entry order and yields one record per bounded batch', () => {
  const target = mesh(7), entries = ['a', 'b', 'c', 'd', 'e', 'f', 'g'], writes = [];
  const work = populateInstanceBatches(target, entries, (entry, index, output) => {
    assert.equal(output, target);
    writes.push([entry, index]);
  }, { batchSize: 3 });

  assert.deepEqual(work.next().value, { phase: 'instances', completed: 3, total: 7 });
  assert.deepEqual(writes, [['a', 0], ['b', 1], ['c', 2]]);
  assert.equal(target.instanceMatrix.needsUpdate, false);
  assert.equal(target.boundsCalls, 0);
  assert.deepEqual(work.next().value, { phase: 'instances', completed: 6, total: 7 });
  assert.deepEqual(work.next().value, { phase: 'instances', completed: 7, total: 7 });
  assert.deepEqual(writes, entries.map((entry, index) => [entry, index]));
  assert.equal(target.instanceMatrix.needsUpdate, true);
  assert.equal(target.instanceColor.needsUpdate, true);
  assert.equal(target.boundsCalls, 1);
  assert.equal(work.next().done, true);
  assert.equal(target.boundsCalls, 1);
});

test('uses the default batch size of 16 and handles an empty entry list', () => {
  const entries = Array.from({ length: 17 }, (_, index) => index), target = mesh(entries.length);
  const work = populateInstanceBatches(target, entries, () => {});
  assert.deepEqual(work.next().value, { phase: 'instances', completed: 16, total: 17 });
  assert.deepEqual(work.next().value, { phase: 'instances', completed: 17, total: 17 });
  assert.equal(target.boundsCalls, 1);

  const emptyTarget = mesh(0), emptyWork = populateInstanceBatches(emptyTarget, [], () => {});
  assert.deepEqual(emptyWork.next(), { value: undefined, done: true });
  assert.equal(emptyTarget.instanceMatrix.needsUpdate, true);
  assert.equal(emptyTarget.instanceColor.needsUpdate, true);
  assert.equal(emptyTarget.boundsCalls, 1);
});

test('supports meshes without an instanceColor attribute', () => {
  const target = mesh(1);
  delete target.instanceColor;
  [...populateInstanceBatches(target, ['x'], () => {})];
  assert.equal(target.instanceMatrix.needsUpdate, true);
  assert.equal(target.boundsCalls, 1);
});

test('validates mesh, entries, callback, batch size, and mesh capacity', () => {
  const target = mesh(2);
  assert.throws(() => populateInstanceBatches(null, [], () => {}), /instanced mesh/);
  assert.throws(() => populateInstanceBatches(target, {}, () => {}), /array/);
  assert.throws(() => populateInstanceBatches(target, [], null), /callback/);
  for (const batchSize of [0, -1, 1.5, NaN, Infinity]) {
    assert.throws(() => populateInstanceBatches(target, [], () => {}, { batchSize }), /positive integer/);
  }
  assert.throws(() => populateInstanceBatches(target, [1, 2, 3], () => {}), /capacity/);
  assert.throws(() => populateInstanceBatches(target, [], () => {}, null), /object/);
});
