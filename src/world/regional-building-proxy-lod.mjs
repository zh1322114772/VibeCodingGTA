import { shouldDeferTreeLodPromotion } from './tree-lod-warmup.mjs';

const normalizeTier = lod => lod === 'skyline' ? 'coarse' : lod;

/** Check whether a staged proxy tier still matches the chunk's current LOD. */
export function isRegionalBuildingProxyTargetCurrent({
  desiredLod,
  visibleLod,
  targetLod,
  buildTargetLod,
  warmupLod,
  builtLod,
}) {
  const desired = normalizeTier(desiredLod);
  const visible = normalizeTier(visibleLod);
  if (visible !== targetLod || buildTargetLod !== targetLod) return false;
  if (desired === targetLod) return true;
  return targetLod === 'simplified'
    && desired === 'full'
    && shouldDeferTreeLodPromotion({
      desiredLod: desired,
      warmupLod,
      builtLod,
      buildTargetLod,
    });
}
