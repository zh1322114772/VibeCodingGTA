import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyChunkLod,
  classifyChunkLodWithHysteresis,
} from '../src/world/world-chunk-lod.mjs';

test('classifies deterministic distance boundaries', () => {
  assert.equal(classifyChunkLod(0), 'full');
  assert.equal(classifyChunkLod(300), 'full');
  assert.equal(classifyChunkLod(300.01), 'simplified');
  assert.equal(classifyChunkLod(800), 'simplified');
  assert.equal(classifyChunkLod(800.01), 'coarse');
  assert.equal(classifyChunkLod(2_000), 'coarse');
  assert.equal(classifyChunkLod(2_000.01), 'skyline');
});

test('hysteresis delays outward and inward transitions by 50 metres', () => {
  assert.equal(classifyChunkLodWithHysteresis(350, 'full'), 'full');
  assert.equal(classifyChunkLodWithHysteresis(350.01, 'full'), 'simplified');
  assert.equal(classifyChunkLodWithHysteresis(250, 'simplified'), 'full');
  assert.equal(classifyChunkLodWithHysteresis(250.01, 'simplified'), 'simplified');
  assert.equal(classifyChunkLodWithHysteresis(850, 'simplified'), 'simplified');
  assert.equal(classifyChunkLodWithHysteresis(850.01, 'simplified'), 'coarse');
  assert.equal(classifyChunkLodWithHysteresis(1_950, 'skyline'), 'coarse');
  assert.equal(classifyChunkLodWithHysteresis(1_950.01, 'skyline'), 'skyline');
});

test('hysteresis handles large jumps in either direction', () => {
  assert.equal(classifyChunkLodWithHysteresis(5_000, 'full'), 'skyline');
  assert.equal(classifyChunkLodWithHysteresis(0, 'skyline'), 'full');
});

test('rejects invalid distances and prior levels', () => {
  for (const distance of [-1, NaN, Infinity, -Infinity, '300']) {
    assert.throws(() => classifyChunkLod(distance), RangeError);
    assert.throws(() => classifyChunkLodWithHysteresis(distance, 'full'), RangeError);
  }
  assert.throws(() => classifyChunkLodWithHysteresis(100, 'unknown'), RangeError);
});
