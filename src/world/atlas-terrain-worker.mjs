import { createAtlasTerrainCanvas } from './atlas.mjs';
import { REGIONS, WORLD_MANIFEST, isWorldLand, worldElevation } from './manifest.mjs';

self.addEventListener('message', event => {
  const resolution = Number.isSafeInteger(event.data?.resolution) ? event.data.resolution : 400;
  try {
    const canvas = createAtlasTerrainCanvas(
      { createElement: () => new OffscreenCanvas(1, 1) },
      WORLD_MANIFEST.envelope,
      isWorldLand,
      { elevationAt: worldElevation, regions: REGIONS, resolution },
    );
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage({ bitmap }, [bitmap]);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
}, { once: true });
