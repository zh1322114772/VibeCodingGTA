/**
 * Select the bridge surface identity to carry into the next simulation step.
 * Distances are measured in world metres from the vehicle center to the prior
 * bridge centerline.
 *
 * A fresh sample always wins (including at a grade-separated crossing). If a
 * sample briefly misses, the previous bridge may be retained while the car is
 * still inside its configured corridor. Once it leaves that corridor, the
 * stale identity is released so another surface can be acquired.
 */
export function selectBridgeSurfaceLatch({
  sampledBridgeId,
  previousBridgeId,
  distanceToPreviousBridgeM,
  retentionDistanceM,
} = {}) {
  const validId = value => value === null
    || (typeof value === 'string' && value.trim().length > 0);
  if (!validId(sampledBridgeId) || !validId(previousBridgeId)) {
    throw new TypeError('Bridge IDs must be null or non-empty strings');
  }
  if (![distanceToPreviousBridgeM, retentionDistanceM].every(Number.isFinite)
      || distanceToPreviousBridgeM < 0 || retentionDistanceM < 0) {
    throw new RangeError('Bridge latch distances must be finite, nonnegative metres');
  }

  if (sampledBridgeId !== null) return sampledBridgeId;
  if (previousBridgeId !== null && distanceToPreviousBridgeM <= retentionDistanceM) {
    return previousBridgeId;
  }
  return null;
}
