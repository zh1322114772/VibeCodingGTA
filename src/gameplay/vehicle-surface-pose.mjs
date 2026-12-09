// Keep ordinary road camber visible while preventing sharp terrain/deck
// cross-slopes from tipping the rigid car model into an implausible pose.
const MAX_VEHICLE_SURFACE_ROLL = 10 * Math.PI / 180;

/** Fit a vehicle's body plane to the height below its four tire contact points. */
export function sampleVehicleSurfacePose({
  x,
  z,
  yaw,
  sampleHeight,
  wheelbase = 2.6,
  track = 1.6,
} = {}) {
  if (![x, z, yaw, wheelbase, track].every(Number.isFinite)
      || wheelbase <= 0 || track <= 0 || typeof sampleHeight !== 'function') {
    throw new RangeError('Vehicle surface pose needs finite dimensions, position, yaw and a height sampler');
  }

  // The car model faces local -Z. Convert its front and right axes into the
  // legacy X/Z ground plane, then sample at each wheel instead of its center.
  const forwardX = -Math.sin(yaw), forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
  const halfWheelbase = wheelbase / 2, halfTrack = track / 2;
  const sample = (forward, side) => sampleHeight(
    x + forwardX * forward + rightX * side,
    z + forwardZ * forward + rightZ * side,
  );
  const frontLeft = sample(halfWheelbase, -halfTrack);
  const frontRight = sample(halfWheelbase, halfTrack);
  const rearLeft = sample(-halfWheelbase, -halfTrack);
  const rearRight = sample(-halfWheelbase, halfTrack);
  const heights = [frontLeft, frontRight, rearLeft, rearRight];
  if (!heights.every(Number.isFinite)) return null;

  const front = (frontLeft + frontRight) / 2;
  const rear = (rearLeft + rearRight) / 2;
  const left = (frontLeft + rearLeft) / 2;
  const right = (frontRight + rearRight) / 2;
  const crossSlope = (right - left) / track;
  return Object.freeze({
    y: heights.reduce((sum, height) => sum + height, 0) / heights.length,
    pitch: Math.atan2(front - rear, wheelbase),
    // Clamp slope rather than angle so the limit has a direct, symmetric
    // interpretation in the sampled tire plane. Pitch remains fully sampled.
    roll: Math.atan(Math.max(-Math.tan(MAX_VEHICLE_SURFACE_ROLL),
      Math.min(Math.tan(MAX_VEHICLE_SURFACE_ROLL), crossSlope))),
    contacts: Object.freeze({ frontLeft, frontRight, rearLeft, rearRight }),
  });
}

/** A road vehicle can use terrain or a sampled elevated deck as its support surface. */
export function vehicleHasSupportSurface({ walkableLand = false, bridgeDeck = null } = {}) {
  return Boolean(walkableLand || (bridgeDeck && Number.isFinite(bridgeDeck.y)));
}

/** Ackermann front-wheel angles for a normalized left/right steering input. */
export function ackermannSteeringAngles(steer, wheelbase = 2.6, track = 1.6, maxAngle = 0.42) {
  if (![steer, wheelbase, track, maxAngle].every(Number.isFinite)
      || wheelbase <= 0 || track <= 0 || maxAngle <= 0) {
    throw new RangeError('Ackermann steering needs finite input and positive vehicle dimensions');
  }
  const center = Math.max(-1, Math.min(1, steer)) * maxAngle;
  if (Math.abs(center) < 1e-8) return Object.freeze({ left: 0, right: 0 });
  const turnRadius = wheelbase / Math.tan(Math.abs(center));
  const inner = Math.atan(wheelbase / Math.max(.1, turnRadius - track / 2));
  const outer = Math.atan(wheelbase / (turnRadius + track / 2));
  // Positive steering turns left; in the car's local frame, negative X is left.
  return center > 0
    ? Object.freeze({ left: inner, right: outer })
    : Object.freeze({ left: -outer, right: -inner });
}
