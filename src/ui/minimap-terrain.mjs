/** Build a small north-up minimap land mask in the local coordinates used by the player. */
export function sampleMinimapLandMask({
  centerX,
  centerZ,
  size,
  displayWidth,
  pixelsPerMeter,
  localToWorld,
  isLand,
  landColor = [117, 135, 105],
  waterColor = [57, 123, 131],
}) {
  if (![centerX, centerZ, size, displayWidth, pixelsPerMeter].every(Number.isFinite)
      || size < 1 || !Number.isInteger(size) || displayWidth <= 0 || pixelsPerMeter <= 0
      || typeof localToWorld !== 'function' || typeof isLand !== 'function'
      || ![...landColor, ...waterColor].every(Number.isFinite)) {
    throw new TypeError('Minimap terrain needs a center, dimensions, coordinate converter, and land sampler');
  }

  const pixels = new Uint8ClampedArray(size * size * 4);
  const localMetersPerPixel = displayWidth / size / pixelsPerMeter;
  for (let row = 0; row < size; row += 1) {
    const localZ = centerZ + (row + 0.5 - size / 2) * localMetersPerPixel;
    for (let column = 0; column < size; column += 1) {
      const localX = centerX + (column + 0.5 - size / 2) * localMetersPerPixel;
      const world = localToWorld(localX, localZ);
      const color = isLand(world.x, world.z) ? landColor : waterColor;
      const offset = (row * size + column) * 4;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
}
