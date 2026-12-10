/** First-run positions on a developed Neon Mile frontage. */
export const DEFAULT_NEW_GAME_START = Object.freeze({
  hub: 'neon-mile',
  // Face down Lantern Row toward the nearby Art Deco and apartment frontage.
  cameraYaw: -3.069,
  player: Object.freeze({ x: 863.6, z: -721.8 }),
  vehicle: Object.freeze({ x: 859.85, z: -723.17, yaw: -0.3554166 }),
});

/** Keep a restored player away from nearby world collision bounds. */
export function findSafeNewGameSpawn(origin, isSafe, {
  maxRadius = 40,
  radiusStep = 2,
  angleCount = 16,
} = {}) {
  if (!origin || ![origin.x, origin.z, maxRadius, radiusStep, angleCount].every(Number.isFinite)
      || typeof isSafe !== 'function' || maxRadius < 0 || radiusStep <= 0
      || !Number.isInteger(angleCount) || angleCount <= 0) {
    throw new TypeError('Safe spawn selection needs a finite origin, predicate and search dimensions');
  }
  if (isSafe(origin.x, origin.z)) return origin;
  for (let radius = radiusStep; radius <= maxRadius; radius += radiusStep) {
    for (let angle = 0; angle < angleCount; angle += 1) {
      const x = origin.x + Math.cos(angle * Math.PI * 2 / angleCount) * radius;
      const z = origin.z + Math.sin(angle * Math.PI * 2 / angleCount) * radius;
      if (isSafe(x, z)) return { x, z };
    }
  }
  return null;
}
