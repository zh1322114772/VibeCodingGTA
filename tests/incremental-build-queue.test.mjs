import test from 'node:test';
import assert from 'node:assert/strict';
import { IncrementalBuildQueue } from '../src/world/incremental-build-queue.mjs';

const iterator = count => (function* () { for (let index = 0; index < count; index++) yield index; })();

test('processes no more than the fixed step budget in one frame', () => {
  const queue = new IncrementalBuildQueue();
  queue.enqueue({ key: 'a', iterator: iterator(5) });
  const first = queue.processFrame(1, 2);
  assert.equal(first.steps.length, 2);
  assert.equal(queue.size, 1);
  assert.equal(queue.processFrame(1, 2).steps.length, 0);
  assert.equal(queue.processFrame(2, 3).steps.length, 3);
});

test('urgent building work advances first while regular work receives a fair turn', () => {
  const queue = new IncrementalBuildQueue();
  const regular = (function* () { while (true) yield 'regular'; })();
  const building = (function* () { while (true) yield 'building'; })();
  queue.enqueue({ key: 'regular', iterator: regular });
  queue.enqueue({ key: 'building', iterator: building }, { priority: true });

  const result = queue.processFrame(1, 6);
  assert.deepEqual(result.steps.map(step => step.value), [
    'building', 'building', 'building', 'building', 'regular', 'building',
  ]);
  assert.equal(queue.size, 2);
});

test('regular work continues to advance under sustained priority work', () => {
  const queue = new IncrementalBuildQueue();
  const steps = [];
  for (const key of ['building-a', 'building-b']) {
    queue.enqueue({ key, iterator: (function* () { while (true) yield key; })() }, { priority: true });
  }
  queue.enqueue({ key: 'regular', iterator: (function* () { while (true) yield 'regular'; })() });

  for (let frame = 1; frame <= 3; frame++) {
    steps.push(...queue.processFrame(frame, 1).steps.map(step => step.value));
  }
  assert.deepEqual(steps, ['building-a', 'building-b', 'building-a']);
  steps.push(...queue.processFrame(4, 2).steps.map(step => step.value));
  assert.deepEqual(steps.slice(3), ['building-b', 'regular']);
});

test('prioritized stale jobs are disposed before regular work begins', () => {
  const queue = new IncrementalBuildQueue();
  let disposed = 0, regularSteps = 0;
  queue.enqueue({ key: 'regular', iterator: (function* () { regularSteps++; yield 'regular'; })() });
  queue.enqueue({ key: 'stale-building', iterator: iterator(2), dispose: () => { disposed++; } }, { priority: true });

  const result = queue.processFrame(1, 1, job => job.key !== 'stale-building');
  assert.equal(result.cancelled, 1);
  assert.equal(disposed, 1);
  assert.equal(regularSteps, 0);
  assert.equal(queue.processFrame(2, 1).steps[0].value, 'regular');
  assert.equal(regularSteps, 1);
});

test('stops starting new work when the elapsed-time budget is reached, allowing one step to overrun', () => {
  const queue = new IncrementalBuildQueue();
  let now = 0;
  const work = (function* () { while (true) { now += 3; yield 'parcel'; } })();
  queue.enqueue({ key: 'timed', iterator: work });
  const result = queue.processFrame(1, 10, () => true, { budgetMs: 4, clock: () => now });
  assert.equal(result.steps.length, 2);
  assert.equal(now, 6);
  assert.equal(queue.size, 1);
});

test('zero measured headroom does not start non-preemptible work', () => {
  const queue = new IncrementalBuildQueue();
  let now = 0;
  let completedSteps = 0;
  const work = (function* () { while (true) { completedSteps++; now += 3; yield 'parcel'; } })();
  queue.enqueue({ key: 'zero-budget', iterator: work });
  const result = queue.processFrame(1, 10, () => true, { budgetMs: 0, clock: () => now });
  assert.equal(result.steps.length, 0);
  assert.equal(result.examined, 0);
  assert.equal(completedSteps, 0);
  assert.equal(now, 0);
  assert.equal(queue.size, 1);
});

