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

export function headingToMapRotation(yaw, forwardAxis = '+z') {
  if (!Number.isFinite(yaw)) throw new RangeError('Map heading needs a finite yaw');
  if (forwardAxis === '-z') return -yaw;
  if (forwardAxis !== '+z') throw new RangeError('Map heading forward axis must be +z or -z');
  return Math.PI - yaw;
}
