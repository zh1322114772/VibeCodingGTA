import assert from 'node:assert/strict';
import { planUrbanA13Faces } from '../src/world/urban-a13-face-layout-pool.mjs';

const faces = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
const pathPlans = new Map(faces.map(face => [face.id, { id: `path-${face.id}` }]));
const features = new Map(faces.map(face => [face.id, [{ id: `feature-${face.id}` }]]));
const completionOrder = [];

function fakeWorkerFactory({ fail = false } = {}) {
  const workers = [];
  const factory = () => {
    const workerIndex = workers.length;
    const listeners = new Map();
    const worker = {
      terminated: false,
      addEventListener(type, listener) {
        const callbacks = listeners.get(type) ?? [];
        callbacks.push(listener);
        listeners.set(type, callbacks);
      },
      postMessage(message) {
        const delay = workerIndex === 0 ? 18 : 1;
        setTimeout(() => {
          if (worker.terminated) return;
          completionOrder.push(message.index);
          const response = fail && message.index === 0
            ? { index: message.index, error: 'simulated face planner failure' }
            : { index: message.index, result: { planned: message.face.id, inputPath: message.pathPlan.id,
              inputFeature: message.faceFeatures[0].id } };
          for (const listener of listeners.get('message') ?? []) listener({ data: response });
        }, delay);
      },
      terminate() { worker.terminated = true; },
    };
    workers.push(worker);
    return worker;
  };
  return { factory, workers };
}

const parallelHarness = fakeWorkerFactory();
const parallelResults = await planUrbanA13Faces(faces, pathPlans, features, {
  workerFactory: parallelHarness.factory,
  synchronousPlanner: () => { throw new Error('parallel path unexpectedly used fallback'); },
});
assert.equal(parallelHarness.workers.length, 2, 'pool is capped at two workers');
assert.deepEqual(parallelResults.map(result => result.planned), faces.map(face => face.id),
  'completion order does not change returned face order');
assert.deepEqual(parallelResults.map(result => result.inputPath), faces.map(face => `path-${face.id}`));
assert.deepEqual(parallelResults.map(result => result.inputFeature), faces.map(face => `feature-${face.id}`));
assert.notDeepEqual(completionOrder.slice(0, faces.length), [0, 1, 2, 3, 4], 'fake workers complete out of order');
assert.ok(parallelHarness.workers.every(worker => worker.terminated));

const fallbackHarness = fakeWorkerFactory({ fail: true });
const fallbackCalls = [];
const fallbackResults = await planUrbanA13Faces(faces.slice(0, 3), pathPlans, features, {
  workerFactory: fallbackHarness.factory,
  synchronousPlanner(face, pathPlan, faceFeatures) {
    fallbackCalls.push(face.id);
    return { planned: face.id, inputPath: pathPlan.id, inputFeature: faceFeatures[0].id };
  },
});
assert.deepEqual(fallbackCalls, ['a', 'b', 'c'], 'worker failure recomputes all faces synchronously in order');
assert.deepEqual(fallbackResults.map(result => result.planned), ['a', 'b', 'c']);
assert.ok(fallbackHarness.workers.every(worker => worker.terminated));
console.log('A13 face worker coordinator preserves order, caps workers, and falls back cleanly');