test('completion timing and elapsed budget include the atomic commit callback', () => {
  const queue = new IncrementalBuildQueue();
  let now = 0;
  const immediate = () => ({ next() { return { done: true }; }, return() { return { done: true }; } });
  queue.enqueue({ key: 'commit', iterator: immediate(), commit: () => { now += 5; } });
  queue.enqueue({ key: 'next', iterator: (function* () { yield 'should-wait'; })() });
  const result = queue.processFrame(1, 10, () => true, { budgetMs: 4, clock: () => now });
  assert.equal(result.steps.length, 1);
  assert.equal(result.steps[0].durationMs, 5);
  assert.equal(result.steps[0].commitDurationMs, 5);
  assert.equal(result.completed[0].key, 'commit');
  assert.equal(queue.size, 1);
});

test('waits for asynchronous render preparation before committing staged output', async () => {
  const queue = new IncrementalBuildQueue();
  let resolvePreparation, commits = 0;
  const preparation = new Promise(resolve => { resolvePreparation = resolve; });
  queue.enqueue({
    key: 'render-prepared',
    iterator: { next: () => ({ done: true }), return: () => ({ done: true }) },
    prepareBeforeCommit: () => preparation,
    commit: () => { commits++; },
  });

  const started = queue.processFrame(1, 1);
  assert.equal(started.completed.length, 0);
  assert.equal(queue.size, 1);
  assert.equal(commits, 0);

  resolvePreparation();
  await Promise.resolve();
  const finished = queue.processFrame(2, 0);
  assert.equal(finished.completed.length, 1);
  assert.equal(finished.completed[0].key, 'render-prepared');
  assert.equal(queue.size, 0);
  assert.equal(commits, 1);
});

test('cancelled asynchronous preparation cannot publish stale staged output', async () => {
  const queue = new IncrementalBuildQueue();
  let resolvePreparation, disposed = 0, commits = 0;
  const preparation = new Promise(resolve => { resolvePreparation = resolve; });
  queue.enqueue({
    key: 'cancel-render-prepared',
    iterator: { next: () => ({ done: true }), return: () => ({ done: true }) },
    prepareBeforeCommit: () => preparation,
    dispose: () => { disposed++; },
    commit: () => { commits++; },
  });

  queue.processFrame(1, 1);
  assert.equal(queue.size, 1);
  assert.equal(queue.cancel('cancel-render-prepared'), true);
  resolvePreparation();
  await Promise.resolve();
  assert.equal(queue.processFrame(2, 0).completed.length, 0);
  assert.equal(queue.size, 0);
  assert.equal(disposed, 1);
  assert.equal(commits, 0);
});

test('rechecks current target after asynchronous preparation', async () => {
  const queue = new IncrementalBuildQueue();
  let resolvePreparation, current = true, disposed = 0, commits = 0;
  const preparation = new Promise(resolve => { resolvePreparation = resolve; });
  queue.enqueue({
    key: 'stale-render-prepared',
    iterator: { next: () => ({ done: true }), return: () => ({ done: true }) },
    prepareBeforeCommit: () => preparation,
    dispose: () => { disposed++; },
    commit: () => { commits++; },
  });

  queue.processFrame(1, 1, () => current);
  current = false;
  resolvePreparation();
  await Promise.resolve();
  assert.equal(queue.processFrame(2, 0, () => current).completed.length, 0);
  assert.equal(queue.size, 0);
  assert.equal(disposed, 1);
  assert.equal(commits, 0);
});

test('drops stale jobs and releases their staging once', () => {
  const queue = new IncrementalBuildQueue();
  let disposed = 0;
  queue.enqueue({ key: 'stale', iterator: iterator(4), dispose: () => disposed++ });
  const result = queue.processFrame(1, 3, () => false);
  assert.deepEqual(result.steps, []);
  assert.equal(queue.size, 0);
  assert.equal(disposed, 1);
  assert.equal(queue.cancel('stale'), false);
});

test('replacing and evicting jobs disposes prior staging once', () => {
  const queue = new IncrementalBuildQueue();
  let disposed = 0, returned = 0;
  const first = iterator(3);
  first.return = () => { returned++; return { done: true }; };
  queue.enqueue({ key: 'chunk', iterator: first, dispose: () => disposed++ });
  queue.enqueue({ key: 'chunk', iterator: iterator(1), dispose: () => disposed++ });
  assert.equal(disposed, 1);
  assert.equal(returned, 1);
  assert.equal(queue.cancel('chunk'), true);
  assert.equal(disposed, 2);
});

