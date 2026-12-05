/** Return whether a full tree LOD request must wait for its simplified warmup. */
export function shouldDeferTreeLodPromotion({ desiredLod, warmupLod, builtLod, buildTargetLod }) {
  return desiredLod === 'full'
    && warmupLod === 'simplified'
    && builtLod !== 'simplified'
    && buildTargetLod === 'simplified';
}
