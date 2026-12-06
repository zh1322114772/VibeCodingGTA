import { bridgeDeckHeightAtStation, roadHalfWidth } from './road-surface.mjs';

/** Create visible, collision-ready barrier segments along both bridge edges. */
export function layoutBridgeGuardrails(roads, endpointHeightAt, {
  spacing = 4,
  inset = 0.38,
  width = 0.28,
  height = 1.05,
  overlap = 0.18,
} = {}) {
  if (!Array.isArray(roads) || typeof endpointHeightAt !== 'function'
      || ![spacing, inset, width, height, overlap].every(Number.isFinite)
      || spacing < 2 || inset < width / 2 || width <= 0 || height <= 0 || overlap < 0) {
    throw new RangeError('Bridge guardrails need valid roads, dimensions, and an endpoint elevation sampler');
  }

  const rails = [];
  for (const edge of roads) {
    if (!edge?.bridge || !Array.isArray(edge.points) || edge.points.length < 2) continue;

    const segments = [];
    let totalLength = 0;
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (!length) continue;
      segments.push({ ax, az, dx, dz, length, start: totalLength });
      totalLength += length;
    }
    if (!totalLength) continue;

    const [startX, startZ] = edge.points[0], [endX, endZ] = edge.points.at(-1);
    const startHeight = endpointHeightAt(startX, startZ), endHeight = endpointHeightAt(endX, endZ);
    if (![startHeight, endHeight].every(Number.isFinite)) continue;
    const halfWidth = roadHalfWidth(edge);
    const sideOffset = halfWidth + inset;
    const deckOffset = Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM
      : edge.roadClass === 'causeway' ? 0 : 4.2;
    const rampLength = Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : 120;

    for (const segment of segments) {
      const count = Math.max(1, Math.ceil(segment.length / spacing));
      const tangentX = segment.dx / segment.length, tangentZ = segment.dz / segment.length;
      const normalX = -tangentZ, normalZ = tangentX;
      for (let index = 0; index < count; index += 1) {
        const t0 = index / count, t1 = (index + 1) / count;
        const station0 = segment.start + segment.length * t0;
        const station1 = segment.start + segment.length * t1;
        const station = (station0 + station1) / 2;
        const centerline = {
          x: segment.ax + segment.dx * ((t0 + t1) / 2),
          z: segment.az + segment.dz * ((t0 + t1) / 2),
        };
        const segmentDepth = segment.length / count + overlap;
        const deckHeight = bridgeDeckHeightAtStation(
          station, totalLength, startHeight, endHeight, deckOffset, rampLength,
        );

        for (const side of [-1, 1]) {
          const offsetStart = {
            x: segment.ax + segment.dx * t0 + normalX * sideOffset * side,
            z: segment.az + segment.dz * t0 + normalZ * sideOffset * side,
          };
          const offsetEnd = {
            x: segment.ax + segment.dx * t1 + normalX * sideOffset * side,
            z: segment.az + segment.dz * t1 + normalZ * sideOffset * side,
          };
          const center = {
            x: centerline.x + normalX * sideOffset * side,
            z: centerline.z + normalZ * sideOffset * side,
          };
          rails.push(Object.freeze({
            id: `bridge-guardrail-${edge.id}-${side}-${rails.length}`,
            edgeId: edge.id,
            side,
            center: Object.freeze(center),
            start: Object.freeze(offsetStart),
            end: Object.freeze(offsetEnd),
            deckHeight,
            width,
            height,
            depth: segmentDepth,
            roadHalfWidth: halfWidth,
            sideOffset,
            station,
          }));
        }
      }
    }
  }

  return Object.freeze(rails);
}

/** Match a guardrail's visible box to the vehicle collision coordinate frame. */
export function bridgeGuardrailCollisionBound(rail, toLocal) {
  if (!rail || typeof toLocal !== 'function') {
    throw new TypeError('Bridge guardrail collision needs a rail and coordinate converter');
  }
  const center = toLocal(rail.center.x, rail.center.z);
  const start = toLocal(rail.start.x, rail.start.z);
  const end = toLocal(rail.end.x, rail.end.z);
  if (![center?.x, center?.z, start?.x, start?.z, end?.x, end?.z,
    rail.deckHeight, rail.width, rail.height, rail.depth].every(Number.isFinite)
      || rail.width <= 0 || rail.height <= 0 || rail.depth <= 0) {
    throw new TypeError('Bridge guardrail collision bounds need finite geometry');
  }

  // BoxGeometry's long axis is local Z. Convert the centerline to the game's
  // reflected local frame before deriving the same yaw used by the renderer.
  const rotation = Math.atan2(end.x - start.x, end.z - start.z);
  const cosine = Math.abs(Math.cos(rotation)), sine = Math.abs(Math.sin(rotation));
  return Object.freeze({
    id: rail.id,
    x: center.x,
    z: center.z,
    y: rail.deckHeight - 0.04,
    h: rail.height + 0.04,
    w: rail.width * cosine + rail.depth * sine,
    d: rail.width * sine + rail.depth * cosine,
    width: rail.width,
    depth: rail.depth,
    rotation,
  });
}
