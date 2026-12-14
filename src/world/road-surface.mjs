/** Half-width of the visible paved ribbon, in world metres. */
export const ROAD_SURFACE_LIFT = 0.035;
export const ROAD_MARKING_LIFT = 0.055;
export const REGIONAL_SIDEWALK_LIFT = 0.11;
export const BRIDGE_DECK_OFFSET = 4.2;
export const BRIDGE_MARKING_LIFT = 0.02;
export const BRIDGE_RAMP_LENGTH = 120;

export const LEGACY_BOARDWALK_SURFACES = Object.freeze([
  Object.freeze({ centerX: 0, centerY: -0.025, centerZ: -145, width: 1080, height: 0.16, depth: 42, top: 0.055 }),
  Object.freeze({ centerX: 0, centerY: 0.015, centerZ: -146, width: 1020, height: 0.12, depth: 9, top: 0.075 }),
]);

const LEGACY_BOARDWALK_PAVEMENT_CLEARANCE = 0.02;
const LEGACY_BOARDWALK_MARKING_CLEARANCE = 0.04;

// A road quad can span an entire raised slab without any corner on it.
// Insert vertices on the exact slab perimeter before sampling road heights.
// Preserve winding and interpolate the original terrain lift at every cut.
export function splitBoardwalkQuad(quad) {
  const [a,b,c,d] = quad;
  const minZ = Math.min(a[2],b[2],c[2],d[2]), maxZ = Math.max(a[2],b[2],c[2],d[2]);
  const outer = LEGACY_BOARDWALK_SURFACES[0];
  if (minZ >= outer.centerZ + outer.depth/2 || maxZ <= outer.centerZ - outer.depth/2) return null;
  const minX = Math.min(a[0],b[0],c[0],d[0]), maxX = Math.max(a[0],b[0],c[0],d[0]);
  let pieces = null;
  for (const {centerX,centerZ,width,depth} of LEGACY_BOARDWALK_SURFACES) {
    const left=centerX-width/2, right=centerX+width/2, back=centerZ-depth/2, front=centerZ+depth/2;
    if (minX>=right || maxX<=left || minZ>=front || maxZ<=back) continue;
    for (const [axis,edge] of [[0,left],[0,right],[2,back],[2,front]]) {
      if (!quad.some(p=>p[axis]<edge) || !quad.some(p=>p[axis]>edge)) continue;
      const next = [];
      for (const poly of pieces ?? [quad]) {
        const low=[], high=[];
        for (let i=0;i<poly.length;i++) {
          const p=poly[i], q=poly[(i+1)%poly.length];
          const u=p[axis]-edge, v=q[axis]-edge;
          if (u<=0) low.push(p);
          if (u>=0) high.push(p);
          if (u*v<0) {
            const cut=p.map((value,j)=>j===axis ? edge : value+(q[j]-value)*u/(u-v));
            low.push(cut);
            high.push(cut);
          }
        }
        if (low.length>=3) next.push(low);
        if (high.length>=3) next.push(high);
      }
      pieces=next;
    }
  }
  return pieces;
}

/** Return the highest legacy boardwalk slab under a local XZ point, if any. */
function legacyBoardwalkTopAt(localX, localZ) {
  let top = -Infinity;
  for (const surface of LEGACY_BOARDWALK_SURFACES) {
    if (Math.abs(localX - surface.centerX) <= surface.width / 2
        && Math.abs(localZ - surface.centerZ) <= surface.depth / 2) {
      top = Math.max(top, surface.top);
    }
  }
  return top;
}

/** Return the walkable top of the legacy boardwalk, or terrain height elsewhere. */
export function legacyBoardwalkSurfaceHeight(localX, localZ, terrainY) {
  if (![localX, localZ, terrainY].every(Number.isFinite))
    throw new RangeError('Boardwalk surface height needs finite local coordinates and terrain height');
  return Math.max(terrainY, legacyBoardwalkTopAt(localX, localZ));
}

