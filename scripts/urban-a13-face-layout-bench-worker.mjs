import { parentPort } from 'node:worker_threads';
import { planUrbanA13FaceLayout } from '../src/world/urban-a13-face-layout.mjs';

parentPort.on('message', ({ index, face, pathPlan, faceFeatures }) => {
  try {
    const result = planUrbanA13FaceLayout(face, pathPlan, faceFeatures);
    parentPort.postMessage({ index, result });
  } catch (error) {
    parentPort.postMessage({ index, error: error instanceof Error ? error.message : String(error) });
  }
});
