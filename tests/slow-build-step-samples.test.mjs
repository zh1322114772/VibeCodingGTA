import test from 'node:test';
import assert from 'node:assert/strict';
import { recordSlowBuildStepSample } from '../src/world/slow-build-step-samples.mjs';

test('records only slow build steps and keeps the bounded samples in descending order', () => {
  const samples = [];
  assert.equal(recordSlowBuildStepSample(samples, { durationMs: 3.99, phase: 'parcel', chunkKey: '1:2' }), false);
  for (let durationMs = 4; durationMs <= 20; durationMs += 1) {
    recordSlowBuildStepSample(samples, { durationMs, phase: 'finalize', chunkKey: '1:2', value: { phase: 'finalize', index: durationMs } });
  }
  assert.equal(samples.length, 12);
  assert.deepEqual(samples.map(sample => sample.durationMs), [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9]);
  assert.deepEqual(samples[0], {
    durationMs: 20,
    phase: 'finalize',
    chunkKey: '1:2',
    yieldedDetail: { phase: 'finalize', index: 20 },
  });
});

test('bounds yielded detail to short primitive and array-summary fields', () => {
  const samples = [];
  recordSlowBuildStepSample(samples, {
    durationMs: 8,
    phase: 'x'.repeat(90),
    chunkKey: 'y'.repeat(90),
    value: {
      label: 'a'.repeat(140), index: 4, ready: true, points: [1, 2, 3], nested: { ignored: true },
      extra1: 1, extra2: 2, extra3: 3, extra4: 4, extra5: 5, extra6: 6,
    },
  });
  assert.equal(samples[0].phase.length, 80);
  assert.equal(samples[0].chunkKey.length, 80);
  assert.deepEqual(samples[0].yieldedDetail, {
    label: 'a'.repeat(120), index: 4, ready: true, points: { type: 'array', length: 3 },
    extra1: 1, extra2: 2, extra3: 3, extra4: 4,
  });
});

test('validates the sample list and retention bounds', () => {
  assert.throws(() => recordSlowBuildStepSample(null, { durationMs: 5 }), /samples must be an array/);
  assert.throws(() => recordSlowBuildStepSample([], { durationMs: 5 }, { maxSamples: 0 }), /bounds are invalid/);
});