test('disposes a failed build before propagating the iterator error', () => {
  const queue = new IncrementalBuildQueue();
  let disposed = 0;
  queue.enqueue({ key: 'broken', iterator: { next() { throw new Error('broken build'); }, return() { return { done: true }; } }, dispose: () => disposed++ });
  assert.throws(() => queue.processFrame(1, 1), /broken build/);
  assert.equal(queue.size, 0);
  assert.equal(disposed, 1);
});

test('disposes a job when its current-state validator throws', () => {
  const queue = new IncrementalBuildQueue();
  let returned = 0, disposed = 0;
  queue.enqueue({
    key: 'invalid-validator',
    iterator: { next() { return { done: false }; }, return() { returned++; return { done: true }; } },
    dispose: () => { disposed++; },
  });
  assert.throws(() => queue.processFrame(1, 1, () => { throw new Error('validator failed'); }), /validator failed/);
  assert.equal(queue.size, 0);
  assert.equal(returned, 1);
  assert.equal(disposed, 1);
});

test('a failing iterator cannot remove a replacement queued under its key', () => {
  const queue = new IncrementalBuildQueue();
  let oldDisposed = 0, replacementSteps = 0;
  queue.enqueue({
    key: 'reentrant',
    iterator: {
      next() {
        queue.enqueue({ key: 'reentrant', iterator: (function* () { replacementSteps++; yield 'replacement'; })() });
        throw new Error('old iterator failed');
      },
      return() { return { done: true }; },
    },
    dispose: () => { oldDisposed++; },
  });
  assert.throws(() => queue.processFrame(1, 1), /old iterator failed/);
  assert.equal(queue.size, 1);
  assert.equal(oldDisposed, 1);
  assert.equal(queue.processFrame(2, 1).steps[0].value, 'replacement');
  assert.equal(replacementSteps, 1);
});

test('reports completion only after the iterator finishes', () => {
  const queue = new IncrementalBuildQueue();
  const tier = { live: 'simplified', staged: 0 };
  queue.enqueue({ key: 'chunk', iterator: iterator(2), commit: () => { tier.live = 'full'; tier.staged = 0; } });
  assert.equal(queue.processFrame(1, 2).completed.length, 0);
  assert.deepEqual(tier, { live: 'simplified', staged: 0 });
  assert.equal(queue.processFrame(2, 1).completed.length, 1);
  assert.deepEqual(tier, { live: 'full', staged: 0 });
  assert.equal(queue.size, 0);
});

test('a target replacement and eviction release partial staging without publishing it', () => {
  const queue = new IncrementalBuildQueue();
  const live = { tier: 'simplified' };
  let resourceCount = 0, commits = 0;
  const makeJob = () => ({
    key: 'same-chunk',
    iterator: (function* () { resourceCount++; yield 'partial'; resourceCount++; yield 'complete'; })(),
    dispose: () => { resourceCount = 0; },
    commit: () => { commits++; live.tier = 'full'; resourceCount = 0; },
  });
  queue.enqueue(makeJob());
  queue.processFrame(1, 1);
  assert.equal(live.tier, 'simplified');
  assert.equal(resourceCount, 1);
  queue.enqueue(makeJob());
  assert.equal(resourceCount, 0);
  queue.processFrame(2, 1);
  queue.cancel('same-chunk');
  assert.equal(live.tier, 'simplified');
  assert.equal(resourceCount, 0);
  assert.equal(commits, 0);
});

test('stale job validation consumes the per-frame work and elapsed-time budgets', () => {
  const queue = new IncrementalBuildQueue();
  let now = 0, disposed = 0, activeSteps = 0;
  for (let index = 0; index < 10; index++) {
    queue.enqueue({ key: `stale-${index}`, iterator: iterator(2), dispose: () => { disposed++; now += 1; } });
  }
  queue.enqueue({ key: 'active', iterator: (function* () { while (true) { activeSteps++; yield 'active'; } })() });

  const stepLimited = queue.processFrame(1, 3, job => job.key === 'active', { budgetMs: 100, clock: () => now });
  assert.equal(stepLimited.steps.length, 0);
  assert.equal(stepLimited.examined, 3);
  assert.equal(stepLimited.cancelled, 3);
  assert.equal(disposed, 3);
  assert.equal(queue.size, 8);

  const timeLimited = queue.processFrame(2, 8, job => job.key === 'active', { budgetMs: 2, clock: () => now });
  assert.equal(timeLimited.steps.length, 0);
  assert.equal(timeLimited.examined, 2);
  assert.equal(timeLimited.cancelled, 2);
  assert.equal(disposed, 5);
  assert.equal(activeSteps, 0);

  const drained = queue.processFrame(3, 20, job => job.key === 'active', { budgetMs: Infinity, clock: () => now });
  assert.equal(disposed, 10);
  assert.equal(drained.steps.length, 15);
  assert.equal(activeSteps, 15);
});

