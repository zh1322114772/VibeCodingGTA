import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { extractUrbanBlockFaceVariants } from '../src/world/urban-block-faces.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanA13AccessPaths } from '../src/world/urban-a13-layout.mjs';
import { indexUrbanFeaturesByFace } from '../src/world/urban-features-by-face.mjs';
import { URBAN_A13_LANDSCAPE_FACE_IDS } from '../src/world/urban-public-surface.mjs';

const { designedFaces } = extractUrbanBlockFaceVariants(ROAD_EDGES, { parcels: BUILDING_PARCELS });
const targets = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);
const faces = designedFaces.filter(face => targets.has(face.id));
const a13 = planUrbanA13AccessPaths(faces, {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  groundHeightAt: worldElevation,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
});
const furnishingPlan = planUrbanBlockFurnishings(designedFaces, {
  parcels: BUILDING_PARCELS,
  roadEdges: ROAD_EDGES,
  excludedFaceIds: [],
  groundHeightAt: worldElevation,
  includeOccupiedResiduals: true,
  maxFeaturesPerFace: 128,
  residualAreaPerFeature: 360,
  pathPlansByFace: a13.pathPlansByFace,
  reservedFeaturesByFace: a13.reservedFeaturesByFace,
});
const featuresByFace = indexUrbanFeaturesByFace(furnishingPlan);
const jobs = faces.map((face, index) => ({
  index,
  face,
  pathPlan: a13.pathPlansByFace.get(face.id),
  faceFeatures: featuresByFace.get(face.id) ?? [],
}));
const payloadBytes = Buffer.byteLength(JSON.stringify(jobs));
const workerUrl = new URL('./urban-a13-face-layout-bench-worker.mjs', import.meta.url);

async function run(workerCount, round) {
  const start = performance.now();
  const baselineRssBytes = process.memoryUsage().rss;
  let peakRssBytes = baselineRssBytes;
  const sampler = setInterval(() => { peakRssBytes = Math.max(peakRssBytes, process.memoryUsage().rss); }, 20);
  const workers = [];
  try {
    for (let i = 0; i < workerCount; i++) workers.push(new Worker(workerUrl));
    const results = new Array(jobs.length);
    let next = 0;
    let completed = 0;
    await new Promise((resolve, reject) => {
      for (const worker of workers) {
        worker.on('message', message => {
          if (message?.error || !message?.result) return reject(new Error(message?.error ?? 'worker returned no result'));
          results[message.index] = message.result;
          completed += 1;
          if (next < jobs.length) worker.postMessage(jobs[next++]);
          if (completed === jobs.length) resolve();
        });
        worker.on('error', reject);
        if (next < jobs.length) worker.postMessage(jobs[next++]);
      }
    });
    const stableResults = results.map(({ pathPlan, addedFeatures, faceFeatures }) => ({ pathPlan, addedFeatures, faceFeatures }));
    const serialized = JSON.stringify(stableResults);
    const digest = createHash('sha256').update(serialized).digest('hex');
    peakRssBytes = Math.max(peakRssBytes, process.memoryUsage().rss);
    return { round, workers: workerCount, wallMs: +(performance.now() - start).toFixed(1), baselineRssMiB: +(baselineRssBytes / 1048576).toFixed(1), peakRssMiB: +(peakRssBytes / 1048576).toFixed(1), addedRssMiB: +((peakRssBytes - baselineRssBytes) / 1048576).toFixed(1), resultBytes: Buffer.byteLength(serialized), sha256: digest };
  } finally {
    clearInterval(sampler);
    await Promise.all(workers.map(worker => worker.terminate()));
  }
}

if (process.argv[2] !== '--sample' || ![1, 2, 4].includes(Number(process.argv[3])))
  throw new Error('Run one fresh-process sample: node scripts/benchmark-urban-a13-face-workers.mjs --sample <1|2|4> <round>');
const sample = await run(Number(process.argv[3]), Number(process.argv[4]));
console.log(JSON.stringify({
  ...sample,
  benchmark: 'current production A13 face planner inputs, Node worker_threads proxy for dedicated module workers',
  hashScope: 'pathPlan, addedFeatures, and faceFeatures; excludes per-run timing metrics',
  targetFaces: jobs.map(({ face }) => ({ id: face.id, areaM2: +face.area.toFixed(1), vertices: face.polygon.length })),
  plannedFeatureCount: furnishingPlan.length,
  prepMs: +a13.pathPlanningMs.toFixed(1),
  reservationMs: +a13.bedReservationMs.toFixed(1),
  payloadBytes,
}));