/** Return whether a local XZ point lies inside or on a generated sidewalk quad. */
export function pointInRoadSurfaceQuad(localX, localZ, quad) {
  if (![localX, localZ].every(Number.isFinite) || !Array.isArray(quad) || quad.length !== 4
      || quad.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) {
    throw new RangeError('Road surface quad checks need a finite point and four finite XZ corners');
  }
  let winding = 0, twiceArea = 0;
  for (let index = 0; index < quad.length; index += 1) {
    const [ax, az] = quad[index], [bx, bz] = quad[(index + 1) % quad.length];
    twiceArea += ax * bz - bx * az;
    const cross = (bx - ax) * (localZ - az) - (bz - az) * (localX - ax);
    if (Math.abs(cross) <= 1e-9) continue;
    const nextWinding = Math.sign(cross);
    if (winding && winding !== nextWinding) return false;
    winding = nextWinding;
  }
  return Math.abs(twiceArea) > 1e-9 && Boolean(winding);
}

/** Resolve grounded foot support from terrain, road, sidewalk, and boardwalk tops. */
export function regionalWalkableSurfaceHeight(localX, localZ, terrainY, { onRoad = false, onSidewalk = false } = {}) {
  if (![localX, localZ, terrainY].every(Number.isFinite) || typeof onRoad !== 'boolean'
      || typeof onSidewalk !== 'boolean') {
    throw new RangeError('Walkable road surface height needs finite coordinates, terrain height, and surface flags');
  }
  return Math.max(
    legacyBoardwalkSurfaceHeight(localX, localZ, terrainY),
    onRoad ? regionalRoadSurfaceHeight(localX, localZ, terrainY) : -Infinity,
    onSidewalk ? terrainY + REGIONAL_SIDEWALK_LIFT : -Infinity,
  );
}

/** Keep regional asphalt above the legacy boardwalk slabs at this local point. */
export function regionalRoadSurfaceHeight(localX, localZ, terrainY) {
  if (![localX, localZ, terrainY].every(Number.isFinite))
    throw new RangeError('Regional road height needs finite local coordinates and terrain height');
  return Math.max(terrainY + ROAD_SURFACE_LIFT,
    legacyBoardwalkTopAt(localX, localZ) + LEGACY_BOARDWALK_PAVEMENT_CLEARANCE);
}

/** Keep lane markings above both the regional road and legacy boardwalk slabs. */
export function regionalRoadMarkingHeight(localX, localZ, terrainY) {
  if (![localX, localZ, terrainY].every(Number.isFinite))
    throw new RangeError('Regional road marking height needs finite local coordinates and terrain height');
  return Math.max(terrainY + ROAD_MARKING_LIFT,
    legacyBoardwalkTopAt(localX, localZ) + LEGACY_BOARDWALK_MARKING_CLEARANCE);
}

