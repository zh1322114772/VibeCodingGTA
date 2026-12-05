const MAX_CAMERA_FAR = 11000;
const MAX_GROUND_CAMERA_FAR = 4000;
const MAX_FLIGHT_CAMERA_FAR = 8500;
const INVALID_FALLBACK = 0;

const finiteNonNegative = value => Number.isFinite(value) ? Math.max(0, value) : INVALID_FALLBACK;

/**
 * Keep the camera frustum just beyond the fogged world and active chunk ring.
 * At altitude, retain a larger horizon while still avoiding the unused 11 km
 * ground-camera frustum. Fog remains responsible for hiding the distance cut.
 */
export function chooseRenderCameraFar({
  mode = 'ground',
  fogFar = 3000,
  activeRadius = 1750,
  altitude = 0,
} = {}) {
  const fogDistance = finiteNonNegative(fogFar);
  const chunkDistance = finiteNonNegative(activeRadius);
  const altitudeDistance = finiteNonNegative(altitude);
  const fogHorizon = fogDistance + 250;
  const chunkHorizon = chunkDistance + 350;

  if (String(mode).toLowerCase() === 'flight') {
    const flightHorizon = Math.min(MAX_FLIGHT_CAMERA_FAR, 4500 + Math.min(altitudeDistance, 8000) * .45);
    return Math.min(MAX_CAMERA_FAR, Math.max(1000, fogHorizon, chunkHorizon, flightHorizon));
  }

  return Math.min(MAX_GROUND_CAMERA_FAR, Math.max(1000, fogHorizon, chunkHorizon));
}
