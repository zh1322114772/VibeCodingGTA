export function shouldRetainWorldChunk(terrainIndexCount, contentChildCount) {
  return (Number.isFinite(terrainIndexCount) && terrainIndexCount > 0)
    || (Number.isFinite(contentChildCount) && contentChildCount > 0);
}
