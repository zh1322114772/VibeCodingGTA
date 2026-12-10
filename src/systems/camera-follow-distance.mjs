const MIN_FOLLOW_DISTANCE = 0;
const MAX_FOLLOW_DISTANCE = 8.4;
const INWARD_EASING_RATE = 11;
const OUTWARD_EASING_RATE = 3.5;

/**
 * Ease a third-person camera's horizontal follow distance toward the closest
 * collision-safe distance. Exponential damping is frame-rate independent and
 * cannot overshoot the target; the caller still hard-clips the camera pose.
 */
export function easeCameraFollowDistance(currentDistance, targetDistance, deltaSeconds) {
  if (![currentDistance, targetDistance, deltaSeconds].every(Number.isFinite)
      || deltaSeconds < 0) {
    throw new RangeError('Camera follow distance inputs must be finite and deltaSeconds non-negative');
  }

  const current = Math.max(MIN_FOLLOW_DISTANCE, Math.min(MAX_FOLLOW_DISTANCE, currentDistance));
  const target = Math.max(MIN_FOLLOW_DISTANCE, Math.min(MAX_FOLLOW_DISTANCE, targetDistance));
  if (deltaSeconds === 0 || current === target) return current;

  const rate = target < current ? INWARD_EASING_RATE : OUTWARD_EASING_RATE;
  const eased = current + (target - current) * (1 - Math.exp(-rate * deltaSeconds));
  return Math.max(Math.min(current, target), Math.min(Math.max(current, target), eased));
}
