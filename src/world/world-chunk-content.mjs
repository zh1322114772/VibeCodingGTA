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
  const count = [renderedChildCount, deferredDetailCount, regionalParcelCount]
    .find(value => Number.isFinite(value) && value > 0);
  return count ?? (hasRoadData ? 1 : 0);
}
