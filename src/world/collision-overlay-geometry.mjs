const SEGMENTS_PER_BOX = 12;
const DEFAULT_MAX_SEGMENTS = 12_288;

function isValidBound(bound) {
  return Boolean(bound && typeof bound === 'object'
    && [bound.x, bound.z, bound.y, bound.width ?? bound.w, bound.depth ?? bound.d, bound.h, bound.rotation].every(Number.isFinite)
    && (bound.width ?? bound.w) > 0 && (bound.depth ?? bound.d) > 0 && bound.h > 0
    && Number.isFinite(bound.y + bound.h));
}

function boxCorners(bound) {
  const { x, z, y, h, rotation } = bound;
  const width = bound.width ?? bound.w, depth = bound.depth ?? bound.d;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const corners = [];
  for (const height of [y, y + h]) {
    for (const [localX, localZ] of [
      [-width / 2, -depth / 2],
      [width / 2, -depth / 2],
      [width / 2, depth / 2],
      [-width / 2, depth / 2],
    ]) {
      // Match the legacy scene's Y rotation and the map/collision X/Z frame.
      corners.push([x + cosine * localX + sine * localZ, height, z - sine * localX + cosine * localZ]);
    }
  }
  return corners;
}

function identityFor(bound, index) {
  return typeof bound.id === 'string' && bound.id.length > 0 ? bound.id : `collision-${index}`;
}

/**
 * Build bounded line-list vertices for rotated collision-box bounds.
 * Each valid box contributes 12 segments in 3D; `y` is the collision volume's
 * lower face and `y + h` is its upper face, matching runtime narrow-phase data.
 * `colliderIds[i]` identifies the box represented by the next 12 segments.
 */
export function createCollisionOverlayGeometry(bounds, { maxSegments = DEFAULT_MAX_SEGMENTS } = {}) {
  if (!Array.isArray(bounds)) throw new TypeError('Collision overlay geometry needs a bounds array');
  if (!Number.isInteger(maxSegments) || maxSegments < 0) {
    throw new RangeError('Collision overlay segment cap must be a non-negative integer');
  }

  const maxBoxes = Math.floor(maxSegments / SEGMENTS_PER_BOX);
  const vertices = [];
  const colliderIds = [];
  let invalidCount = 0;
  let truncatedCount = 0;

  for (let index = 0; index < bounds.length; index += 1) {
    const bound = bounds[index];
    if (!isValidBound(bound)) {
      invalidCount += 1;
      continue;
    }
    if (colliderIds.length >= maxBoxes) {
      truncatedCount += 1;
      continue;
    }

    const corners = boxCorners(bound);
    if (corners.some(point => point.some(value => !Number.isFinite(Math.fround(value))))) {
      invalidCount += 1;
      continue;
    }

    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [start, end] of edges) vertices.push(...corners[start], ...corners[end]);
    colliderIds.push(identityFor(bound, index));
  }

  return Object.freeze({
    positions: new Float32Array(vertices),
    colliderIds: Object.freeze(colliderIds),
    segmentCount: colliderIds.length * SEGMENTS_PER_BOX,
    invalidCount,
    truncatedCount,
  });
}

export const COLLISION_OVERLAY_MAX_SEGMENTS = DEFAULT_MAX_SEGMENTS;
