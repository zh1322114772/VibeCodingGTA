/**
 * Conservative distance policy for a 250 m world chunk grid.
 * Distances are in metres. This module has no runtime or renderer dependencies.
 */

const CHUNK_SIZE_METRES = 250;
const ON_FOOT_ACTIVE_METRES = 250;
const ON_FOOT_RETENTION_METRES = 500;
const VEHICLE_ACTIVE_METRES = 250;
const VEHICLE_RETENTION_METRES = 500;
const HYSTERESIS_METRES = 125;
const HYSTERESIS_SPEED_MPS = 2.5;
const STREAMING_FRAME_TARGET_MS = 1000 / 60;
const STREAMING_FRAME_RESERVE_MS = 1;
const MAX_INCREMENTAL_BUILD_STEPS_PER_FRAME = 512;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finiteNonNegative = (value, fallback = 0) =>
  Number.isFinite(value) ? Math.max(0, value) : fallback;

/**
 * Select active and retention radii for chunk streaming.
 *
 * @param {{mode?: string, quality?: string|number, speed?: number,
 *   altitude?: number, previous?: {activeRadius?: number, retentionRadius?: number}}} options
 *   Speed and altitude are metres/second and metres. `previous` is the policy
 *   result from the preceding update and provides one chunk of downward
 *   hysteresis at tier boundaries.
 * @returns {{activeRadius: number, retentionRadius: number}}
 */
export function chooseStreamingRadii({
  mode = 'ground',
  quality = 'high',
  speed = 0,
  altitude = 0,
  previous,
} = {}) {
  const normalizedMode = String(mode).toLowerCase();
  const speedMps = finiteNonNegative(speed);
  const altitudeM = finiteNonNegative(altitude);

  // Four tiers keep the ground footprint small while adding lead distance for
  // vehicles and aircraft. Radii are rounded to the 250 m chunk grid.
  let tier = 0;
  if (normalizedMode === 'air' || normalizedMode === 'flight' || normalizedMode === 'plane' || altitudeM >= 300) tier = 2;
  if (altitudeM >= 1000) tier = 3;
  // Normal urban driving should keep the compact 250 m footprint. A 500 m
  // radius activates 21 chunks at once; reserve those wider rings for highway
  // speeds where they provide useful lead time for the next road segment.
  if (speedMps >= 30 || altitudeM >= 300) tier = Math.max(tier, 1);
  if (speedMps >= 55 || altitudeM >= 1000) tier = Math.max(tier, 2);
  if (speedMps >= 85 || altitudeM >= 2500) tier = 3;

  const qualityScale = qualityScaleFor(quality);
  const vehicleMode = normalizedMode === 'vehicle';
  const activeByTier = [vehicleMode ? VEHICLE_ACTIVE_METRES : ON_FOOT_ACTIVE_METRES, 500, 750, 1000];
  const retentionByTier = [vehicleMode ? VEHICLE_RETENTION_METRES : ON_FOOT_RETENTION_METRES, 750, 1000, 1250];

  // Keep the local gameplay radius compact and spend additional coverage ahead
  // of faster travel. The 250 m rings preserve collision and prefetch headroom.
  let activeRadius = roundToChunk(activeByTier[tier] * qualityScale);
  let retentionRadius = roundToChunk(retentionByTier[tier] * qualityScale);
  activeRadius = Math.max(vehicleMode ? VEHICLE_ACTIVE_METRES : ON_FOOT_ACTIVE_METRES, activeRadius);
  retentionRadius = Math.max(vehicleMode ? VEHICLE_RETENTION_METRES : ON_FOOT_RETENTION_METRES, retentionRadius);

  // When conditions fall, retain the prior tier until they fall at least one
  // chunk below its entry boundary. This avoids radius oscillation around a
  // speed/altitude threshold. Never apply this when the prior result is invalid.
  const priorActive = previous?.activeRadius;
  const priorRetention = previous?.retentionRadius;
  if (Number.isFinite(priorActive) && Number.isFinite(priorRetention)) {
    const priorTier = activeByTier.findIndex((radius) => roundToChunk(radius * qualityScale) === priorActive);
    if (priorTier > tier && isWithinTierExitHysteresis(priorTier, speedMps, altitudeM, normalizedMode)) {
      activeRadius = Math.max(activeRadius, priorActive);
      retentionRadius = Math.max(retentionRadius, priorRetention);
    }
  }

  return {
    activeRadius,
    retentionRadius: Math.max(activeRadius, retentionRadius),
  };
}

