import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrameTimeSamples } from '../src/systems/frame-time-samples.mjs';

test('reports RAF interval and CPU-work distributions separately', () => {
  const samples = createFrameTimeSamples();
  assert.equal(samples.start('stationary'), true);
  for (const [rafIntervalMs, cpuWorkMs] of [[10, 1], [20, 40], [100, 60], [120, 110]]) {
    assert.equal(samples.record({ rafIntervalMs, cpuWorkMs }), true);
  }

  const window = samples.snapshot('stationary');
  assert.equal(window.active, true);
  assert.deepEqual(window.rafInterval, {
    count: 4,
    totalRecorded: 4,
    droppedSamples: 0,
    medianMs: 60,
    p95Ms: 120,
    p99Ms: 120,
    over50Ms: 2,
    over100Ms: 1,
  });
  assert.deepEqual(window.cpuWork, {
    count: 4,
    totalRecorded: 4,
    droppedSamples: 0,
    medianMs: 50,
    p95Ms: 110,
    p99Ms: 110,
    over50Ms: 2,
    over100Ms: 1,
  });
});

test('retains only the latest bounded samples and reports dropped count', () => {
  const samples = createFrameTimeSamples({ maxSamplesPerWindow: 3 });
  samples.start('moving');
  for (const ms of [10, 20, 30, 100]) samples.record({ rafIntervalMs: ms, cpuWorkMs: ms / 2 });

  const window = samples.snapshot('moving');
  assert.equal(window.rafInterval.count, 3);
  assert.equal(window.rafInterval.totalRecorded, 4);
  assert.equal(window.rafInterval.droppedSamples, 1);
  assert.equal(window.rafInterval.medianMs, 30);
  assert.equal(window.rafInterval.p95Ms, 100);
  assert.equal(window.rafInterval.over50Ms, 1);
  assert.equal(window.cpuWork.droppedSamples, 1);
});

test('keeps named phase windows independent and end stops recording', () => {
  const samples = createFrameTimeSamples();
  samples.start('stationary');
  samples.record({ rafIntervalMs: 16, cpuWorkMs: 4 });
  const ended = samples.end();
  assert.equal(ended.name, 'stationary');
  assert.equal(ended.active, false);
  assert.equal(samples.record({ rafIntervalMs: 1, cpuWorkMs: 1 }), false);

  samples.start('moving');
  samples.record({ rafIntervalMs: 33, cpuWorkMs: 8 });
  assert.equal(samples.snapshot('stationary').rafInterval.count, 1);
  assert.equal(samples.snapshot('moving').rafInterval.count, 1);
  assert.equal(samples.snapshot().activeWindowName, 'moving');
  assert.equal(samples.snapshot().windows.stationary.active, false);
  assert.equal(samples.snapshot().windows.moving.active, true);
});

test('rejects invalid measurements without polluting percentile samples', () => {
  const samples = createFrameTimeSamples();
  samples.start('stationary');
  for (const sample of [
    null,
    {},
    { rafIntervalMs: -1, cpuWorkMs: 2 },
    { rafIntervalMs: 2, cpuWorkMs: Infinity },
    { rafIntervalMs: NaN, cpuWorkMs: 1 },
  ]) assert.equal(samples.record(sample), false);

  const window = samples.snapshot('stationary');
  assert.equal(window.invalidSamples, 5);
  assert.equal(window.rafInterval.count, 0);
  assert.equal(window.rafInterval.medianMs, null);
  assert.equal(window.rafInterval.p95Ms, null);
});

test('supports resetting a window or the entire collector', () => {
  const samples = createFrameTimeSamples();
  samples.start('stationary');
  samples.record({ rafIntervalMs: 16, cpuWorkMs: 4 });
  samples.start('moving');
  samples.record({ rafIntervalMs: 32, cpuWorkMs: 9 });

  assert.equal(samples.reset('stationary'), true);
  assert.equal(samples.snapshot('stationary').rafInterval.count, 0);
  assert.equal(samples.snapshot('moving').rafInterval.count, 1);
  assert.equal(samples.snapshot('moving').active, true);
  assert.equal(samples.reset(), true);
  assert.deepEqual(samples.snapshot(), { activeWindowName: null, windows: {} });
  assert.equal(samples.end(), null);
});

test('validates the retention capacity and phase names', () => {
  assert.throws(() => createFrameTimeSamples({ maxSamplesPerWindow: 0 }), RangeError);
  assert.throws(() => createFrameTimeSamples({ maxSamplesPerWindow: 1.5 }), RangeError);
  const samples = createFrameTimeSamples();
  assert.equal(samples.start('  '), false);
  assert.equal(samples.snapshot('missing'), null);
  assert.equal(samples.reset('missing'), false);
});
