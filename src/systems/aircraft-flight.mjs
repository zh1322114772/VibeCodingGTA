/** Flight envelope sized to clear the sampled regional terrain with a safety margin. */
export const AIRCRAFT_FLIGHT = Object.freeze({
  maximumAltitudeMeters: 1100,
  climbRateMetersPerSecond: 22,
});

export function stepAircraftAltitude(altitude, dt, { lifting, descending, throttle, braking, speed }) {
  if (!Number.isFinite(altitude) || !Number.isFinite(dt) || dt < 0 || !Number.isFinite(speed)) return altitude;
  if (speed > 18 && lifting) return Math.min(AIRCRAFT_FLIGHT.maximumAltitudeMeters, altitude + AIRCRAFT_FLIGHT.climbRateMetersPerSecond * dt);
  if (descending) return Math.max(0, altitude - 9 * dt);
  if (!throttle && !braking && speed > 10) return Math.max(0, altitude - speed * 0.08 * dt);
  if (speed < 10) return Math.max(0, altitude - 7 * dt);
  return altitude;
}
