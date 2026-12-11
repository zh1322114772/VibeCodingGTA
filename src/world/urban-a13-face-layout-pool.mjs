import { planUrbanA13FaceLayout } from './urban-a13-face-layout.mjs';

const MAX_A13_FACE_WORKERS = 2;

function defaultWorkerFactory() {
  if (typeof Worker !== 'function') return null;
  return new Worker(new URL('./urban-a13-face-layout.worker.mjs', import.meta.url), { type: 'module' });
}

function planSynchronously(faces, pathPlansByFace, furnishingFeaturesByFace, planner) {
  return faces.map(face => planner(face, pathPlansByFace.get(face.id), furnishingFeaturesByFace.get(face.id) ?? []));
}

/** Plan independent A13 faces on at most two workers, returning results by input index. */
export async function planUrbanA13Faces(faces, pathPlansByFace, furnishingFeaturesByFace, {
  workerFactory = defaultWorkerFactory,
  synchronousPlanner = planUrbanA13FaceLayout,
} = {}) {
  if (!faces.length) return [];
  if (typeof workerFactory !== 'function')
    return planSynchronously(faces, pathPlansByFace, furnishingFeaturesByFace, synchronousPlanner);

  const workerCount = Math.min(MAX_A13_FACE_WORKERS, faces.length);
  const workers = [];
  const terminate = () => {
    for (const worker of workers) {
      try { worker.terminate(); } catch {}
    }
  };
  try {
    for (let index = 0; index < workerCount; index += 1) {
      const worker = workerFactory();
      if (!worker) throw new Error('A13 face worker is unavailable');
      workers.push(worker);
    }
  } catch {
    terminate();
    return planSynchronously(faces, pathPlansByFace, furnishingFeaturesByFace, synchronousPlanner);
  }

  const results = new Array(faces.length);
  return new Promise((resolve, reject) => {
    let nextIndex = 0;
    let completed = 0;
    let settled = false;
    const onFallback = () => {
      if (settled) return;
      settled = true;
      terminate();
      try {
        resolve(planSynchronously(faces, pathPlansByFace, furnishingFeaturesByFace, synchronousPlanner));
      } catch (error) {
        reject(error);
      }
    };
    const onComplete = () => {
      if (completed !== faces.length || settled) return;
      settled = true;
      terminate();
      resolve(results);
    };

    const assignNext = worker => {
      if (nextIndex >= faces.length || settled) return;
      const index = nextIndex++;
      const face = faces[index];
      try {
        worker.postMessage({
          index,
          face,
          pathPlan: pathPlansByFace.get(face.id),
          faceFeatures: furnishingFeaturesByFace.get(face.id) ?? [],
        });
      } catch {
        onFallback();
      }
    };

    try {
      workers.forEach((worker, workerIndex) => {
        let activeIndex = null;
        worker.addEventListener('message', event => {
          if (settled) return;
          const message = event.data;
          if (!message || message.error || message.index !== activeIndex || !message.result) {
            onFallback();
            return;
          }
          results[activeIndex] = message.result;
          activeIndex = null;
          completed += 1;
          if (nextIndex < faces.length) activeIndex = nextIndex;
          assignNext(worker);
          onComplete();
        });
        worker.addEventListener('error', onFallback);
        worker.addEventListener('messageerror', onFallback);
        if (workerIndex < faces.length) {
          activeIndex = nextIndex;
          assignNext(worker);
        }
      });
    } catch {
      onFallback();
    }
  });
}
