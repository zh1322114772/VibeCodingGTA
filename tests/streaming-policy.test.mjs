import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseIncrementalStreamingBudget, chooseStreamingRadii, limitTitleScreenChunkActivation } from '../src/world/streaming-policy.mjs';

test('ground startup uses a materially smaller footprint than fast or high travel', () => {
  const ground = chooseStreamingRadii({ mode: 'ground', speed: 0, altitude: 0 });
  const fast = chooseStreamingRadii({ mode: 'ground', speed: 80, altitude: 0 });
  const high = chooseStreamingRadii({ mode: 'air', speed: 0, altitude: 1800 });

  assert.deepEqual(ground, { activeRadius: 1000, retentionRadius: 1250 });
  assert.ok(fast.activeRadius > ground.activeRadius);
  assert.ok(fast.retentionRadius > ground.retentionRadius);
  assert.ok(high.activeRadius > ground.activeRadius);
  assert.ok(high.retentionRadius > ground.retentionRadius);
});

test('radii align to the 250 m chunk grid and retention encloses active chunks', () => {
  for (const options of [
    {},
    { mode: 'vehicle', speed: 38, quality: 'medium' },
    { mode: 'air', altitude: 3200, quality: 'low' },
  ]) {
    const result = chooseStreamingRadii(options);
    assert.equal(result.activeRadius % 250, 0);
    assert.equal(result.retentionRadius % 250, 0);
    assert.ok(result.retentionRadius >= result.activeRadius);
  }
});

test('prior high tier is retained across a small downward threshold crossing', () => {
  const previous = chooseStreamingRadii({ speed: 42 });
  const held = chooseStreamingRadii({ speed: 39, previous });
  const dropped = chooseStreamingRadii({ speed: 30, previous });

  assert.equal(held.activeRadius, previous.activeRadius);
  assert.ok(dropped.activeRadius < previous.activeRadius);
});

test('low quality and invalid inputs remain bounded and deterministic', () => {
  const low = chooseStreamingRadii({ quality: 'low' });
  assert.deepEqual(low, { activeRadius: 1000, retentionRadius: 1250 });
  assert.deepEqual(chooseStreamingRadii({ quality: 'low', speed: Infinity, altitude: NaN }), low);
});

test('title screen caps activation at 800 m and starting restores normal radii', () => {
  const ground = chooseStreamingRadii({ mode: 'ground', quality: 'high' });
  const fast = chooseStreamingRadii({ mode: 'flight', speed: 80, altitude: 1200, quality: 'high' });

  assert.deepEqual(limitTitleScreenChunkActivation(ground), {
    activeRadius: 800,
    retentionRadius: ground.retentionRadius,
  });
  assert.deepEqual(limitTitleScreenChunkActivation(fast), {
    activeRadius: 800,
    retentionRadius: fast.retentionRadius,
  });
  assert.deepEqual(limitTitleScreenChunkActivation(ground, { started: true }), ground);
  assert.deepEqual(limitTitleScreenChunkActivation(fast, { started: true }), fast);
});

test('spends a small measured frame-time margin on pending streaming work', () => {
  assert.deepEqual(chooseIncrementalStreamingBudget(0), { maxSteps: 16, budgetMs: 5 });
  assert.deepEqual(chooseIncrementalStreamingBudget(14.49), { maxSteps: 16, budgetMs: 5 });
  assert.deepEqual(chooseIncrementalStreamingBudget(14.5), { maxSteps: 8, budgetMs: 4 });
  assert.deepEqual(chooseIncrementalStreamingBudget(20), { maxSteps: 8, budgetMs: 4 });
  assert.deepEqual(chooseIncrementalStreamingBudget(Infinity), { maxSteps: 8, budgetMs: 4 });
  assert.deepEqual(chooseIncrementalStreamingBudget(NaN), { maxSteps: 8, budgetMs: 4 });
});