/**
 * Limit chunk activation while the title screen is visible. Retention stays
 * governed by the regular streaming policy so starting the game can expand
 * the active footprint without changing world or LOD distance bands.
 *
 * @param {{activeRadius: number, retentionRadius: number}} radii
 * @param {{started?: boolean, activeRadiusCap?: number}} options
 * @returns {{activeRadius: number, retentionRadius: number}}
 */
export function limitTitleScreenChunkActivation(
  radii,
  { started = false, activeRadiusCap = 800 } = {},
) {
  if (started) return { ...radii };
  const activeRadius = Math.min(radii.activeRadius, finiteNonNegative(activeRadiusCap));
  return {
    activeRadius,
    retentionRadius: Math.max(activeRadius, radii.retentionRadius),
  };
}

/** Spend measured 60 Hz frame headroom on resumable chunk work, without stealing queued steps. */
export function chooseIncrementalStreamingBudget(previousFrameWorkMs, { previousStreamingWorkMs = 0, hasPendingWork = false } = {}) {
  if (!Number.isFinite(previousFrameWorkMs)) {
    return { maxSteps: MAX_INCREMENTAL_BUILD_STEPS_PER_FRAME, budgetMs: 4 };
  }
  const streamingWorkMs = finiteNonNegative(previousStreamingWorkMs);
  const remainingFrameBudget = Math.max(0,
    STREAMING_FRAME_TARGET_MS - STREAMING_FRAME_RESERVE_MS
      - Math.max(0, previousFrameWorkMs - streamingWorkMs));
  const headroomBudgetMs = Math.floor(Math.min(5, remainingFrameBudget) * 2) / 2;
  // The regional queue is serviced by the 100 ms LOD scan. Keep a tiny
  // heartbeat when a scene has no measured frame headroom so detail work
  // cannot starve forever at a sustained sub-60 FPS frame time.
  const budgetMs = headroomBudgetMs > 0 ? headroomBudgetMs : hasPendingWork ? 1 : 0;
  return {
    // Iterator steps are atomic and cannot be interrupted once started. Leave
    // empty queues at zero work; pending queues use only the small heartbeat
    // when the measured frame has no remaining headroom.
    maxSteps: budgetMs > 0 ? MAX_INCREMENTAL_BUILD_STEPS_PER_FRAME : 0,
    budgetMs,
  };
}

/** Keep the player chunk ahead of broad ring activation, then allow bounded parallel staging. */
export function chooseTerrainActivationConcurrency({ playerChunkReady = false, maxConcurrent = 4 } = {}) {
  if (typeof playerChunkReady !== 'boolean') throw new TypeError('Player chunk readiness must be boolean');
  if (!Number.isSafeInteger(maxConcurrent) || maxConcurrent < 1) {
    throw new RangeError('Maximum concurrent terrain activations must be a positive safe integer');
  }
  return playerChunkReady ? maxConcurrent : 1;
}

function qualityScaleFor(quality) {
  if (typeof quality === 'number' && Number.isFinite(quality)) {
    return quality <= 0 ? 0.75 : quality < 0.5 ? 0.85 : 1;
  }
  switch (String(quality).toLowerCase()) {
    case 'low':
    case 'performance': return 0.75;
    case 'medium': return 0.85;
    default: return 1;
  }
}

function roundToChunk(distance) {
  return Math.max(CHUNK_SIZE_METRES, Math.ceil(distance / CHUNK_SIZE_METRES) * CHUNK_SIZE_METRES);
}

function isWithinTierExitHysteresis(priorTier, speed, altitude, mode) {
  const speedEntry = [0, 30, 55, 85][priorTier];
  const altitudeEntry = [0, 300, 1000, 1000][priorTier];
  const speedHoldsTier = speed >= Math.max(0, speedEntry - HYSTERESIS_SPEED_MPS);
  const altitudeHoldsTier = (mode === 'air' || mode === 'flight' || mode === 'plane')
    && altitude >= Math.max(0, altitudeEntry - HYSTERESIS_METRES);
  return speedHoldsTier || altitudeHoldsTier;
}

