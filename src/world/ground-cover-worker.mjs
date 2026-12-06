import { BUILDING_PARCELS } from './buildings.mjs';
import { createEntryPathMask } from './entry-path-mask.mjs';
import { WORLD_MANIFEST } from './manifest.mjs';
import { generateFlowerClusters, generateGroundCover } from './ground-cover-generation.mjs';
import { packGroundCoverByChunk } from './ground-cover-payload.mjs';

const entryPathMask = createEntryPathMask(BUILDING_PARCELS);

export function createGroundCoverStagePayload({
  kind,
  seed = WORLD_MANIFEST.seed,
  count = kind === 'shrubs' ? 60_000 : 180_000,
} = {}) {
  if (!Number.isInteger(seed) || !Number.isInteger(count) || count < 1
      || !['shrubs', 'flowers'].includes(kind)) {
    throw new RangeError('Ground cover worker stages need a valid kind, integer seed, and positive count');
  }
  const start = performance.now();
  const entries = kind === 'shrubs'
    ? generateGroundCover(seed ^ 0x51a7, count, 'shrub', 10, 5)
    : generateFlowerClusters(seed ^ 0xa613, count);
  const packed = packGroundCoverByChunk(entries, entryPathMask, kind === 'shrubs' ? 0.8 : 0.5);
  const transfer = [...packed.buckets.values()].map(bucket => bucket.buffer);
  return {
    message: {
      type: `${kind}-ready`,
      seed,
      byChunk: Object.fromEntries(packed.buckets),
      count: packed.count,
      filteredCount: packed.filteredCount,
      generationMs: +(performance.now() - start).toFixed(1),
    },
    transfer,
  };
}

export function createGroundCoverWorkerPayload({ seed = WORLD_MANIFEST.seed, shrubCount = 60_000, flowerCount = 180_000 } = {}) {
  if (!Number.isInteger(seed) || !Number.isInteger(shrubCount) || shrubCount < 1
      || !Number.isInteger(flowerCount) || flowerCount < 1) {
    throw new RangeError('Ground cover worker settings must use an integer seed and positive counts');
  }
  const shrubs = createGroundCoverStagePayload({ kind: 'shrubs', seed, count: shrubCount });
  const flowers = createGroundCoverStagePayload({ kind: 'flowers', seed, count: flowerCount });
  return {
    messages: [shrubs.message, flowers.message],
    transfer: [...shrubs.transfer, ...flowers.transfer],
  };
}

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function') {
  self.addEventListener('message', async event => {
    if (event.data?.type !== 'generate-ground-cover') return;
    try {
      const shrubs = createGroundCoverStagePayload({ kind: 'shrubs', seed: event.data.seed });
      self.postMessage(shrubs.message, shrubs.transfer);
      await new Promise(resolve => setTimeout(resolve, 0));
      const flowers = createGroundCoverStagePayload({ kind: 'flowers', seed: event.data.seed });
      self.postMessage(flowers.message, flowers.transfer);
      self.postMessage({ type: 'ground-cover-done' });
    } catch (error) {
      self.postMessage({ type: 'ground-cover-error', message: error instanceof Error ? error.message : String(error) });
    }
  });
}