test('an indivisible stale cleanup may overrun once, then yields until the next frame', () => {
  const queue = new IncrementalBuildQueue();
  let now = 0, disposed = 0, activeSteps = 0;
  queue.enqueue({ key: 'slow-stale', iterator: iterator(1), dispose: () => { disposed++; now += 5; } });
  queue.enqueue({ key: 'next-stale', iterator: iterator(1), dispose: () => { disposed++; } });
  queue.enqueue({ key: 'active', iterator: (function* () { while (true) { activeSteps++; yield 'active'; } })() });

  const result = queue.processFrame(1, 8, job => job.key === 'active', { budgetMs: 4, clock: () => now });
  assert.equal(result.steps.length, 0);
  assert.equal(disposed, 1);
  assert.equal(activeSteps, 0);
  assert.equal(queue.size, 2);
});

test('replacing cancelled keys cannot duplicate work or promote jobs unfairly', () => {
  const queue = new IncrementalBuildQueue();
  let replacementSteps = 0;
  const endless = () => (function* () { while (true) yield 'step'; })();
  queue.enqueue({ key: 'first', iterator: endless() });
  queue.enqueue({ key: 'replace', iterator: endless() });
  queue.enqueue({ key: 'third', iterator: (function* () { while (true) yield 'third'; })() });
  queue.cancel('replace');
  queue.enqueue({ key: 'replace', iterator: (function* () { while (true) { replacementSteps++; yield 'only-once'; } })() });
  const firstFrame = queue.processFrame(1, 3);
  assert.deepEqual(firstFrame.steps.map(step => step.value), ['step', 'third', 'only-once']);
  assert.equal(replacementSteps, 1);
  assert.equal(queue.size, 3);

  for (let index = 0; index < 500; index++) {
    queue.cancel('replace');
    queue.enqueue({ key: 'replace', iterator: endless() });
  }
  const before = replacementSteps;
  const result = queue.processFrame(2, 2);
  assert.equal(result.steps.length, 2);
  assert.deepEqual(result.steps.map(step => step.job.key), ['first', 'third']);
  assert.equal(replacementSteps, before);
});

test('clear keeps jobs enqueued reentrantly by a disposer reachable', () => {
  const queue = new IncrementalBuildQueue();
  let replacementSteps = 0;
  queue.enqueue({
    key: 'old',
    iterator: iterator(1),
    dispose: () => queue.enqueue({ key: 'new', iterator: (function* () { replacementSteps++; yield 'new'; })() }),
  });
  queue.clear();
  assert.equal(queue.size, 1);
  assert.equal(queue.processFrame(1, 1).steps[0].value, 'new');
  assert.equal(replacementSteps, 1);
});

test('completion latency includes queued frames, preparation and commit without retaining stale jobs', async () => {
  let now = 0;
  const queue = new IncrementalBuildQueue({ now: () => now });
  queue.enqueue({ key: 'stale', iterator: iterator(0) });
  queue.cancel('stale');
  queue.enqueue({ key: 'roads', iterator: iterator(1), commit: () => { now += 2; } });
  now = 5;
  queue.processFrame(1, 1);
  now = 12;
  queue.processFrame(2, 1);
  const before = queue.completionLatency;
  assert.equal(before.meanMs, 14);
  queue.enqueue({ key: 'trees', iterator: iterator(0), prepareBeforeCommit: () => Promise.resolve() });
  queue.processFrame(3, 1);
  now = 44;
  await Promise.resolve();
  assert.equal(before.count, 1);
  assert.deepEqual(queue.completionLatency, {
    count: 2, totalMs: 44, meanMs: 22, lastMs: 30, maxMs: 30, slowestKey: 'trees',
  });
  queue.enqueue({ key: 'failed', iterator: iterator(0), commit() { throw Error('failed'); } });
  assert.throws(() => queue.processFrame(4, 1), /failed/);
  assert.equal(queue.completionLatency.count, 2);
});
