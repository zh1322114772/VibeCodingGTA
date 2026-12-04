/** Half-width of the visible paved ribbon, in world metres. */
export const ROAD_SURFACE_LIFT = 0.035;
export const ROAD_MARKING_LIFT = 0.055;
export const BRIDGE_DECK_OFFSET = 4.2;
export const BRIDGE_MARKING_LIFT = 0.02;
export const BRIDGE_RAMP_LENGTH = 120;

/** Match the game's vehicle forward vector used by movement and the debug probe. */
export function carTravelDirectionFromYaw(yaw) {
  if (!Number.isFinite(yaw)) throw new RangeError('Vehicle yaw must be finite');
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** Keep a follow camera below an overhead deck when its anchor is under the bridge. */
export function resolveCameraBelowBridgeDecks(anchor, desired, bridges, toWorld, groundHeight, clearance = 0.45) {
  if (![anchor?.x, anchor?.y, anchor?.z, desired?.x, desired?.y, desired?.z, clearance].every(Number.isFinite)
      || clearance < 0 || !Array.isArray(bridges) || typeof toWorld !== 'function' || typeof groundHeight !== 'function') {
    throw new RangeError('Bridge camera clearance needs finite positions and valid world samplers');
  }
  if (!bridges.length) return desired;

  const span = Math.hypot(desired.x - anchor.x, desired.z - anchor.z);
  const steps = Math.max(1, Math.ceil(span / 2));
  for (const bridge of bridges) {
    let startDeckY = null, lowestDeckY = Infinity;
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      const x = anchor.x + (desired.x - anchor.x) * t;
      const z = anchor.z + (desired.z - anchor.z) * t;
      const world = toWorld(x, z);
      const lift = bridgeDeckOffsetAtPoint(bridge, world.x, world.z, 0.1);
      if (lift === null) continue;
      const deckY = groundHeight(x, z) + lift;
      if (index === 0) startDeckY = deckY;
      lowestDeckY = Math.min(lowestDeckY, deckY);
    }
    if (startDeckY !== null && anchor.y < startDeckY - clearance
        && lowestDeckY > anchor.y + clearance) {
      desired.y = Math.min(desired.y, lowestDeckY - clearance);
    }
  }
  return desired;
}

/** Taper an elevated road deck from terrain at each endpoint to its full height. */
export function bridgeDeckOffsetAtStation(station, totalLength, deckOffset = BRIDGE_DECK_OFFSET, rampLength = BRIDGE_RAMP_LENGTH) {
  if (![station, totalLength, deckOffset, rampLength].every(Number.isFinite)
      || totalLength <= 0 || deckOffset < 0 || rampLength <= 0) {
    throw new RangeError('Bridge deck profile needs finite station, length, height and ramp dimensions');
  }
  const clampedStation = Math.max(0, Math.min(totalLength, station));
  const distanceFromEnd = Math.min(clampedStation, totalLength - clampedStation);
  const t = Math.max(0, Math.min(1, distanceFromEnd / rampLength));
  return deckOffset * t * t * (3 - 2 * t);
}

/** Return a bridge's deck lift under a world-coordinate point, or null off its carriageway. */
export function bridgeDeckOffsetAtPoint(edge, x, z, tolerance = 1.5, travelDirection = null) {
  if (!edge?.bridge) return null;
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(tolerance) || tolerance < 0
      || !Array.isArray(edge.points) || edge.points.length < 2
      || (travelDirection && (![travelDirection.x, travelDirection.z].every(Number.isFinite)
        || Math.hypot(travelDirection.x, travelDirection.z) < 1e-8))) {
    throw new RangeError('Bridge deck lookup needs a valid road and finite world position');
  }

  const segments = [];
  let totalLength = 0;
  for (let index = 1; index < edge.points.length; index += 1) {
    const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (!length) continue;
    segments.push({ ax, az, dx, dz, length, start: totalLength });
    totalLength += length;
  }
  if (!totalLength) return null;

  let nearestDistance = Infinity;
  let nearestStation = 0;
  let nearestSegment = null;
  for (const segment of segments) {
    const t = Math.max(0, Math.min(1,
      ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / (segment.length * segment.length)));
    const px = segment.ax + segment.dx * t, pz = segment.az + segment.dz * t;
    const distance = Math.hypot(x - px, z - pz);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestStation = segment.start + segment.length * t;
      nearestSegment = segment;
    }
  }

  const carriagewayHalfWidth = roadHalfWidth(edge) + tolerance;
  if (nearestDistance > carriagewayHalfWidth) return null;
  if (travelDirection) {
    if (nearestSegment) {
      const directionLength = Math.hypot(travelDirection.x, travelDirection.z);
      const alignment = Math.abs((nearestSegment.dx * travelDirection.x + nearestSegment.dz * travelDirection.z)
        / (nearestSegment.length * directionLength));
      if (alignment < 0.5) return null;
    }
  }
  return bridgeDeckOffsetAtStation(
    nearestStation,
    totalLength,
    Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM : BRIDGE_DECK_OFFSET,
    Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : BRIDGE_RAMP_LENGTH,
  );
}

export function roadSurfaceOffsets(halfWidth, maxSpacing = 3) {
  if (!Number.isFinite(halfWidth) || halfWidth <= 0 || !Number.isFinite(maxSpacing) || maxSpacing <= 0)
    throw new RangeError('Road surface tessellation needs positive finite dimensions');
  const segments = Math.max(2, Math.ceil(halfWidth * 2 / maxSpacing));
  return Array.from({ length: segments + 1 }, (_, index) => halfWidth * (1 - 2 * index / segments));
}

export function roadHalfWidth(edge) {
  if (Object.hasOwn(edge, 'pavedWidthM')) {
    if (!Number.isFinite(edge.pavedWidthM) || edge.pavedWidthM <= 0)
      throw new RangeError('Road paved width must be positive and finite');
    return edge.pavedWidthM / 2;
  }
  if (edge.bridge) return 4.8;
  if (edge.kind === 'local') return 3.8;
  return 4.2;
}

export function isRoadCorridorClear(roads, x, z, margin = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(margin) || margin < 0)
    throw new RangeError('Road clearance needs finite coordinates and a non-negative margin');
  for (const edge of roads) {
    const halfWidth = roadHalfWidth(edge) + margin;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      const dx = bx - ax, dz = bz - az, lengthSquared = dx * dx + dz * dz;
      if (!lengthSquared || x < Math.min(ax, bx) - halfWidth || x > Math.max(ax, bx) + halfWidth
          || z < Math.min(az, bz) - halfWidth || z > Math.max(az, bz) + halfWidth) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= halfWidth) return false;
    }
  }
  return true;
}
