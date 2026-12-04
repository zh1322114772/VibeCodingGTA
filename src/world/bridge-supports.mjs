import { bridgeDeckHeightAtStation, isRoadCorridorClear, roadHalfWidth } from './road-surface.mjs';

const PIER_WIDTH_M = 1.4;
const DECK_THICKNESS_M = 0.45;

function measuredLine(points) {
  const segments = [];
  let length = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [ax, az] = points[index - 1], [bx, bz] = points[index];
    const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
    if (segmentLength < 1e-8) continue;
    segments.push({ ax, az, dx, dz, length: segmentLength, start: length });
    length += segmentLength;
  }
  return { segments, length };
}

function pointAtStation(line, station) {
  const segment = line.segments.find(part => station <= part.start + part.length) ?? line.segments.at(-1);
  const t = Math.max(0, Math.min(1, (station - segment.start) / segment.length));
  return {
    x: segment.ax + segment.dx * t,
    z: segment.az + segment.dz * t,
    dx: segment.dx / segment.length,
    dz: segment.dz / segment.length,
  };
}

/** Lay out collision-ready land piers beneath elevated road decks. */
export function layoutBridgeSupports(roads, {
  groundRoads = roads.filter(edge => !edge.bridge),
  isLand,
  groundHeight,
  deckGroundHeight,
  spacingM = 36,
  minHeightM = 2.2,
  pierWidthM = PIER_WIDTH_M,
  deckThicknessM = DECK_THICKNESS_M,
} = {}) {
  if (!Array.isArray(roads) || !Array.isArray(groundRoads) || typeof isLand !== 'function'
      || typeof groundHeight !== 'function'
      || (deckGroundHeight !== undefined && typeof deckGroundHeight !== 'function')
      || ![spacingM, minHeightM, pierWidthM, deckThicknessM].every(Number.isFinite)
      || spacingM <= 0 || minHeightM <= 0 || pierWidthM <= 0 || deckThicknessM < 0) {
    throw new TypeError('Bridge supports need roads, land/elevation samplers, and positive dimensions');
  }

  const supports = [];
  for (const edge of roads) {
    if (!edge.bridge || (edge.roadClass !== 'causeway' && edge.interchangeRole !== 'overpass')) continue;
    const line = measuredLine(edge.points);
    if (line.length <= 0) continue;
    const rampLength = Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : 120;
    const elevationAt = deckGroundHeight ?? groundHeight;
    const startHeight = elevationAt(edge.points[0][0], edge.points[0][1]);
    const endHeight = elevationAt(edge.points.at(-1)[0], edge.points.at(-1)[1]);
    if (!Number.isFinite(startHeight) || !Number.isFinite(endHeight)) continue;
    const start = rampLength + spacingM / 2;
    const end = line.length - rampLength - spacingM / 2;
    if (end <= start) continue;

    for (let station = start; station <= end; station += spacingM) {
      const center = pointAtStation(line, station);
      const deckOffset = Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM
        : edge.roadClass === 'causeway' ? 0 : 4.2;
      const deckY = bridgeDeckHeightAtStation(station, line.length, startHeight, endHeight, deckOffset, rampLength);
      const supportOffsetM = roadHalfWidth(edge) + pierWidthM / 2 + 0.25;
      for (const side of [-1, 1]) {
        const x = center.x - center.dz * supportOffsetM * side;
        const z = center.z + center.dx * supportOffsetM * side;
        const groundY = groundHeight(x, z);
        const height = deckY - deckThicknessM - groundY;
        if (height < minHeightM || (!isLand(x, z) && edge.roadClass !== 'causeway')
            || !isRoadCorridorClear(groundRoads, x, z, pierWidthM / 2 + 0.15)) continue;
        supports.push(Object.freeze({
          roadId: edge.id,
          interchangeId: edge.interchangeId,
          x, z, y: groundY, h: height,
          width: pierWidthM, depth: pierWidthM,
          rotation: Math.atan2(-center.dz, center.dx),
          deckY, deckUndersideY: groundY + height,
          stationM: station, side,
        }));
      }
    }
  }
  return Object.freeze(supports);
}

/** Convert a support to the same local oriented-box shape used by actor collision. */
export function bridgeSupportCollisionBound(support, toLocal) {
  if (!support || typeof toLocal !== 'function') throw new TypeError('Bridge support collision needs a support and coordinate converter');
  const point = toLocal(support.x, support.z);
  if (![point?.x, point?.z, support.y, support.h, support.width, support.depth, support.rotation].every(Number.isFinite)) {
    throw new TypeError('Bridge support collision bounds need finite geometry');
  }
  return Object.freeze({
    x: point.x, z: point.z, y: support.y, h: support.h,
    w: support.width, d: support.depth,
    width: support.width, depth: support.depth, rotation: -support.rotation,
  });
}
