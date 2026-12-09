/** Resolve the support plane under an on-foot actor. */
export function resolveOnFootSurfacePose({
  terrainY,
  bridgeDeck = null,
  currentBridgeEdgeId = null,
  maxStepUpM = 0.75,
} = {}) {
  if (!Number.isFinite(terrainY)) {
    throw new RangeError('On-foot surface pose needs a finite terrain elevation');
  }
  if (!Number.isFinite(maxStepUpM) || maxStepUpM < 0) {
    throw new RangeError('On-foot surface pose needs a finite non-negative step-up limit');
  }

  if (!bridgeDeck || !Number.isFinite(bridgeDeck.y) || bridgeDeck.y < terrainY
      || typeof bridgeDeck.edgeId !== 'string') {
    return Object.freeze({ y: terrainY, bridgeEdgeId: null });
  }

  const latched = bridgeDeck.edgeId === currentBridgeEdgeId;
  if (!latched && bridgeDeck.y - terrainY > maxStepUpM) {
    return Object.freeze({ y: terrainY, bridgeEdgeId: null });
  }

  return Object.freeze({
    y: Math.max(terrainY, bridgeDeck.y),
    bridgeEdgeId: bridgeDeck.edgeId,
  });
}
