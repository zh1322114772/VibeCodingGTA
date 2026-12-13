/**
 * Select the bridge surface identity to carry into the next simulation step.
 * Distances are measured in world metres from the vehicle center to the prior
 * bridge centerline.
 *
 * Keep the current deck through short sample gaps and grade-separated
 * crossings. A different deck can take over while the old deck is still in
 * range only when their heights form a continuous surface (a ramp/join), or
 * when heading evidence says the vehicle has left the old road. Height and
 * alignment inputs are optional so callers without geometry metadata retain
 * the original simple behavior.
 */
export function selectBridgeSurfaceLatch({
  sampledBridgeId,
  previousBridgeId,
  distanceToPreviousBridgeM,
  retentionDistanceM,
  sampledBridgeHeightM,
  previousBridgeHeightM,
  sampledBridgeAlignment,
  previousBridgeAlignment,
  bridgeSwitchHeightToleranceM = 1.25,
  minimumTravelAlignment = 0.25,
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

  const optionalNumbers = [sampledBridgeHeightM, previousBridgeHeightM,
    sampledBridgeAlignment, previousBridgeAlignment];
  if (optionalNumbers.some(value => value !== undefined && !Number.isFinite(value))) {
    throw new RangeError('Bridge latch geometry metadata must be finite when provided');
  }
  if (![bridgeSwitchHeightToleranceM, minimumTravelAlignment].every(Number.isFinite)
      || bridgeSwitchHeightToleranceM < 0 || minimumTravelAlignment < 0 || minimumTravelAlignment > 1) {
    throw new RangeError('Bridge latch hysteresis settings are invalid');
  }

  const previousInRange = previousBridgeId !== null
    && distanceToPreviousBridgeM <= retentionDistanceM;
  if (sampledBridgeId !== null) {
    if (sampledBridgeId === previousBridgeId) return sampledBridgeId;
    if (previousInRange && Number.isFinite(sampledBridgeHeightM)
        && Number.isFinite(previousBridgeHeightM)
        && Math.abs(sampledBridgeHeightM - previousBridgeHeightM) > bridgeSwitchHeightToleranceM) {
      const oldHeadingStillFits = previousBridgeAlignment === undefined
        || previousBridgeAlignment >= minimumTravelAlignment;
      const newHeadingFits = sampledBridgeAlignment === undefined
        || sampledBridgeAlignment >= minimumTravelAlignment;
      // At an overpass, position overlap is not proof that the vehicle changed
      // decks. Keep its known support surface while it is in the corridor and
      // its heading still follows that road. A clear turn onto the other road
      // releases the latch immediately.
      if (oldHeadingStillFits && newHeadingFits
          && (previousBridgeAlignment === undefined || sampledBridgeAlignment === undefined
            || previousBridgeAlignment >= sampledBridgeAlignment - 0.08)) {
        return previousBridgeId;
      }
    }
    return sampledBridgeId;
  }
  if (previousInRange) {
    return previousBridgeId;
  }
  return null;
}
