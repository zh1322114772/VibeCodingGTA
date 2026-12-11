import { planUrbanA13FaceLayout } from './urban-a13-face-layout.mjs';

self.addEventListener('message', ({ data }) => {
  try {
    const result = planUrbanA13FaceLayout(data.face, data.pathPlan, data.faceFeatures);
    self.postMessage({ index: data.index, result });
  } catch (error) {
    self.postMessage({ index: data?.index, error: error instanceof Error ? error.message : String(error) });
  }
});
