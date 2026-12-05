const normalizeTier = lod => lod === 'skyline' ? 'coarse' : lod;

/** Check whether a staged proxy tier still matches the chunk's current LOD. */
export function isRegionalBuildingProxyTargetCurrent({
  desiredLod,
  visibleLod,
  targetLod,
  buildTargetLod,
}) {
  const desired = normalizeTier(desiredLod);
  const visible = normalizeTier(visibleLod);
  return visible === targetLod && buildTargetLod === targetLod && desired === targetLod;
}