/** Match the game's vehicle forward vector used by movement and the debug probe. */
export function carTravelDirectionFromYaw(yaw) {
  if (!Number.isFinite(yaw)) throw new RangeError('Vehicle yaw must be finite');
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** Convert the legacy scene's forward vector to world coordinates (world Z is reflected). */
export function carTravelDirectionInWorldFromYaw(yaw) {
  const local = carTravelDirectionFromYaw(yaw);
  return { x: local.x, z: -local.z };
}

/** Keep a follow camera below an overhead deck when its anchor is under the bridge. */
export function resolveCameraBelowBridgeDecks(anchor, desired, bridges, toWorld, groundHeight, clearance = 0.45, deckHeightAtWorld = null) {
  if (![anchor?.x, anchor?.y, anchor?.z, desired?.x, desired?.y, desired?.z, clearance].every(Number.isFinite)
      || clearance < 0 || !Array.isArray(bridges) || typeof toWorld !== 'function' || typeof groundHeight !== 'function'
      || (deckHeightAtWorld !== null && typeof deckHeightAtWorld !== 'function')) {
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
      const deckY = deckHeightAtWorld
        ? deckHeightAtWorld(bridge, world.x, world.z)
        : groundHeight(x, z) + lift;
      if (!Number.isFinite(deckY)) continue;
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

/** Absolute bridge deck height interpolated from the elevations at both ends. */
export function bridgeDeckHeightAtStation(station, totalLength, startHeight, endHeight, deckOffset = BRIDGE_DECK_OFFSET, rampLength = BRIDGE_RAMP_LENGTH) {
  if (![station, totalLength, startHeight, endHeight, deckOffset, rampLength].every(Number.isFinite)
      || totalLength <= 0 || deckOffset < 0 || rampLength <= 0) {
    throw new RangeError('Bridge deck height needs finite station, length, elevations and profile dimensions');
  }
  const clampedStation = Math.max(0, Math.min(totalLength, station));
  const baseline = startHeight + (endHeight - startHeight) * (clampedStation / totalLength);
  return baseline + bridgeDeckOffsetAtStation(clampedStation, totalLength, deckOffset, rampLength);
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
    Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM : edge.roadClass === 'causeway' ? 0 : BRIDGE_DECK_OFFSET,
    Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : BRIDGE_RAMP_LENGTH,
  );
}

/** Return the rendered bridge deck height without following terrain under the span. */
export function bridgeDeckHeightAtPoint(edge, x, z, endpointHeightAt, tolerance = 1.5, travelDirection = null) {
  if (typeof endpointHeightAt !== 'function') throw new TypeError('Bridge deck height needs an endpoint elevation sampler');
  const offset = bridgeDeckOffsetAtPoint(edge, x, z, tolerance, travelDirection);
  if (offset === null) return null;

  let totalLength = 0, station = 0, nearestDistance = Infinity;
  for (let index = 1; index < edge.points.length; index += 1) {
    const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (!length) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (length * length)));
    const distance = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      station = totalLength + length * t;
    }
    totalLength += length;
  }

  const [startX, startZ] = edge.points[0], [endX, endZ] = edge.points.at(-1);
  const startHeight = endpointHeightAt(startX, startZ), endHeight = endpointHeightAt(endX, endZ);
  if (!Number.isFinite(startHeight) || !Number.isFinite(endHeight)) return null;
  const deckOffset = Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM
    : edge.roadClass === 'causeway' ? 0 : BRIDGE_DECK_OFFSET;
  return bridgeDeckHeightAtStation(station, totalLength, startHeight, endHeight, deckOffset,
    Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : BRIDGE_RAMP_LENGTH);
}

function sampleBridgePathHeight(path, x, z) {
  let nearestDistance = Infinity, nearestStation = 0;
  for (const segment of path.segments) {
    const t = Math.max(0, Math.min(1,
      ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / (segment.length * segment.length)));
    const px = segment.ax + segment.dx * t, pz = segment.az + segment.dz * t;
    const distance = Math.hypot(x - px, z - pz);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestStation = segment.start + segment.length * t;
    }
  }
  const { edge, totalLength, startHeight, endHeight } = path;
  const deckOffset = Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM
    : edge.roadClass === 'causeway' ? 0 : BRIDGE_DECK_OFFSET;
  return {
    y: bridgeDeckHeightAtStation(nearestStation, totalLength, startHeight, endHeight,
      deckOffset, Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : BRIDGE_RAMP_LENGTH),
    edgeId: edge.id,
    distance: nearestDistance,
  };
}

