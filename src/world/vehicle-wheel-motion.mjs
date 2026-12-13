/** Return wheel angular velocity for signed linear speed and actual tire radius.
 * Positive vehicle speed preserves the game's existing negative wheel rotation.
 */
export function vehicleWheelAngularVelocity(linearSpeed, wheelRadius) {
  if (!Number.isFinite(linearSpeed) || !Number.isFinite(wheelRadius) || wheelRadius <= 0) {
    throw new RangeError('Wheel motion needs finite speed and a finite positive radius');
  }
  return -linearSpeed / wheelRadius;
}
