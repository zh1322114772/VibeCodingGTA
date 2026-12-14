import { WORLD_GRID } from './grid.mjs';

const MAX_CAMERA_FAR = 6000;
const MAX_GROUND_CAMERA_FAR = 3000;
const MAX_FLIGHT_CAMERA_FAR = 5500;
const LOW_SPEED_GROUND_FOG_FAR = 320;
const LOW_SPEED_GROUND_CAMERA_FAR = LOW_SPEED_GROUND_FOG_FAR + 20;
const INVALID_FALLBACK = 0;
const DEFAULT_CHUNK_SIZE_METRES = WORLD_GRID.chunkSize;
const DEFAULT_CONTENT_PADDING_METRES = 30;
const VISIBILITY_GUARD = 20;

const finiteNonNegative = value => Number.isFinite(value) ? Math.max(0, value) : INVALID_FALLBACK;
const clamp01 = value => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

function chunkContentEdge(activeRadius, chunkSize, contentPadding) {
  const size = finiteNonNegative(chunkSize);
  const padding = finiteNonNegative(contentPadding);
  // Chunks are square. The farthest content point from a chunk center is its
  // half-diagonal; adding the existing content overhang covers facade detail.
  return activeRadius + Math.SQRT2 * size * 0.5 + padding;
}

/**
 * Fade distant scenery before the active chunk edge so streaming boundaries
 * disappear into atmosphere. Flight keeps a longer, altitude-aware horizon.
 */
export function chooseFogDistances({
  mode = 'ground',
  daylight = 1,
  activeRadius = 1000,
  altitude = 0,
  chunkSize = DEFAULT_CHUNK_SIZE_METRES,
  contentPadding = DEFAULT_CONTENT_PADDING_METRES,
} = {}) {
  const normalizedMode = String(mode).toLowerCase();
  const daylightAmount = clamp01(daylight);
  const chunkDistance = finiteNonNegative(activeRadius);
  const altitudeDistance = finiteNonNegative(altitude);
  const contentEdge = chunkContentEdge(chunkDistance, chunkSize, contentPadding);

  // Low-speed ground view does not need the full 250 m streaming ring plus
  // square-chunk corners in the render frustum. Fade its edge into atmosphere
  // while keeping nearby geometry at its existing quality. Faster travel grows
  // the streaming ring and uses the regular speed-scaled horizon below.
  if (normalizedMode === 'ground' && chunkSize === DEFAULT_CHUNK_SIZE_METRES
      && chunkDistance <= DEFAULT_CHUNK_SIZE_METRES) {
    const far = Math.min(contentEdge + VISIBILITY_GUARD, LOW_SPEED_GROUND_FOG_FAR);
    return { near: far * 0.68, far };
  }

  if (normalizedMode === 'flight') {
    const requestedHorizon = 2000 + daylightAmount * 150 + Math.min(altitudeDistance, 7000) * 0.2;
    const far = Math.max(contentEdge, Math.min(contentEdge + 500, requestedHorizon));
    return { near: Math.max(1100, far * 0.56), far };
  }

  // Ground view only needs enough reach to fully fade active content, plus a
  // small guard. A fixed distant horizon would keep submitting hidden scenery
  // after a tighter streaming tier had already reduced active coverage.
  const far = contentEdge + VISIBILITY_GUARD;
  const near = Math.min(Math.max(500, far * 0.48), far * 0.8);
  return { near, far };
}

/**
 * The chase camera follows 21 m behind the plane. Increasing its near clip
 * in flight gives the depth buffer enough precision to separate beach and
 * water layers hundreds of metres away. Keep the ground camera unchanged.
 */
export function chooseRenderCameraNear({ mode = 'ground', altitude = 0 } = {}) {
  if (mode !== 'flight') return .1;
  const blend = clamp01((finiteNonNegative(altitude) - 20) / 230);
  return .1 + 4.9 * blend;
}

/**
 * Keep the camera frustum just beyond opaque fog and active content. At
 * altitude, retain an extended but bounded horizon.
 */
export function chooseRenderCameraFar({
  mode = 'ground',
  fogFar = 1280,
  activeRadius = 1000,
  chunkSize = DEFAULT_CHUNK_SIZE_METRES,
  contentPadding = DEFAULT_CONTENT_PADDING_METRES,
} = {}) {
  const normalizedMode = String(mode).toLowerCase();
  const fogDistance = finiteNonNegative(fogFar);
  const chunkDistance = finiteNonNegative(activeRadius);
  // Keep a small safety margin past opaque fog, instead of submitting an
  // additional 160 m of geometry that is already fully hidden.
  const fogHorizon = fogDistance + VISIBILITY_GUARD;
  const chunkHorizon = chunkContentEdge(chunkDistance, chunkSize, contentPadding) + VISIBILITY_GUARD * 2;

  if (normalizedMode === 'ground' && chunkSize === DEFAULT_CHUNK_SIZE_METRES
      && chunkDistance <= DEFAULT_CHUNK_SIZE_METRES) {
    return Math.min(LOW_SPEED_GROUND_CAMERA_FAR, Math.max(fogHorizon,
      Math.min(chunkHorizon, LOW_SPEED_GROUND_CAMERA_FAR)));
  }

  if (normalizedMode === 'flight') {
    return Math.min(MAX_CAMERA_FAR, MAX_FLIGHT_CAMERA_FAR, Math.max(1000, fogHorizon, chunkHorizon));
  }

  return Math.min(MAX_GROUND_CAMERA_FAR, Math.max(fogHorizon, chunkHorizon));
}