/** Precompute bridge station data for fast, allocation-light vehicle height sampling. */
export function createBridgeDeckSurfaceSampler(bridges, endpointHeightAt, {
  directionAlignment = 0.5,
  groundRoads = [],
} = {}) {
  if (!Array.isArray(bridges) || typeof endpointHeightAt !== 'function') {
    throw new TypeError('Bridge surface sampler needs roads and an endpoint elevation sampler');
  }
  if (!Number.isFinite(directionAlignment) || directionAlignment < 0 || directionAlignment > 1
      || !Array.isArray(groundRoads)) {
    throw new RangeError('Bridge direction alignment must be between zero and one');
  }
  const paths = [];
  for (const edge of bridges) {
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
    const [startX, startZ] = edge.points[0], [endX, endZ] = edge.points.at(-1);
    const startHeight = endpointHeightAt(startX, startZ), endHeight = endpointHeightAt(endX, endZ);
    if (totalLength && Number.isFinite(startHeight) && Number.isFinite(endHeight)) {
      paths.push({ edge, segments, totalLength, startHeight, endHeight, halfWidth: roadHalfWidth(edge) });
    }
  }

  const groundPaths = [];
  for (const edge of groundRoads) {
    if (!edge || edge.bridge || !Array.isArray(edge.points) || edge.points.length < 2) continue;
    const segments = [];
    let totalLength = 0, minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (!length) continue;
      segments.push({
        ax, az, dx, dz, length,
        minX: Math.min(ax, bx), minZ: Math.min(az, bz),
        maxX: Math.max(ax, bx), maxZ: Math.max(az, bz),
      });
      totalLength += length;
      minX = Math.min(minX, ax, bx);
      minZ = Math.min(minZ, az, bz);
      maxX = Math.max(maxX, ax, bx);
      maxZ = Math.max(maxZ, az, bz);
    }
    if (totalLength) groundPaths.push({ edge, segments, halfWidth: roadHalfWidth(edge), minX, minZ, maxX, maxZ });
  }

  const sampleBridgeDeck = function sampleBridgeDeck(x, z, travelDirection = null, tolerance = 1.5, preferredEdgeId = null) {
    if (![x, z, tolerance].every(Number.isFinite) || tolerance < 0
        || (travelDirection && (![travelDirection.x, travelDirection.z].every(Number.isFinite)
          || Math.hypot(travelDirection.x, travelDirection.z) < 1e-8))) return null;
    let selected = null, preferred = null, bestBridgeForHeading = null;
    for (const path of paths) {
      let nearestDistance = Infinity, nearestStation = 0, nearestSegment = null;
      for (const segment of path.segments) {
        const t = Math.max(0, Math.min(1,
          ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / (segment.length * segment.length)));
        const offsetX = x - segment.ax - segment.dx * t;
        const offsetZ = z - segment.az - segment.dz * t;
        const distance = Math.hypot(offsetX, offsetZ);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestStation = segment.start + segment.length * t;
          nearestSegment = segment;
        }
      }
      if (nearestDistance > path.halfWidth + tolerance) continue;
      let alignment = 1;
      if (travelDirection && nearestSegment) {
        alignment = Math.abs((nearestSegment.dx * travelDirection.x + nearestSegment.dz * travelDirection.z)
          / (nearestSegment.length * Math.hypot(travelDirection.x, travelDirection.z)));
        if (alignment < directionAlignment && path.edge.id !== preferredEdgeId) continue;
      }
      const edge = path.edge;
      const deckOffset = Number.isFinite(edge.deckOffsetM) ? edge.deckOffsetM
        : edge.roadClass === 'causeway' ? 0 : BRIDGE_DECK_OFFSET;
      const y = bridgeDeckHeightAtStation(nearestStation, path.totalLength, path.startHeight, path.endHeight,
        deckOffset, Number.isFinite(edge.rampLengthM) ? edge.rampLengthM : BRIDGE_RAMP_LENGTH);
      // At a same-coordinate crossing, keep the upper deck under a matching
      // heading. This prevents the vehicle from snapping to the terrain below.
      const candidate = { y, edgeId: edge.id, distance: nearestDistance, alignment };
      if (edge.id === preferredEdgeId) preferred = candidate;
      if (travelDirection && (!bestBridgeForHeading
          || alignment > bestBridgeForHeading.alignment
          || (alignment === bestBridgeForHeading.alignment && nearestDistance < bestBridgeForHeading.distance))) {
        bestBridgeForHeading = candidate;
      }
      if (!selected || y > selected.y) selected = candidate;
    }
    if (preferred) return preferred;

    if (travelDirection && groundPaths.length) {
      let bestGroundForHeading = null;
      const directionLength = Math.hypot(travelDirection.x, travelDirection.z);
      for (const path of groundPaths) {
        const searchRadius = path.halfWidth + tolerance;
        if (x < path.minX - searchRadius || x > path.maxX + searchRadius
            || z < path.minZ - searchRadius || z > path.maxZ + searchRadius) continue;
        let nearestDistance = Infinity, nearestSegment = null;
        for (const segment of path.segments) {
          if (x < segment.minX - searchRadius || x > segment.maxX + searchRadius
              || z < segment.minZ - searchRadius || z > segment.maxZ + searchRadius) continue;
          const t = Math.max(0, Math.min(1,
            ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / (segment.length * segment.length)));
          const offsetX = x - segment.ax - segment.dx * t;
          const offsetZ = z - segment.az - segment.dz * t;
          const distance = Math.hypot(offsetX, offsetZ);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestSegment = segment;
          }
        }
        if (!nearestSegment || nearestDistance > path.halfWidth + tolerance) continue;
        const alignment = Math.abs((nearestSegment.dx * travelDirection.x + nearestSegment.dz * travelDirection.z)
          / (nearestSegment.length * directionLength));
        if (alignment < directionAlignment) continue;
        if (!bestGroundForHeading || alignment > bestGroundForHeading.alignment
            || (alignment === bestGroundForHeading.alignment && nearestDistance < bestGroundForHeading.distance)) {
          bestGroundForHeading = { edgeId: path.edge.id, distance: nearestDistance, alignment };
        }
      }

      // When acquiring a surface without a latched bridge ID, prefer a clearly
      // better-aligned at-grade route. A previously selected bridge remains
      // preferred above, so an overpass does not lose support at a crossing.
      if (bestGroundForHeading && (!bestBridgeForHeading
          || bestGroundForHeading.alignment > bestBridgeForHeading.alignment + .05)) return null;
    }
    return preferred ?? selected;
  };
  sampleBridgeDeck.forEdge = (edgeId, x, z, travelDirection = null, maxDistance = Infinity) => {
    if (typeof edgeId !== 'string' || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (!(maxDistance === Infinity || (Number.isFinite(maxDistance) && maxDistance >= 0))) return null;
    const path = paths.find(candidate => candidate.edge.id === edgeId);
    if (!path) return null;
    const sample = sampleBridgePathHeight(path, x, z);
    if (sample.distance > maxDistance) return null;
    if (!travelDirection) return sample;
    if (![travelDirection.x, travelDirection.z].every(Number.isFinite)
        || Math.hypot(travelDirection.x, travelDirection.z) < 1e-8) return null;
    let nearestSegment = null, nearestDistance = Infinity;
    for (const segment of path.segments) {
      const t = Math.max(0, Math.min(1,
        ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / (segment.length * segment.length)));
      const distance = Math.hypot(x - segment.ax - segment.dx * t, z - segment.az - segment.dz * t);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestSegment = segment;
      }
    }
    const directionLength = Math.hypot(travelDirection.x, travelDirection.z);
    const alignment = nearestSegment
      ? Math.abs((nearestSegment.dx * travelDirection.x + nearestSegment.dz * travelDirection.z)
        / (nearestSegment.length * directionLength)) : 0;
    return { ...sample, alignment };
  };
  return sampleBridgeDeck;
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

