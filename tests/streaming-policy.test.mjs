import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseIncrementalStreamingBudget, chooseStreamingRadii, chooseTerrainActivationConcurrency, limitTitleScreenChunkActivation } from '../src/world/streaming-policy.mjs';
import { planWorldChunkActivation } from '../src/world/world-chunk-activation.mjs';

test('shorter on-foot coverage reduces Palm Avenue chunk activation requests', () => {
  const planAt = (activeRadius) => planWorldChunkActivation({
    centerColumn: 23,
    centerRow: 24,
    gridColumns: 40,
    gridRows: 40,
    chunkSize: 250,
    activeRadius,
    retentionRadius: Math.max(activeRadius, 1000),
  });
  const onFoot = chooseStreamingRadii({ mode: 'ground', speed: 0 });
  const before = planAt(1000).activateKeys.length;
  const after = planAt(onFoot.activeRadius).activateKeys.length;

  assert.equal(before, 69);
  assert.equal(after, 9);
  assert.ok(after < before);
});

test('ground startup uses a materially smaller footprint than fast or high travel', () => {
  const ground = chooseStreamingRadii({ mode: 'ground', speed: 0, altitude: 0 });
  const stoppedVehicle = chooseStreamingRadii({ mode: 'vehicle', speed: 0, altitude: 0 });
  const urbanDrive = chooseStreamingRadii({ mode: 'vehicle', speed: 21, altitude: 0 });
  const highwayDrive = chooseStreamingRadii({ mode: 'vehicle', speed: 32, altitude: 0 });
  const fast = chooseStreamingRadii({ mode: 'ground', speed: 80, altitude: 0 });
  const high = chooseStreamingRadii({ mode: 'air', speed: 0, altitude: 1800 });

  assert.deepEqual(ground, { activeRadius: 250, retentionRadius: 500 });
  assert.deepEqual(stoppedVehicle, { activeRadius: 250, retentionRadius: 500 });
  assert.deepEqual(urbanDrive, { activeRadius: 250, retentionRadius: 500 });
  assert.deepEqual(highwayDrive, { activeRadius: 500, retentionRadius: 750 });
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
  const previous = chooseStreamingRadii({ speed: 32 });
  const held = chooseStreamingRadii({ speed: 29, previous });
  const dropped = chooseStreamingRadii({ speed: 20, previous });

  assert.equal(held.activeRadius, previous.activeRadius);
  assert.ok(dropped.activeRadius < previous.activeRadius);
});

test('low quality and invalid inputs remain bounded and deterministic', () => {
  const low = chooseStreamingRadii({ quality: 'low' });
  assert.deepEqual(low, { activeRadius: 250, retentionRadius: 500 });
  assert.deepEqual(chooseStreamingRadii({ quality: 'low', speed: Infinity, altitude: NaN }), low);
});

test('title screen caps activation at 800 m and starting restores normal radii', () => {
  const ground = chooseStreamingRadii({ mode: 'ground', quality: 'high' });
  const fast = chooseStreamingRadii({ mode: 'flight', speed: 80, altitude: 1200, quality: 'high' });

  assert.deepEqual(limitTitleScreenChunkActivation(ground), {
    activeRadius: 250,
    retentionRadius: ground.retentionRadius,
  });
  assert.deepEqual(limitTitleScreenChunkActivation(fast), {
    activeRadius: 800,
    retentionRadius: fast.retentionRadius,
  });
  assert.deepEqual(limitTitleScreenChunkActivation(ground, { started: true }), ground);
  assert.deepEqual(limitTitleScreenChunkActivation(fast, { started: true }), fast);
});

test('spends measured non-streaming frame headroom and preserves bounded progress', () => {
  assert.deepEqual(chooseIncrementalStreamingBudget(0), { maxSteps: 512, budgetMs: 5 });
  assert.deepEqual(chooseIncrementalStreamingBudget(14.49), { maxSteps: 512, budgetMs: 1 });
  assert.deepEqual(chooseIncrementalStreamingBudget(14.5), { maxSteps: 512, budgetMs: 1 });
  assert.deepEqual(chooseIncrementalStreamingBudget(20), { maxSteps: 0, budgetMs: 0 });
  assert.deepEqual(chooseIncrementalStreamingBudget(20, { previousStreamingWorkMs: 0 }), { maxSteps: 0, budgetMs: 0 });
  assert.deepEqual(chooseIncrementalStreamingBudget(20, { previousStreamingWorkMs: 0, playerChunkPending: true }), { maxSteps: 1, budgetMs: 0.5 });
  assert.deepEqual(chooseIncrementalStreamingBudget(20, { previousStreamingWorkMs: 5 }), { maxSteps: 512, budgetMs: 0.5 });
  assert.deepEqual(chooseIncrementalStreamingBudget(20, { previousStreamingWorkMs: 20 }), { maxSteps: 512, budgetMs: 5 });
  assert.deepEqual(chooseIncrementalStreamingBudget(Infinity), { maxSteps: 512, budgetMs: 4 });
  assert.deepEqual(chooseIncrementalStreamingBudget(NaN), { maxSteps: 512, budgetMs: 4 });
  assert.throws(() => chooseIncrementalStreamingBudget(20, { playerChunkPending: 'yes' }), TypeError);
});

test('finishes the player chunk before allowing a bounded set of background activations', () => {
  assert.equal(chooseTerrainActivationConcurrency(), 1);
  assert.equal(chooseTerrainActivationConcurrency({ playerChunkReady: false, maxConcurrent: 6 }), 1);
  assert.equal(chooseTerrainActivationConcurrency({ playerChunkReady: true }), 4);
  assert.equal(chooseTerrainActivationConcurrency({ playerChunkReady: true, maxConcurrent: 3 }), 3);
  assert.throws(() => chooseTerrainActivationConcurrency({ playerChunkReady: 'yes' }), TypeError);
  assert.throws(() => chooseTerrainActivationConcurrency({ maxConcurrent: 0 }), RangeError);
});
