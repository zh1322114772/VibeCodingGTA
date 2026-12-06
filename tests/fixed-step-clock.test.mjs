import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createFixedStepClock,
  FIXED_SIMULATION_STEP_SECONDS,
  MAX_SIMULATION_CATCH_UP_STEPS,
  MAX_SIMULATION_FRAME_DELTA_SECONDS,
} from '../src/core/fixed-step-clock.mjs';

const closeTo = (actual, expected, tolerance = 1e-9) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
};

test('accumulates substeps and advances only on complete fixed ticks', () => {
  const clock = createFixedStepClock();
  assert.equal(clock.advance(FIXED_SIMULATION_STEP_SECONDS / 2).steps, 0);
  const secondHalf = clock.advance(FIXED_SIMULATION_STEP_SECONDS / 2);
  assert.equal(secondHalf.steps, 1);
  closeTo(secondHalf.simulationTimeSeconds, FIXED_SIMULATION_STEP_SECONDS);
  closeTo(secondHalf.interpolationAlpha, 0);
});

test('produces equivalent simulation time at 30, 60, and 120 rendered frames per second', () => {
  const simulationTimes = [30, 60, 120].map(frameRate => {
    const clock = createFixedStepClock();
    for (let frame = 0; frame < frameRate; frame += 1) clock.advance(1 / frameRate);
    return clock.state.simulationTimeSeconds;
  });
  for (const time of simulationTimes) closeTo(time, 1);
});

test('clamps a long frame to 100 ms and never runs more than five catch-up steps', () => {
  const clock = createFixedStepClock();
  const result = clock.advance(.35);
  assert.equal(result.acceptedFrameDeltaSeconds, MAX_SIMULATION_FRAME_DELTA_SECONDS);
  assert.equal(result.steps, MAX_SIMULATION_CATCH_UP_STEPS);
  assert.ok(result.droppedSeconds >= .2666666);
  assert.ok(result.accumulatorSeconds < FIXED_SIMULATION_STEP_SECONDS);
  closeTo(result.simulationTimeSeconds, MAX_SIMULATION_CATCH_UP_STEPS * FIXED_SIMULATION_STEP_SECONDS);
});

test('drops overflow after the five-step cap while retaining only fractional interpolation time', () => {
  const clock = createFixedStepClock();
  const result = clock.advance(MAX_SIMULATION_FRAME_DELTA_SECONDS);
  assert.equal(result.steps, MAX_SIMULATION_CATCH_UP_STEPS);
  closeTo(result.droppedSeconds, FIXED_SIMULATION_STEP_SECONDS);
  closeTo(result.accumulatorSeconds, 0);
  closeTo(result.interpolationAlpha, 0);
});

test('reset clears paused backlog without rewinding simulation time or dropped-time totals', () => {
  const clock = createFixedStepClock();
  const first = clock.advance(FIXED_SIMULATION_STEP_SECONDS * 1.5);
  assert.equal(first.steps, 1);
  closeTo(clock.resetAccumulator(), FIXED_SIMULATION_STEP_SECONDS / 2);
  const afterReset = clock.advance(FIXED_SIMULATION_STEP_SECONDS / 2);
  assert.equal(afterReset.steps, 0);
  closeTo(afterReset.simulationTimeSeconds, FIXED_SIMULATION_STEP_SECONDS);
  closeTo(afterReset.interpolationAlpha, .5);
});

test('rejects invalid clock settings and frame deltas', () => {
  assert.throws(() => createFixedStepClock({ stepSeconds: 0 }), RangeError);
  assert.throws(() => createFixedStepClock({ maxFrameDeltaSeconds: Infinity }), RangeError);
  assert.throws(() => createFixedStepClock({ maxSteps: 1.5 }), RangeError);
  const clock = createFixedStepClock();
  assert.throws(() => clock.advance(-.01), RangeError);
  assert.throws(() => clock.advance(NaN), RangeError);
});