const DEFAULT_ROAD_INDEX_CELL_SIZE = 128;
const MAX_ROAD_INDEX_SEGMENT_CELLS = 256;
const MAX_ROAD_INDEX_QUERY_CELLS = 256;

/**
 * Build a conservative spatial index for road corridor checks. The index only
 * narrows the segment candidates; every candidate still uses the same exact
 * closest-point predicate as isRoadCorridorClear().
 */
export function createRoadCorridorIndex(roads, { cellSize = DEFAULT_ROAD_INDEX_CELL_SIZE } = {}) {
  if (!Array.isArray(roads) || !Number.isFinite(cellSize) || cellSize <= 0)
    throw new RangeError('Road corridor index needs a road array and positive finite cell size');

  const cells = new Map();
  const fallbackSegments = [];
  let fallbackOnly = false;
  const cellCoordinate = value => Math.floor(value / cellSize);
  const cellKey = (x, z) => `${x},${z}`;

  try {
    for (const edge of roads) {
      const halfWidth = roadHalfWidth(edge);
      if (!Array.isArray(edge.points) || edge.points.length < 2) {
        fallbackOnly = true;
        break;
      }
      for (let i = 1; i < edge.points.length; i += 1) {
        const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
        const dx = bx - ax, dz = bz - az;
        const segment = { ax, az, bx, bz, dx, dz, lengthSquared: dx * dx + dz * dz, halfWidth };
        const values = [ax, az, bx, bz, dx, dz, segment.lengthSquared, halfWidth];
        if (!values.every(Number.isFinite) || !segment.lengthSquared
            || [ax, az, bx, bz].some(value => Math.abs(value) > Number.MAX_SAFE_INTEGER)) {
          fallbackSegments.push(segment);
          continue;
        }

        const minCellX = cellCoordinate(Math.min(ax, bx) - halfWidth);
        const maxCellX = cellCoordinate(Math.max(ax, bx) + halfWidth);
        const minCellZ = cellCoordinate(Math.min(az, bz) - halfWidth);
        const maxCellZ = cellCoordinate(Math.max(az, bz) + halfWidth);
        const width = maxCellX - minCellX + 1, height = maxCellZ - minCellZ + 1;
        if (![minCellX, maxCellX, minCellZ, maxCellZ, width, height].every(Number.isSafeInteger)
            || width <= 0 || height <= 0 || width * height > MAX_ROAD_INDEX_SEGMENT_CELLS) {
          fallbackSegments.push(segment);
          continue;
        }
        for (let cellZ = minCellZ; cellZ <= maxCellZ; cellZ += 1) {
          for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
            const key = cellKey(cellX, cellZ);
            let bucket = cells.get(key);
            if (!bucket) cells.set(key, bucket = []);
            bucket.push(segment);
          }
        }
      }
    }
  } catch {
    // Preserve the exhaustive helper's error behavior at query time for malformed roads.
    fallbackOnly = true;
  }

  return { roads, cellSize, cells, fallbackSegments, fallbackOnly };
}

