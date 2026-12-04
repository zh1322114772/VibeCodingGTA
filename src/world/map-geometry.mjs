export function rotatedFootprintCorners(x, z, width, depth, rotation = 0) {
  if (![x, z, width, depth, rotation].every(Number.isFinite) || width <= 0 || depth <= 0) {
    throw new RangeError('Map footprints need finite centers, dimensions, and rotation');
  }

  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  return [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [width / 2, depth / 2],
    [-width / 2, depth / 2],
  ].map(([localX, localZ]) => ({
    x: x + cos * localX + sin * localZ,
    z: z - sin * localX + cos * localZ,
  }));
}

export function headingToMapRotation(yaw, forwardAxis = '+z', { reverse = false } = {}) {
  if (!Number.isFinite(yaw)) throw new RangeError('Map heading needs a finite yaw');
  const effectiveYaw = yaw + (reverse ? Math.PI : 0);
  if (forwardAxis === '-z') return -effectiveYaw;
  if (forwardAxis !== '+z') throw new RangeError('Map heading forward axis must be +z or -z');
  return Math.PI - effectiveYaw;
}

/** Resolve the runtime player-marker rotation from each mode's forward axis. */
export function playerMarkerMapRotation({ mode, yaw, speed }) {
  if (!['onFoot', 'car', 'plane', 'boat'].includes(mode)) {
    throw new RangeError('Player marker mode must be onFoot, car, plane, or boat');
  }
  if (!Number.isFinite(yaw) || !Number.isFinite(speed)) {
    throw new RangeError('Player marker yaw and speed must be finite');
  }

  const vehicle = mode !== 'onFoot';
  const reverse = (mode === 'car' || mode === 'boat') && speed < -0.05;
  return headingToMapRotation(yaw, vehicle ? '-z' : '+z', { reverse });
}

/** Resolve a scene-local player's heading after the legacy Z reflection. */
export function playerWorldMarkerMapRotation({ mode, yaw, speed }) {
  if (!['onFoot', 'car', 'plane', 'boat'].includes(mode)) {
    throw new RangeError('Player marker mode must be onFoot, car, plane, or boat');
  }
  if (!Number.isFinite(yaw) || !Number.isFinite(speed)) {
    throw new RangeError('Player marker yaw and speed must be finite');
  }

  const vehicle = mode !== 'onFoot';
  const reverse = (mode === 'car' || mode === 'boat') && speed < -0.05;
  const direction = reverse ? -1 : 1;
  const localForward = vehicle ? -1 : 1;
  const worldX = localForward * direction * Math.sin(yaw);
  const worldZ = -localForward * direction * Math.cos(yaw);
  return Math.atan2(worldX, -worldZ);
}

/** Convert a yaw authored in world X/Z coordinates to the reflected legacy scene. */
export function worldYawToLegacy(yaw, { reflectZ = true } = {}) {
  if (!Number.isFinite(yaw)) throw new RangeError('World yaw needs a finite angle');
  if (typeof reflectZ !== 'boolean') throw new TypeError('World yaw reflection flag must be boolean');
  return reflectZ ? -yaw : yaw;
}

/**
 * Convert a building-local offset to source-world coordinates using the
 * reflected yaw applied by the legacy scene renderer. This matters for
 * asymmetric parts: reflecting only the yaw preserves a box's outline, but
 * its local +Z/front offset must also be reflected when checking roads.
 */
export function renderedLocalOffsetToWorld(worldYaw, localX, localZ) {
  if (![worldYaw, localX, localZ].every(Number.isFinite)) {
    throw new RangeError('Rendered local offsets need finite yaw and coordinates');
  }
  const sceneYaw = worldYawToLegacy(worldYaw);
  const cosine = Math.cos(sceneYaw), sine = Math.sin(sceneYaw);
  return {
    x: cosine * localX + sine * localZ,
    z: sine * localX - cosine * localZ,
  };
}
