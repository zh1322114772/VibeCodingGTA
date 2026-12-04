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

/** Convert a yaw authored in world X/Z coordinates to the reflected legacy scene. */
export function worldYawToLegacy(yaw, { reflectZ = true } = {}) {
  if (!Number.isFinite(yaw)) throw new RangeError('World yaw needs a finite angle');
  if (typeof reflectZ !== 'boolean') throw new TypeError('World yaw reflection flag must be boolean');
  return reflectZ ? -yaw : yaw;
}