function roadSegmentBlocksPoint(segment, x, z, margin) {
  const { ax, az, bx, bz, dx, dz, lengthSquared, halfWidth } = segment;
  const corridorHalfWidth = halfWidth + margin;
  if (!lengthSquared || x < Math.min(ax, bx) - corridorHalfWidth || x > Math.max(ax, bx) + corridorHalfWidth
      || z < Math.min(az, bz) - corridorHalfWidth || z > Math.max(az, bz) + corridorHalfWidth) return false;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) <= corridorHalfWidth;
}

export function isRoadCorridorClear(roads, x, z, margin = 0, index = null) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(margin) || margin < 0)
    throw new RangeError('Road clearance needs finite coordinates and a non-negative margin');
  const safeIndexCoordinates = [x, z, x - margin, x + margin, z - margin, z + margin]
    .every(value => Math.abs(value) <= Number.MAX_SAFE_INTEGER);
  if (index?.roads === roads && index.fallbackOnly !== true && index.cells instanceof Map
      && Array.isArray(index.fallbackSegments) && Number.isFinite(index.cellSize) && index.cellSize > 0
      && safeIndexCoordinates) {
    const minCellX = Math.floor((x - margin) / index.cellSize);
    const maxCellX = Math.floor((x + margin) / index.cellSize);
    const minCellZ = Math.floor((z - margin) / index.cellSize);
    const maxCellZ = Math.floor((z + margin) / index.cellSize);
    const width = maxCellX - minCellX + 1, height = maxCellZ - minCellZ + 1;
    if ([minCellX, maxCellX, minCellZ, maxCellZ, width, height].every(Number.isSafeInteger)
        && width > 0 && height > 0 && width * height <= MAX_ROAD_INDEX_QUERY_CELLS) {
      const candidates = new Set(index.fallbackSegments);
      for (let cellZ = minCellZ; cellZ <= maxCellZ; cellZ += 1) {
        for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
          for (const segment of index.cells.get(`${cellX},${cellZ}`) ?? []) candidates.add(segment);
        }
      }
      for (const segment of candidates) if (roadSegmentBlocksPoint(segment, x, z, margin)) return false;
      return true;
    }
  }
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
