const MAX_CAMERA_FAR = 6000;
const MAX_GROUND_CAMERA_FAR = 3000;
const MAX_FLIGHT_CAMERA_FAR = 5500;
const INVALID_FALLBACK = 0;

const finiteNonNegative = value => Number.isFinite(value) ? Math.max(0, value) : INVALID_FALLBACK;
const clamp01 = value => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

/**
 * Fade distant scenery before the active chunk edge so streaming boundaries
 * disappear into atmosphere. Flight keeps a longer, altitude-aware horizon.
 */
export function chooseFogDistances({
  mode = 'ground',
  daylight = 1,
  activeRadius = 1000,
  altitude = 0,
} = {}) {
  const normalizedMode = String(mode).toLowerCase();
  const daylightAmount = clamp01(daylight);
  const chunkDistance = finiteNonNegative(activeRadius);
  const altitudeDistance = finiteNonNegative(altitude);
  const contentEdge = chunkDistance + 280;

  if (normalizedMode === 'flight') {
    const requestedHorizon = 2000 + daylightAmount * 150 + Math.min(altitudeDistance, 7000) * 0.2;
    const far = Math.max(contentEdge, Math.min(contentEdge + 500, requestedHorizon));
    return { near: Math.max(1100, far * 0.56), far };
  }

  const groundHorizon = 1050 + daylightAmount * 100;
  const far = Math.max(contentEdge, Math.min(groundHorizon, contentEdge + 250));
  return { near: Math.max(500, far * 0.48), far };
}

/**
 * Keep the camera frustum just beyond opaque fog and active content. At
 * altitude, retain an extended but bounded horizon.
 */
export function chooseRenderCameraFar({
  mode = 'ground',
  fogFar = 1280,
  activeRadius = 1000,
} = {}) {
  const fogDistance = finiteNonNegative(fogFar);
  const chunkDistance = finiteNonNegative(activeRadius);
  // Keep a small safety margin past opaque fog, instead of submitting an
  // additional 160 m of geometry that is already fully hidden.
  const fogHorizon = fogDistance + 20;
  const chunkHorizon = chunkDistance + 350;

  if (String(mode).toLowerCase() === 'flight') {
    return Math.min(MAX_CAMERA_FAR, MAX_FLIGHT_CAMERA_FAR, Math.max(1000, fogHorizon, chunkHorizon));
  }

  return Math.min(MAX_GROUND_CAMERA_FAR, Math.max(1000, fogHorizon, chunkHorizon));
}
