export const FIXED_SIMULATION_STEP_SECONDS = 1 / 60;
export const MAX_SIMULATION_FRAME_DELTA_SECONDS = 0.1;
export const MAX_SIMULATION_CATCH_UP_STEPS = 5;

const CLOCK_EPSILON = 1e-10;

export function createFixedStepClock({
  stepSeconds = FIXED_SIMULATION_STEP_SECONDS,
  maxFrameDeltaSeconds = MAX_SIMULATION_FRAME_DELTA_SECONDS,
  maxSteps = MAX_SIMULATION_CATCH_UP_STEPS,
} = {}) {
  if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) {
    throw new RangeError('Fixed simulation step must be positive and finite');
  }
  if (!Number.isFinite(maxFrameDeltaSeconds) || maxFrameDeltaSeconds <= 0) {
    throw new RangeError('Maximum frame delta must be positive and finite');
  }
  if (!Number.isSafeInteger(maxSteps) || maxSteps <= 0) {
    throw new RangeError('Maximum catch-up steps must be a positive safe integer');
  }

  let accumulatorSeconds = 0;
  let simulationTimeSeconds = 0;
  let totalDroppedSeconds = 0;

  function advance(frameDeltaSeconds) {
    if (!Number.isFinite(frameDeltaSeconds) || frameDeltaSeconds < 0) {
      throw new RangeError('Frame delta must be finite and non-negative');
    }

    const acceptedFrameDeltaSeconds = Math.min(frameDeltaSeconds, maxFrameDeltaSeconds);
    let droppedSeconds = frameDeltaSeconds - acceptedFrameDeltaSeconds;
    accumulatorSeconds += acceptedFrameDeltaSeconds;
    const requestedSteps = Math.floor((accumulatorSeconds + CLOCK_EPSILON) / stepSeconds);
    const steps = Math.min(requestedSteps, maxSteps);
    accumulatorSeconds -= steps * stepSeconds;

    // Drop whole-step backlog after the cap, retaining only interpolation remainder.
    if (accumulatorSeconds >= stepSeconds - CLOCK_EPSILON) {
      const remainderSeconds = accumulatorSeconds % stepSeconds;
      droppedSeconds += accumulatorSeconds - remainderSeconds;
      accumulatorSeconds = remainderSeconds;
    }
    if (accumulatorSeconds < CLOCK_EPSILON) accumulatorSeconds = 0;

    simulationTimeSeconds += steps * stepSeconds;
    totalDroppedSeconds += droppedSeconds;
    return {
      steps,
      stepSeconds,
      acceptedFrameDeltaSeconds,
      droppedSeconds,
      totalDroppedSeconds,
      simulationTimeSeconds,
      accumulatorSeconds,
      interpolationAlpha: accumulatorSeconds / stepSeconds,
    };
  }

  function resetAccumulator() {
    const discardedSeconds = accumulatorSeconds;
    accumulatorSeconds = 0;
    return discardedSeconds;
  }

  return {
    advance,
    resetAccumulator,
    get state() {
      return { accumulatorSeconds, simulationTimeSeconds, totalDroppedSeconds };
    },
  };
}
