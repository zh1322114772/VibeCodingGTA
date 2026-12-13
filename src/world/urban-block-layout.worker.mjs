async function readLayout(asset) {
  const response = await fetch(asset);
  if (!response.ok) throw new Error('Layout unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const layout = await new Response(stream).json();
  for (const key of ['urbanBlockFaces','urbanBlockFurnishingPlan','urbanPublicSurfacePlans','portYardDetailPlan']) {
    if (!Array.isArray(layout[key]) || !layout[key].length) throw new Error('Incomplete layout');
  }
  return layout;
}

self.addEventListener('message', async ({ data }) => {
  try {
    if (data?.asset && typeof DecompressionStream === 'function') {
      try {
        const layout = await readLayout(data.asset);
        self.postMessage(layout);
        return;
      } catch (error) {
        console.warn('Rebuilding city layout locally', error);
      }
    }
    const { planUrbanBlockLayout } = await import('./urban-block-layout.mjs');
    self.postMessage(await planUrbanBlockLayout(data));
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
});
