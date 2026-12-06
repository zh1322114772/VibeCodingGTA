const DEFAULT_DEPTH_OFFSET = 0.007;
const DEFAULT_WIDTH_SCALE = 0.76;
const DEFAULT_HEIGHT_SCALE = 0.76;
const DEFAULT_MAX_EMISSIVE_INTENSITY = 0.82;

/** Position a thin glass pane over the existing framed facade window. */
export function facadeWindowGlazingPose(window, {
  depthOffset = DEFAULT_DEPTH_OFFSET,
  widthScale = DEFAULT_WIDTH_SCALE,
  heightScale = DEFAULT_HEIGHT_SCALE,
} = {}) {
  if (!window || ![window.x, window.y, window.z, window.yaw, window.sx, window.sy].every(Number.isFinite)
      || window.sx <= 0 || window.sy <= 0
      || !Number.isFinite(depthOffset) || depthOffset < 0
      || !Number.isFinite(widthScale) || widthScale <= 0 || widthScale > 1
      || !Number.isFinite(heightScale) || heightScale <= 0 || heightScale > 1) {
    throw new RangeError('Facade glazing needs a valid window pose and scale');
  }

  return Object.freeze({
    position: Object.freeze([
      window.x + Math.sin(window.yaw) * depthOffset,
      window.y,
      window.z + Math.cos(window.yaw) * depthOffset,
    ]),
    yaw: window.yaw,
    scale: Object.freeze([window.sx * widthScale, window.sy * heightScale, 1]),
  });
}

/** Keep window emission off by day and ease it up with the night blend. */
export function windowEmissiveIntensity(night, maxIntensity = DEFAULT_MAX_EMISSIVE_INTENSITY) {
  if (!Number.isFinite(night) || !Number.isFinite(maxIntensity) || maxIntensity < 0) {
    throw new RangeError('Window lighting needs finite night and intensity values');
  }
  return Math.max(0, Math.min(1, night)) * maxIntensity;
}
