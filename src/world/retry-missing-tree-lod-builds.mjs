/** Retry tree LOD work that was canceled before its chunk became active. */
export function retryMissingTreeLodBuilds(chunks, requestLod) {
  if (chunks == null || typeof chunks[Symbol.iterator] !== 'function') {
    throw new TypeError('Tree LOD retry requires an iterable of active chunks');
  }
  if (typeof requestLod !== 'function') throw new TypeError('Tree LOD retry requires a build callback');

  let queued = 0;
  for (const chunk of chunks) {
    const data = chunk?.userData;
    if (!data?.treeCount || typeof data.setTreeLod !== 'function') continue;
    const desiredLod = data.visibilityLodLevel ?? data.lodLevel;
    if (!desiredLod || desiredLod === 'skyline' || data.treeBuiltLod === desiredLod || data.treeBuildTargetLod) continue;
    requestLod(chunk, desiredLod);
    queued += 1;
  }
  return queued;
}
