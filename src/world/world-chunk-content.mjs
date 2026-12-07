export function shouldRetainWorldChunk(terrainIndexCount, contentChildCount) {
  return (Number.isFinite(terrainIndexCount) && terrainIndexCount > 0)
    || (Number.isFinite(contentChildCount) && contentChildCount > 0);
}

export function worldChunkRetainedContentCount({
  renderedChildCount = 0,
  deferredDetailCount = 0,
  regionalParcelCount = 0,
  hasRoadData = false,
} = {}) {
  // Avoid allocating a temporary array for each chunk inspected by streaming.
  // Keep the same first-positive priority as the original ordered search.
  if (Number.isFinite(renderedChildCount) && renderedChildCount > 0) return renderedChildCount;
  if (Number.isFinite(deferredDetailCount) && deferredDetailCount > 0) return deferredDetailCount;
  if (Number.isFinite(regionalParcelCount) && regionalParcelCount > 0) return regionalParcelCount;
  return hasRoadData ? 1 : 0;
}
