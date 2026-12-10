import { buildingCollisionVolumes } from '../world/building-collision.mjs';

const CAMERA_ORBIT_OFFSETS_DEGREES = Object.freeze([10, -10, 20, -20, 30, -30, 40, -40, 45, -45]);

function segmentBoxEntry(start, end, minX, minY, minZ, maxX, maxY, maxZ) {
  const originX = start.x;
  const originY = start.y;
  const originZ = start.z;
  const directionX = end.x - start.x;
  const directionY = end.y - start.y;
  const directionZ = end.z - start.z;
  let entry = 0;
  let exit = 1;

  for (let axis = 0; axis < 3; axis += 1) {
    const origin = axis === 0 ? originX : axis === 1 ? originY : originZ;
    const direction = axis === 0 ? directionX : axis === 1 ? directionY : directionZ;
    const minimum = axis === 0 ? minX : axis === 1 ? minY : minZ;
    const maximum = axis === 0 ? maxX : axis === 1 ? maxY : maxZ;
    if (Math.abs(direction) < 1e-8) {
      if (origin < minimum || origin > maximum) return null;
      continue;
    }
    const first = (minimum - origin) / direction;
    const second = (maximum - origin) / direction;
    entry = Math.max(entry, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
    if (entry > exit) return null;
  }

  return exit < 0 || entry > 1 ? null : Math.max(0, entry);
}

export function resolveCameraObstruction(anchor, desired, terrainHeight, obstacles = [], options = {}) {
  if (typeof terrainHeight !== 'function') throw new TypeError('terrainHeight must be a function');
  const { clearance = 0.42, radius = 0.28, maxStep = 1.25, maxSamples = 32 } = options;
  const dx = desired.x - anchor.x;
  const dy = desired.y - anchor.y;
  const dz = desired.z - anchor.z;
  const distance = Math.hypot(dx, dy, dz);
  const samples = Math.max(8, Math.min(maxSamples, Math.ceil(distance / maxStep)));
  let safeFraction = 1;
  let hit = null;

  for (let index = 1; index <= samples; index += 1) {
    const fraction = index / samples;
    const x = anchor.x + dx * fraction;
    const y = anchor.y + dy * fraction;
    const z = anchor.z + dz * fraction;
    if (y >= terrainHeight(x, z) + clearance) continue;

    let low = (index - 1) / samples;
    let high = fraction;
    for (let iteration = 0; iteration < 5; iteration += 1) {
      const middle = (low + high) / 2;
      if (anchor.y + dy * middle < terrainHeight(anchor.x + dx * middle, anchor.z + dz * middle) + clearance) high = middle;
      else low = middle;
    }
    safeFraction = Math.max(0, low - 0.01);
    hit = 'terrain';
    break;
  }

  for (const obstacle of obstacles.flatMap(buildingCollisionVolumes)) {
    if (!(obstacle.w > 0 && obstacle.d > 0 && obstacle.h > 0)) continue;
    const bottom = Number.isFinite(obstacle.y) ? obstacle.y : terrainHeight(obstacle.x, obstacle.z);
    const cos = Math.cos(obstacle.rotation), sin = Math.sin(obstacle.rotation);
    const localPoint = point => ({ x: cos * (point.x - obstacle.x) - sin * (point.z - obstacle.z),
      y: point.y, z: sin * (point.x - obstacle.x) + cos * (point.z - obstacle.z) });
    const entry = segmentBoxEntry(localPoint(anchor), localPoint(desired),
      -obstacle.w / 2 - radius,
      bottom - radius,
      -obstacle.d / 2 - radius,
      obstacle.w / 2 + radius,
      bottom + obstacle.h + radius,
      obstacle.d / 2 + radius,
    );
    if (entry === null) continue;
    const buildingSafeFraction = Math.max(0, entry - (radius + 0.04) / (distance || 1));
    if (buildingSafeFraction < safeFraction) {
      safeFraction = buildingSafeFraction;
      hit = 'building';
    }
  }

  return {
    x: anchor.x + dx * safeFraction,
    y: anchor.y + dy * safeFraction,
    z: anchor.z + dz * safeFraction,
    fraction: safeFraction,
    hit,
  };
}

/**
 * Try a deterministic, bounded fan around the preferred rear-camera ray.
 * The first fully clear bearing wins, so the camera changes yaw by the least
 * amount needed. If no alternate ray is clear, retain the original clipped
 * result exactly.
 */
export function resolveCameraObstructionWithOrbit(anchor, desired, terrainHeight, obstacles = [], options = {}) {
  const preferred = resolveCameraObstruction(anchor, desired, terrainHeight, obstacles, options);
  // Keep the preferred framing when it is already reasonably clear; reserve
  // the extra bounded casts for cases where the rear ray would force a close zoom.
  if (preferred.hit === null || preferred.fraction >= .82)
    return { ...preferred, orbitOffsetDegrees: 0 };

  const offsetX = desired.x - anchor.x;
  const offsetZ = desired.z - anchor.z;
  for (const degrees of CAMERA_ORBIT_OFFSETS_DEGREES) {
    const radians = degrees * Math.PI / 180;
    const cosine = Math.cos(radians), sine = Math.sin(radians);
    const candidate = {
      ...desired,
      x: anchor.x + offsetX * cosine - offsetZ * sine,
      z: anchor.z + offsetX * sine + offsetZ * cosine,
    };
    const resolved = resolveCameraObstruction(anchor, candidate, terrainHeight, obstacles, options);
    if (resolved.hit === null && resolved.fraction === 1)
      return { ...resolved, orbitOffsetDegrees: degrees };
  }

  return { ...preferred, orbitOffsetDegrees: 0 };
}
