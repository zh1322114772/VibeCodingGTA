const DEFAULT_SIDEWALK_DEPTH = 2.5;
const EPSILON = 1e-8;
export const MARQUEE_SQUARE_FACE_ID = 'urban-block-1cbeeaab';

export const DOWNTOWN_A13_LANDSCAPE_FACE_IDS = Object.freeze([
  'urban-block-b3987242',
  'urban-block-b24cb0db',
  'urban-block-7e7b1c8b',
  'urban-block-ec33d09d',
]);
export const URBAN_A13_LANDSCAPE_FACE_IDS = Object.freeze([
  ...DOWNTOWN_A13_LANDSCAPE_FACE_IDS,
  'urban-block-233f6db3',
  'urban-block-04fcbdb0',
  'urban-block-b2d25adf',
  'urban-block-0d0eec0c',
]);
export const DOWNTOWN_A13_INTERIOR_PATH_SPACING = 20;
export const NEON_MILE_A13_INTERIOR_PATH_SPACING = 20;
export const DOWNTOWN_A13_INTERIOR_PATH_WIDTH = 1.5;

function cross(ax, az, bx, bz) { return ax * bz - az * bx; }

function pointOnSegment(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON ? ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared : 0;
  return t >= -1e-6 && t <= 1 + 1e-6
    && Math.abs(cross(dx, dz, point[0] - a[0], point[1] - a[1])) <= 1e-5 * Math.max(1, Math.sqrt(lengthSquared));
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if (pointOnSegment(point, a, b)) return true;
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function createPolygonPointIndex(polygon, bandSize = 16) {
  const bounds = footprintBounds(polygon), bands = new Map(), tolerance = 1e-5;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    const minBand = Math.floor((Math.min(a[1], b[1]) - tolerance) / bandSize);
    const maxBand = Math.floor((Math.max(a[1], b[1]) + tolerance) / bandSize);
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const edge = { ax: a[0], az: a[1], bx: b[0], bz: b[1], dx, dz,
      lengthSquared: dx * dx + dz * dz,
      segmentTolerance: 1e-5 * Math.max(1, Math.sqrt(dx * dx + dz * dz)) };
    for (let band = minBand; band <= maxBand; band += 1) {
      const edges = bands.get(band) ?? [];
      edges.push(edge);
      bands.set(band, edges);
    }
  }
  return point => {
    const [x, z] = point;
    if (x < bounds.minX - tolerance || x > bounds.maxX + tolerance
        || z < bounds.minZ - tolerance || z > bounds.maxZ + tolerance) return false;
    let inside = false;
    for (const edge of bands.get(Math.floor(z / bandSize)) ?? []) {
      const t = edge.lengthSquared > EPSILON
        ? ((x - edge.ax) * edge.dx + (z - edge.az) * edge.dz) / edge.lengthSquared : 0;
      if (t >= -1e-6 && t <= 1 + 1e-6
          && Math.abs(cross(edge.dx, edge.dz, x - edge.ax, z - edge.az)) <= edge.segmentTolerance) return true;
      if ((edge.az > z) !== (edge.bz > z)
          && x < (edge.bx - edge.ax) * (z - edge.az) / (edge.bz - edge.az) + edge.ax) inside = !inside;
    }
    return inside;
  };
}

function orientation(a, b, c) { return cross(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]); }

function segmentsCross(a, b, c, d) {
  const first = orientation(a, b, c), second = orientation(a, b, d);
  const third = orientation(c, d, a), fourth = orientation(c, d, b);
  return first * second < -EPSILON && third * fourth < -EPSILON;
}

function segmentDistance(a, b, c, d) {
  if (segmentsCross(a, b, c, d)) return 0;
  const pointDistance = (point, start, end) => {
    const dx = end[0] - start[0], dz = end[1] - start[1];
    const lengthSquared = dx * dx + dz * dz;
    const t = lengthSquared ? Math.max(0, Math.min(1,
      ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / lengthSquared)) : 0;
    return Math.hypot(point[0] - start[0] - t * dx, point[1] - start[1] - t * dz);
  };
  return Math.min(pointDistance(a, c, d), pointDistance(b, c, d),
    pointDistance(c, a, b), pointDistance(d, a, b));
}

function footprintBounds(polygon) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const point of polygon) {
    minX = Math.min(minX, point[0]);
    maxX = Math.max(maxX, point[0]);
    minZ = Math.min(minZ, point[1]);
    maxZ = Math.max(maxZ, point[1]);
  }
  return { minX, maxX, minZ, maxZ };
}

function boundsOverlap(first, second) {
  return first.minX <= second.maxX && first.maxX >= second.minX
    && first.minZ <= second.maxZ && first.maxZ >= second.minZ;
}

function projectPolygon(polygon, axisX, axisZ) {
  let min = Infinity, max = -Infinity;
  for (const point of polygon) {
    const projection = point[0] * axisX + point[1] * axisZ;
    min = Math.min(min, projection);
    max = Math.max(max, projection);
  }
  return { min, max };
}

function footprintsOverlap(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
      const firstProjection = projectPolygon(first, axisX, axisZ);
      const secondProjection = projectPolygon(second, axisX, axisZ);
      if (firstProjection.max < secondProjection.min - EPSILON
          || secondProjection.max < firstProjection.min - EPSILON) return false;
    }
  }
  return true;
}

function parcelFootprint(parcel) {
  const rotation = Number.isFinite(parcel.rotation) ? parcel.rotation : 0;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const polygon = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const localX = sx * parcel.width / 2, localZ = sz * parcel.depth / 2;
    return [parcel.center[0] + cosine * localX + sine * localZ,
      parcel.center[1] - sine * localX + cosine * localZ];
  });
  return { polygon, bounds: footprintBounds(polygon) };
}

function parcelFootprintIndex(parcels, cellSize = 24) {
  const cells = new Map();
  const visitedAtQuery = new Uint32Array(parcels.length);
  let queryGeneration = 0;
  for (const [index, parcel] of parcels.entries()) {
    const minX = Math.floor(parcel.bounds.minX / cellSize), maxX = Math.floor(parcel.bounds.maxX / cellSize);
    const minZ = Math.floor(parcel.bounds.minZ / cellSize), maxZ = Math.floor(parcel.bounds.maxZ / cellSize);
    for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
      const key = `${x}:${z}`, bucket = cells.get(key) ?? [];
      bucket.push(index);
      cells.set(key, bucket);
    }
  }
  return {
    query(bounds) {
      const minX = Math.floor(bounds.minX / cellSize), maxX = Math.floor(bounds.maxX / cellSize);
      const minZ = Math.floor(bounds.minZ / cellSize), maxZ = Math.floor(bounds.maxZ / cellSize);
      const seen = new Set(), matches = [];
      for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
        for (const index of cells.get(`${x}:${z}`) ?? []) {
          if (seen.has(index) || !boundsOverlap(bounds, parcels[index].bounds)) continue;
          seen.add(index);
          matches.push(parcels[index]);
        }
      }
      return matches;
    },
    overlaps(footprint, bounds) {
      queryGeneration = (queryGeneration + 1) >>> 0;
      if (queryGeneration === 0) {
        visitedAtQuery.fill(0);
        queryGeneration = 1;
      }
      const generation = queryGeneration;
      const minX = Math.floor(bounds.minX / cellSize), maxX = Math.floor(bounds.maxX / cellSize);
      const minZ = Math.floor(bounds.minZ / cellSize), maxZ = Math.floor(bounds.maxZ / cellSize);
      for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
        for (const index of cells.get(`${x}:${z}`) ?? []) {
          if (visitedAtQuery[index] === generation) continue;
          visitedAtQuery[index] = generation;
          const parcel = parcels[index];
          if (boundsOverlap(bounds, parcel.bounds) && footprintsOverlap(footprint, parcel.polygon)) return true;
        }
      }
      return false;
    },
  };
}

const regionalParcelIndexCache = new WeakMap();
const uncacheableParcelArrays = new WeakSet();

function regionalParcelFootprintIndex(parcels, regionId) {
  let byRegion = regionalParcelIndexCache.get(parcels);
  if (!byRegion && !uncacheableParcelArrays.has(parcels)) {
    if (Object.isFrozen(parcels) && parcels.every(Object.isFrozen)) {
      byRegion = new Map();
      regionalParcelIndexCache.set(parcels, byRegion);
    } else {
      uncacheableParcelArrays.add(parcels);
    }
  }
  if (byRegion?.has(regionId)) return byRegion.get(regionId);
  const footprints = parcels.filter(parcel => parcel.hub === regionId).map(parcelFootprint);
  const index = parcelFootprintIndex(footprints);
  byRegion?.set(regionId, index);
  return index;
}

function walkwayRectangle(a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  if (length < EPSILON) {
    const half = width / 2;
    return [[a[0] - half, a[1] - half], [a[0] + half, a[1] - half],
      [a[0] + half, a[1] + half], [a[0] - half, a[1] + half]];
  }
  const normalX = -dz / length * width / 2, normalZ = dx / length * width / 2;
  return [[a[0] + normalX, a[1] + normalZ], [b[0] + normalX, b[1] + normalZ],
    [b[0] - normalX, b[1] - normalZ], [a[0] - normalX, a[1] - normalZ]];
}

function upwardFacingWorldQuad(quad) {
  let twiceArea = 0;
  for (let index = 0; index < quad.length; index += 1) {
    const current = quad[index], next = quad[(index + 1) % quad.length];
    twiceArea += current[0] * next[1] - next[0] * current[1];
  }
  // The renderer reflects world Z into legacy Z before emitting upward-facing
  // triangles. That reflection flips winding, so world-space quads must be
  // counter-clockwise here (the emitted local-space winding is clockwise).
  return twiceArea > 0 ? quad : [...quad].reverse();
}

function simplifyGridRoute(nodeIds, nodes) {
  if (nodeIds.length <= 2) return nodeIds;
  const simplified = [nodeIds[0]];
  for (let index = 1; index < nodeIds.length - 1; index += 1) {
    const previous = nodes.get(nodeIds[index - 1]).point;
    const current = nodes.get(nodeIds[index]).point;
    const next = nodes.get(nodeIds[index + 1]).point;
    const firstDirection = [Math.sign(current[0] - previous[0]), Math.sign(current[1] - previous[1])];
    const nextDirection = [Math.sign(next[0] - current[0]), Math.sign(next[1] - current[1])];
    if (firstDirection[0] !== nextDirection[0] || firstDirection[1] !== nextDirection[1]) {
      simplified.push(nodeIds[index]);
    }
  }
  simplified.push(nodeIds.at(-1));
  return simplified;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared > EPSILON
    ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function pointRoadDistance(point, roads, maxDistance = Infinity) {
  let nearest = Infinity;
  for (const road of roads) {
    if (point[0] < road.bounds.minX - maxDistance || point[0] > road.bounds.maxX + maxDistance
        || point[1] < road.bounds.minZ - maxDistance || point[1] > road.bounds.maxZ + maxDistance) continue;
    const distance = pointSegmentDistance(point, road.a, road.b);
    if (distance < nearest) nearest = distance;
  }
  return nearest;
}

function walkwayRoads(face) {
  return face.boundarySegments.flatMap(segment => (segment.roads ?? []).map(road => ({
    a: segment.a,
    b: segment.b,
    id: road.id,
    halfWidth: Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8,
    sidewalk: Boolean(road.sidewalk),
    bounds: {
      minX: Math.min(segment.a[0], segment.b[0]),
      maxX: Math.max(segment.a[0], segment.b[0]),
      minZ: Math.min(segment.a[1], segment.b[1]),
      maxZ: Math.max(segment.a[1], segment.b[1]),
    },
  })));
}

function walkwayFootprintIsClear(footprint, containsFacePoint, parcelIndex, roads, clearance, obstacleIndex) {
  if (!footprint.every(containsFacePoint)) return false;
  const bounds = footprintBounds(footprint);
  if (parcelIndex.overlaps(footprint, bounds)) return false;
  if (obstacleIndex?.overlaps(footprint, bounds)) return false;
  for (const road of roads) {
    const roadClearance = road.halfWidth + clearance;
    if (bounds.maxX < road.bounds.minX - roadClearance || bounds.minX > road.bounds.maxX + roadClearance
        || bounds.maxZ < road.bounds.minZ - roadClearance || bounds.minZ > road.bounds.maxZ + roadClearance) continue;
    for (let index = 0; index < footprint.length; index += 1) {
      if (segmentDistance(footprint[index], footprint[(index + 1) % footprint.length], road.a, road.b)
          < roadClearance) return false;
    }
  }
  return true;
}

/** Plan connected, sidewalk-adjacent public paths around buildings in large urban forecourts. */
export function planUrbanPublicAccessPaths(face, {
  parcels = [],
  gridStep = 2.5,
  pathWidth = 2.4,
  clearance = 0.15,
  interiorSpacing = null,
  interiorPathWidth = 1.8,
  obstacles = [],
  includeNetworkDiagnostics = false,
} = {}) {
  if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length < face.polygon.length
      || !Number.isFinite(gridStep) || gridStep < 1.5 || !Number.isFinite(pathWidth) || pathWidth < 1.5
      || !Number.isFinite(clearance) || clearance < 0 || !Array.isArray(parcels)
      || !Number.isFinite(interiorPathWidth) || interiorPathWidth < 1.5
      || (interiorSpacing !== null && (!Number.isFinite(interiorSpacing) || interiorSpacing < gridStep
        || Math.abs(interiorSpacing / gridStep - Math.round(interiorSpacing / gridStep)) > 1e-6))
      || typeof includeNetworkDiagnostics !== 'boolean'
      || !Array.isArray(obstacles) || obstacles.some(polygon => !Array.isArray(polygon) || polygon.length < 3
        || polygon.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)))
      || parcels.some(parcel => !parcel || typeof parcel.hub !== 'string'
        || !Array.isArray(parcel.center) || parcel.center.length !== 2 || !parcel.center.every(Number.isFinite)
        || !Number.isFinite(parcel.width) || parcel.width <= 0
        || !Number.isFinite(parcel.depth) || parcel.depth <= 0)) {
    throw new TypeError('Public access paths need an aligned face and bounded layout options');
  }
  const emptyPlan = () => Object.freeze({
    routes: Object.freeze([]),
    networkSegments: Object.freeze([]),
    landscapeSites: Object.freeze([]),
    quads: Object.freeze([]),
  });
  const openArea = face.area - (face.parcelFootprintAreaM2 ?? 0);
  const occupiedBuildingBlock = face.use === 'building' && face.parcelCount > 0;
  const largePark = face.use === 'park' && openArea >= 6_000;
  const eligiblePublicUse = ['forecourt', 'ground-hardscape', 'civic'].includes(face.use)
    || occupiedBuildingBlock || largePark;
  if (!['downtown', 'neon-mile'].includes(face.regionId)
      || !eligiblePublicUse
      || openArea < 6_000 || !Array.isArray(face.plan?.accessPoints) || face.plan.accessPoints.length < 2) return emptyPlan();

  const roads = walkwayRoads(face), faceBounds = footprintBounds(face.polygon);
  const containsFacePoint = createPolygonPointIndex(face.polygon);
  const parcelIndex = regionalParcelFootprintIndex(parcels, face.regionId);
  const obstacleIndex = parcelFootprintIndex(obstacles.map(polygon => ({ polygon, bounds: footprintBounds(polygon) })));
  const nodeClearance = pathWidth / 2 + .35;
  const nodeSquareSize = pathWidth + .7;
  const gridMinX = Math.ceil(faceBounds.minX / gridStep) * gridStep;
  const gridMinZ = Math.ceil(faceBounds.minZ / gridStep) * gridStep;
  const columns = Math.floor((faceBounds.maxX - gridMinX) / gridStep) + 1;
  const rows = Math.floor((faceBounds.maxZ - gridMinZ) / gridStep) + 1;
  const nodes = new Map();
  for (let ix = 0; ix < columns; ix += 1) for (let iz = 0; iz < rows; iz += 1) {
    const point = [gridMinX + ix * gridStep, gridMinZ + iz * gridStep];
    const square = walkwayRectangle(point, point, nodeSquareSize);
    if (walkwayFootprintIsClear(square, containsFacePoint, parcelIndex, roads, clearance)) {
      const id = `${ix}:${iz}`;
      nodes.set(id, { id, ix, iz, point, neighbors: [] });
    }
  }

  const edgeDirections = [[1, 0], [0, 1], [1, 1], [-1, 1]];
  for (const node of nodes.values()) for (const [dx, dz] of edgeDirections) {
    const neighbor = nodes.get(`${node.ix + dx}:${node.iz + dz}`);
    if (!neighbor) continue;
    if (dx && dz && (!nodes.has(`${node.ix + dx}:${node.iz}`) || !nodes.has(`${node.ix}:${node.iz + dz}`))) continue;
    if (!walkwayFootprintIsClear(walkwayRectangle(node.point, neighbor.point, pathWidth + .35),
      containsFacePoint, parcelIndex, roads, clearance)) continue;
    node.neighbors.push(neighbor.id);
    neighbor.neighbors.push(node.id);
  }
  const neighborOrder = new Map([
    ['-1:-1', 0], ['0:-1', 1], ['1:-1', 2], ['-1:0', 3], ['1:0', 4],
    ['-1:1', 5], ['0:1', 6], ['1:1', 7],
  ]);
  for (const node of nodes.values()) node.neighbors.sort((a, b) => {
    const first = nodes.get(a), second = nodes.get(b);
    const firstOrder = neighborOrder.get(`${first.ix - node.ix}:${first.iz - node.iz}`);
    const secondOrder = neighborOrder.get(`${second.ix - node.ix}:${second.iz - node.iz}`);
    return firstOrder - secondOrder;
  });

  const components = [];
  for (const node of nodes.values()) {
    if (node.component !== undefined) continue;
    const componentIndex = components.length, queue = [node.id], members = [];
    node.component = componentIndex;
    for (let head = 0; head < queue.length; head += 1) {
      const current = nodes.get(queue[head]);
      members.push(current);
      for (const neighborId of current.neighbors) {
        const neighbor = nodes.get(neighborId);
        if (neighbor.component !== undefined) continue;
        neighbor.component = componentIndex;
        queue.push(neighborId);
      }
    }
    components.push(members);
  }

  const accessPoints = [...new Map(face.plan.accessPoints.map(access => [access.roadId, access])).values()];
  const componentPlans = components.map(members => {
    const anchors = [];
    for (const access of accessPoints) {
      const sections = roads.filter(road => road.id === access.roadId);
      if (!sections.length) continue;
      const nearestSection = sections.reduce((best, section) => section.halfWidth > best.halfWidth ? section : best, sections[0]);
      const minDistance = nearestSection.halfWidth + pathWidth / 2 + clearance;
      const maxDistance = nearestSection.halfWidth + (nearestSection.sidewalk ? DEFAULT_SIDEWALK_DEPTH : 0)
        + pathWidth / 2 + gridStep * 2;
      const candidates = members.map(node => ({
        node,
        distanceToAccess: Math.hypot(node.point[0] - access.point[0], node.point[1] - access.point[1]),
        distanceToRoad: pointRoadDistance(node.point, sections, maxDistance),
      })).filter(candidate => candidate.distanceToRoad >= minDistance - gridStep * .5
        && candidate.distanceToRoad <= maxDistance)
        .sort((a, b) => a.distanceToAccess - b.distanceToAccess || a.node.id.localeCompare(b.node.id));
      if (candidates.length && candidates[0].distanceToAccess <= 45) anchors.push({
        roadId: access.roadId,
        node: candidates[0].node,
        distanceToAccess: candidates[0].distanceToAccess,
      });
    }
    const hub = members.reduce((best, node) => {
      if (!best) return node;
      const first = Math.hypot(node.point[0] - face.centroid[0], node.point[1] - face.centroid[1]);
      const second = Math.hypot(best.point[0] - face.centroid[0], best.point[1] - face.centroid[1]);
      return first < second || (first === second && node.id.localeCompare(best.id) < 0) ? node : best;
    }, null);
    return { members, anchors, hub };
  }).filter(component => component.anchors.length >= 1 && component.hub)
    .sort((a, b) => b.anchors.length - a.anchors.length || b.members.length - a.members.length
      || Math.hypot(a.hub.point[0] - face.centroid[0], a.hub.point[1] - face.centroid[1])
      - Math.hypot(b.hub.point[0] - face.centroid[0], b.hub.point[1] - face.centroid[1]));
  const selected = componentPlans[0];
  if (!selected) return emptyPlan();

  // The large Downtown Market faces need interior circulation loops in
  // addition to the existing approach-to-hub routes. A small face-specific
  // rotation separates the garden walks from the street grid visually. Each
  // node and edge still uses the same road, parcel, and face checks.
  const networkGraphNodes = new Map();
  const networkGraphNeighbors = new Map();
  const latticeNodes = new Map();
  const networkComponentStats = [];
  const networkComponentSizeByNode = new Map();
  const networkComponentIdByNode = new Map();
  const secondaryNetworkRootConnections = [];
  const anchoredNetworkComponents = new Set();
  const latticeRootComponentByKey = new Map();
  let networkRoot = null;
  let networkRootConnector = null;
  if (interiorSpacing !== null) {
    const interiorNodeSize = interiorPathWidth + .7;
    for (let ix = 0; ix < columns; ix += 1) for (let iz = 0; iz < rows; iz += 1) {
      const point = [gridMinX + ix * gridStep, gridMinZ + iz * gridStep];
      if (!walkwayFootprintIsClear(walkwayRectangle(point, point, interiorNodeSize),
        containsFacePoint, parcelIndex, roads, clearance, obstacleIndex)) continue;
      const id = `${ix}:${iz}`;
      networkGraphNodes.set(id, { id, ix, iz, point, neighbors: [] });
      networkGraphNeighbors.set(id, []);
    }
    const networkDirections = [[1, 0], [0, 1], [1, 1], [-1, 1]];
    for (const node of networkGraphNodes.values()) for (const [dx, dz] of networkDirections) {
      const neighbor = networkGraphNodes.get(`${node.ix + dx}:${node.iz + dz}`);
      if (!neighbor) continue;
      // The swept path rectangle below already rejects corner cutting through
      // buildings, roads, and planted obstacles. Requiring both orthogonal
      // neighbor nodes here disconnects safe diagonal routes around irregular
      // parcels and curved block tips.
      if (!walkwayFootprintIsClear(walkwayRectangle(node.point, neighbor.point, interiorPathWidth + .35),
        containsFacePoint, parcelIndex, roads, clearance, obstacleIndex)) continue;
      networkGraphNeighbors.get(node.id).push(neighbor.id);
      networkGraphNeighbors.get(neighbor.id).push(node.id);
    }
    const neighborOrder = new Map([
      ['-1:-1', 0], ['0:-1', 1], ['1:-1', 2], ['-1:0', 3], ['1:0', 4],
      ['-1:1', 5], ['0:1', 6], ['1:1', 7],
    ]);
    for (const node of networkGraphNodes.values()) node.neighbors.sort((a, b) => {
      const first = networkGraphNodes.get(a), second = networkGraphNodes.get(b);
      return neighborOrder.get(`${first.ix - node.ix}:${first.iz - node.iz}`)
        - neighborOrder.get(`${second.ix - node.ix}:${second.iz}`);
    });
    const assignedNetworkNodes = new Set();
    for (const node of networkGraphNodes.values()) {
      if (assignedNetworkNodes.has(node.id)) continue;
      const members = [], queue = [node.id];
      assignedNetworkNodes.add(node.id);
      for (let head = 0; head < queue.length; head += 1) {
        const currentId = queue[head], current = networkGraphNodes.get(currentId);
        members.push(current);
        for (const neighborId of networkGraphNeighbors.get(currentId)) {
          if (assignedNetworkNodes.has(neighborId)) continue;
          assignedNetworkNodes.add(neighborId);
          queue.push(neighborId);
        }
      }
      const componentId = networkComponentStats.length;
      for (const member of members) {
        networkComponentSizeByNode.set(member.id, members.length);
        networkComponentIdByNode.set(member.id, componentId);
      }
      const componentAnchors = [];
      for (const access of accessPoints) {
        const sections = roads.filter(road => road.id === access.roadId);
        if (!sections.length) continue;
        const nearestSection = sections.reduce((best, section) => best.halfWidth > section.halfWidth ? best : section, sections[0]);
        const minDistance = nearestSection.halfWidth + interiorPathWidth / 2 + clearance;
        const maxDistance = nearestSection.halfWidth + (nearestSection.sidewalk ? DEFAULT_SIDEWALK_DEPTH : 0)
          + interiorPathWidth / 2 + gridStep * 2;
        const candidate = members.map(member => ({
          member,
          distanceToAccess: Math.hypot(member.point[0] - access.point[0], member.point[1] - access.point[1]),
          distanceToRoad: pointRoadDistance(member.point, sections, maxDistance),
        })).filter(item => item.distanceToRoad >= minDistance - gridStep * .5
          && item.distanceToRoad <= maxDistance)
          .sort((a, b) => a.distanceToAccess - b.distanceToAccess || a.member.id.localeCompare(b.member.id))[0];
        if (candidate && candidate.distanceToAccess <= 45) componentAnchors.push({
          roadId: access.roadId,
          nodeId: candidate.member.id,
          distanceToAccess: candidate.distanceToAccess,
        });
      }
      const points = members.map(member => member.point);
      networkComponentStats.push({
        componentId,
        nodeCount: members.length,
        bounds: footprintBounds(points),
        anchors: componentAnchors,
      });
    }
    for (const component of networkComponentStats) if (component.anchors.length > 0) {
      anchoredNetworkComponents.add(component.componentId);
    }
    const hubPoint = selected.hub.point;
    let nearestRoot = null, nearestRootDistance = Infinity, nearestRootComponentSize = -1;
    for (const node of networkGraphNodes.values()) {
      const distance = Math.hypot(node.point[0] - hubPoint[0], node.point[1] - hubPoint[1]);
      if (distance > gridStep * 2.5) continue;
      if (!walkwayFootprintIsClear(walkwayRectangle(hubPoint, node.point, interiorPathWidth + .35),
        containsFacePoint, parcelIndex, roads, clearance, obstacleIndex)) continue;
      const componentSize = networkComponentSizeByNode.get(node.id) ?? 0;
      if (componentSize < nearestRootComponentSize
          || (componentSize === nearestRootComponentSize && distance >= nearestRootDistance)) continue;
      nearestRoot = node;
      nearestRootDistance = distance;
      nearestRootComponentSize = componentSize;
    }
    networkRoot = nearestRoot?.id ?? null;
    if (nearestRoot && nearestRoot.id !== selected.hub.id) {
      networkRootConnector = Object.freeze([Object.freeze([...hubPoint]), Object.freeze([...nearestRoot.point])]);
    }

    let faceHash = 0;
    for (const character of face.id) faceHash = (faceHash * 31 + character.charCodeAt(0)) >>> 0;
    const rotation = ((faceHash % 17) - 8) * Math.PI / 180;
    const cosine = Math.cos(rotation), sine = Math.sin(rotation);
    const [originX, originZ] = selected.hub.point;
    const localPolygon = face.polygon.map(([x, z]) => [
      cosine * (x - originX) + sine * (z - originZ),
      -sine * (x - originX) + cosine * (z - originZ),
    ]);
    const minU = Math.min(...localPolygon.map(([u]) => u));
    const maxU = Math.max(...localPolygon.map(([u]) => u));
    const minV = Math.min(...localPolygon.map(([, v]) => v));
    const maxV = Math.max(...localPolygon.map(([, v]) => v));
    const minColumn = Math.floor(minU / interiorSpacing), maxColumn = Math.ceil(maxU / interiorSpacing);
    const minRow = Math.floor(minV / interiorSpacing), maxRow = Math.ceil(maxV / interiorSpacing);
    const nearestWalkableNodes = point => {
      const centerIx = Math.round((point[0] - gridMinX) / gridStep);
      const centerIz = Math.round((point[1] - gridMinZ) / gridStep);
      const maxDistance = Math.min(interiorSpacing * .7, gridStep * 3.5);
      const searchRadius = Math.ceil(maxDistance / gridStep);
      const candidates = [];
      for (let ix = centerIx - searchRadius; ix <= centerIx + searchRadius; ix += 1) for (let iz = centerIz - searchRadius; iz <= centerIz + searchRadius; iz += 1) {
        const node = networkGraphNodes.get(`${ix}:${iz}`);
        if (!node || !anchoredNetworkComponents.has(networkComponentIdByNode.get(node.id))) continue;
        const distance = Math.hypot(node.point[0] - point[0], node.point[1] - point[1]);
        if (distance <= maxDistance) candidates.push({ node, distance });
      }
      return candidates.sort((a, b) => a.distance - b.distance || a.node.id.localeCompare(b.node.id));
    };
    const latticeTargets = [];
    for (let column = minColumn; column <= maxColumn; column += 1) {
      for (let row = minRow; row <= maxRow; row += 1) {
        const target = column === 0 && row === 0 ? [...selected.hub.point] : [
          originX + cosine * column * interiorSpacing - sine * row * interiorSpacing,
          originZ + sine * column * interiorSpacing + cosine * row * interiorSpacing,
        ];
        const key = `${column}:${row}`;
        latticeTargets.push({ key, column, row, candidates: nearestWalkableNodes(target) });
      }
    }
    const rootTarget = latticeTargets.find(target => target.key === '0:0');
    const usedLatticeGraphNodes = new Set();
    if (networkRoot && rootTarget && networkGraphNodes.has(networkRoot)) {
      rootTarget.candidates = [{ node: networkGraphNodes.get(networkRoot), distance: 0 },
        ...rootTarget.candidates.filter(candidate => candidate.node.id !== networkRoot)];
      usedLatticeGraphNodes.add(networkRoot);
      latticeNodes.set('0:0', {
        key: '0:0', column: 0, row: 0,
        componentId: networkComponentIdByNode.get(networkRoot),
        nodeId: networkRoot, point: networkGraphNodes.get(networkRoot).point,
      });
      latticeRootComponentByKey.set('0:0', networkComponentIdByNode.get(networkRoot));
    } else networkRoot = null;
    for (const target of latticeTargets.filter(target => target.key !== '0:0')
      .sort((a, b) => a.candidates.length - b.candidates.length || a.key.localeCompare(b.key))) {
      const candidate = target.candidates.find(item => !usedLatticeGraphNodes.has(item.node.id));
      if (!candidate) continue;
      usedLatticeGraphNodes.add(candidate.node.id);
      latticeNodes.set(target.key, {
        key: target.key,
        column: target.column,
        row: target.row,
        componentId: networkComponentIdByNode.get(candidate.node.id),
        nodeId: candidate.node.id,
        point: candidate.node.point,
      });
    }
    const mainComponentId = networkComponentIdByNode.get(networkRoot);
    for (const component of networkComponentStats) {
      if (component.anchors.length === 0 || component.componentId === mainComponentId) continue;
      const anchor = component.anchors[0], anchorPoint = networkGraphNodes.get(anchor.nodeId)?.point;
      if (!anchorPoint) continue;
      const candidate = [...latticeNodes.values()].filter(node => node.componentId === component.componentId)
        .map(node => ({ node, distance: Math.hypot(node.point[0] - anchorPoint[0], node.point[1] - anchorPoint[1]) }))
        .sort((a, b) => a.distance - b.distance || a.node.key.localeCompare(b.node.key))[0];
      if (!candidate || candidate.distance > interiorSpacing * 2.05) continue;
      latticeRootComponentByKey.set(candidate.node.key, component.componentId);
      secondaryNetworkRootConnections.push({
        componentId: component.componentId,
        anchorNodeId: anchor.nodeId,
        rootNodeId: candidate.node.nodeId,
      });
    }
  }

  const routes = [];
  for (const [componentIndex, component] of componentPlans.entries()) {
    for (const anchor of component.anchors) {
      const queue = [component.hub.id], parents = new Map([[component.hub.id, null]]);
      for (let head = 0; head < queue.length && !parents.has(anchor.node.id); head += 1) {
        for (const neighborId of nodes.get(queue[head]).neighbors) {
          if (parents.has(neighborId)) continue;
          parents.set(neighborId, queue[head]);
          queue.push(neighborId);
        }
      }
      if (!parents.has(anchor.node.id)) continue;
      const ids = [];
      for (let id = anchor.node.id; id !== null; id = parents.get(id)) ids.push(id);
      const points = simplifyGridRoute(ids, nodes).map(id => nodes.get(id).point);
      routes.push(Object.freeze({
        id: `${face.id}:public-path:${componentIndex}:${anchor.roadId}`,
        roadId: anchor.roadId,
        width: pathWidth,
        hub: Object.freeze([...component.hub.point]),
        points: Object.freeze(points.map(point => Object.freeze([...point]))),
      }));
    }
  }
  if (routes.length < 2) return emptyPlan();

  const networkSegments = [];
  const landscapeSites = [];
  const landscapeCandidateNodes = [];
  const networkRoutes = [];
  if (networkRoot !== null) {
    const reachableGraphNodes = new Set([...networkComponentIdByNode]
      .filter(([, componentId]) => anchoredNetworkComponents.has(componentId)).map(([id]) => id));
    const routeEdges = new Set(), routeByLatticeEdge = new Map();
    const routeBetween = (startId, endId) => {
      const startPoint = networkGraphNodes.get(startId).point;
      const endPoint = networkGraphNodes.get(endId).point;
      const distance = (first, second) => Math.hypot(first[0] - second[0], first[1] - second[1]);
      const compare = (first, second) => first.f - second.f || first.g - second.g || first.id.localeCompare(second.id);
      const open = [];
      const push = item => {
        let index = open.push(item) - 1;
        while (index > 0) {
          const parent = Math.floor((index - 1) / 2);
          if (compare(open[parent], item) <= 0) break;
          open[index] = open[parent];
          index = parent;
        }
        open[index] = item;
      };
      const pop = () => {
        const first = open[0], last = open.pop();
        if (open.length) {
          let index = 0;
          while (true) {
            const left = index * 2 + 1, right = left + 1;
            if (left >= open.length) break;
            const child = right < open.length && compare(open[right], open[left]) < 0 ? right : left;
            if (compare(last, open[child]) <= 0) break;
            open[index] = open[child];
            index = child;
          }
          open[index] = last;
        }
        return first;
      };
      const parents = new Map([[startId, null]]), bestDistance = new Map([[startId, 0]]);
      push({ id: startId, g: 0, f: distance(startPoint, endPoint) });
      while (open.length) {
        const current = pop();
        if (current.g > bestDistance.get(current.id) + EPSILON) continue;
        if (current.id === endId) {
          const ids = [];
          for (let id = endId; id !== null; id = parents.get(id)) ids.push(id);
          ids.reverse();
          return simplifyGridRoute(ids, networkGraphNodes);
        }
        const currentPoint = networkGraphNodes.get(current.id).point;
        for (const neighborId of networkGraphNeighbors.get(current.id) ?? []) {
          const neighborPoint = networkGraphNodes.get(neighborId).point;
          const candidateDistance = current.g + distance(currentPoint, neighborPoint);
          if (candidateDistance >= (bestDistance.get(neighborId) ?? Infinity) - EPSILON) continue;
          bestDistance.set(neighborId, candidateDistance);
          parents.set(neighborId, current.id);
          push({ id: neighborId, g: candidateDistance, f: candidateDistance + distance(neighborPoint, endPoint) });
        }
      }
      return null;
    };
    const makeRoute = (start, end) => {
      if (!reachableGraphNodes.has(start.nodeId) || !reachableGraphNodes.has(end.nodeId)) return null;
      const [first, second] = [start.key, end.key].sort();
      const latticeEdge = `${first}|${second}`;
      if (start.nodeId === end.nodeId) {
        routeEdges.add(latticeEdge);
        routeByLatticeEdge.set(latticeEdge, { points: [networkGraphNodes.get(start.nodeId).point], nodeIds: [start.nodeId] });
        return [];
      }
      const nodeIds = routeBetween(start.nodeId, end.nodeId);
      if (!nodeIds) return null;
      const points = nodeIds.map(id => networkGraphNodes.get(id).point);
      routeEdges.add(latticeEdge);
      routeByLatticeEdge.set(latticeEdge, { points, nodeIds });
      return points;
    };
    const rootLatticeKey = '0:0';
    const rootedNetworkComponents = new Set(latticeRootComponentByKey.values());
    const waypointNodes = [...latticeNodes.values()].filter(node => reachableGraphNodes.has(node.nodeId)
      && rootedNetworkComponents.has(node.componentId));
    const latticeNeighbors = new Map(waypointNodes.map(node => [node.key, []]));
    const rootWaypoints = [...latticeRootComponentByKey.keys()]
      .map(key => latticeNodes.get(key)).filter(Boolean);
    const componentPhase = componentId => {
      let hash = 0;
      for (const character of face.id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
      for (const character of String(componentId)) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
      return hash / 0x100000000 * Math.PI * 2;
    };
    const chooseRing = (center, componentId, radiusX, radiusZ, phase, usedKeys) => {
      const componentNodes = waypointNodes.filter(node => node.componentId === componentId);
      const selectedRing = [];
      for (let index = 0; index < 8; index += 1) {
        const angle = phase + index * Math.PI / 4;
        const target = [center[0] + Math.cos(angle) * radiusX,
          center[1] + Math.sin(angle) * radiusZ];
        const candidate = componentNodes.map(node => ({
          node,
          distance: Math.hypot(node.point[0] - target[0], node.point[1] - target[1]),
        })).filter(item => !usedKeys.has(item.node.key))
          .sort((a, b) => a.distance - b.distance || a.node.key.localeCompare(b.node.key))[0];
        if (!candidate || candidate.distance > interiorSpacing * 2.4) continue;
        usedKeys.add(candidate.node.key);
        selectedRing.push(candidate.node);
      }
      if (selectedRing.length < 4) return [];
      for (let index = 0; index < selectedRing.length; index += 1) {
        makeRoute(selectedRing[index], selectedRing[(index + 1) % selectedRing.length]);
      }
      return selectedRing;
    };
    // Use linked promenade loops and a few radial connectors instead of a
    // rectangular lattice across every block. These garden paths follow the
    // actual clear walking area around buildings and road edges.
    for (const root of rootWaypoints) {
      const component = networkComponentStats.find(item => item.componentId === root.componentId);
      if (!component) continue;
      const bounds = component.bounds;
      const center = root.key === rootLatticeKey ? [...root.point] : [
        (bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2,
      ];
      const halfWidth = (bounds.maxX - bounds.minX) / 2;
      const halfDepth = (bounds.maxZ - bounds.minZ) / 2;
      const outerRadiusX = Math.max(interiorSpacing * 1.6, halfWidth * .76);
      const outerRadiusZ = Math.max(interiorSpacing * 1.6, halfDepth * .76);
      const phase = componentPhase(root.componentId);
      const usedKeys = new Set([root.key]);
      const innerRing = chooseRing(center, root.componentId,
        Math.max(interiorSpacing * .8, outerRadiusX * .48),
        Math.max(interiorSpacing * .8, outerRadiusZ * .48), phase + Math.PI / 8, usedKeys);
      const outerRing = chooseRing(center, root.componentId, outerRadiusX, outerRadiusZ, phase, usedKeys);
      for (const [index, node] of innerRing.entries()) if (index % 2 === 0) makeRoute(root, node);
      if (innerRing.length >= 4 && outerRing.length >= 4) {
        for (const [index, node] of innerRing.entries()) {
          const target = outerRing.reduce((best, candidate) => {
            const distance = Math.hypot(candidate.point[0] - node.point[0], candidate.point[1] - node.point[1]);
            return !best || distance < best.distance ? { candidate, distance } : best;
          }, null)?.candidate;
          if (target) makeRoute(node, target);
        }
      } else for (const [index, node] of outerRing.entries()) if (index % 2 === 0) makeRoute(root, node);

      // Add four small, offset garden loops through broad accessible pockets.
      // Each loop joins the existing promenade through one checked graph route,
      // giving large blocks more useful walks without drawing a rectangular grid.
      const componentWidth = bounds.maxX - bounds.minX;
      const componentDepth = bounds.maxZ - bounds.minZ;
      if (componentWidth > interiorSpacing * 2 && componentDepth > interiorSpacing * 2) {
        const pocketColumns = componentWidth >= componentDepth ? (componentWidth > 150 ? 3 : 2) : 1;
        const pocketRows = componentDepth > componentWidth ? (componentDepth > 150 ? 3 : 2) : 1;
        const cellWidth = componentWidth / pocketColumns;
        const cellDepth = componentDepth / pocketRows;
        for (let row = 0; row < pocketRows; row += 1) for (let column = 0; column < pocketColumns; column += 1) {
          const jitterX = Math.sin(phase + column * 1.7 + row * .83) * Math.min(4, cellWidth * .08);
          const jitterZ = Math.cos(phase * 1.13 + row * 1.9 + column * .67) * Math.min(4, cellDepth * .08);
          const pocketCenter = [bounds.minX + cellWidth * (column + .5) + jitterX,
            bounds.minZ + cellDepth * (row + .5) + jitterZ];
          const pocketRadiusX = Math.min(interiorSpacing * 1.65, cellWidth * .29);
          const pocketRadiusZ = Math.min(interiorSpacing * 1.65, cellDepth * .29);
          if (Math.min(pocketRadiusX, pocketRadiusZ) < interiorSpacing * .8) continue;
          const pocket = chooseRing(pocketCenter, root.componentId, pocketRadiusX, pocketRadiusZ,
            phase + (row * 2 + column) * Math.PI / 7, new Set([root.key]));
          if (pocket.length < 4) continue;
          for (let index = 0; index < pocket.length; index += 1) {
            makeRoute(pocket[index], pocket[(index + 1) % pocket.length]);
          }
          const promenadeJoin = pocket.reduce((nearest, node) => {
            const distance = Math.hypot(node.point[0] - root.point[0], node.point[1] - root.point[1]);
            return !nearest || distance < nearest.distance ? { node, distance } : nearest;
          }, null)?.node;
          if (promenadeJoin) makeRoute(root, promenadeJoin);
        }
      }

      // Reach opposing outer ends of the accessible courts with two continuous
      // promenade branches along the component's shorter axis. This divides
      // broad residuals without laying a repeated street grid over the garden.
      const componentWaypoints = waypointNodes.filter(node => node.componentId === root.componentId);
      const branchDirections = componentWidth <= componentDepth
        ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
      for (const [directionX, directionZ] of branchDirections) {
        const branch = componentWaypoints.map(node => ({
          node,
          projection: (node.point[0] - center[0]) * directionX + (node.point[1] - center[1]) * directionZ,
        })).sort((a, b) => b.projection - a.projection || a.node.key.localeCompare(b.node.key))[0]?.node;
        if (branch && branch.key !== root.key) makeRoute(root, branch);
      }
    }

    // Add a bounded irregular mesh between widely spaced promenade nodes.
    // Farthest-point selection keeps routes spread across large lawns, while
    // nearest-neighbor links form garden rooms without filling every parcel
    // with uniform paving. Every link still routes through the clearance-
    // checked walking graph above.
    const faceWidth = faceBounds.maxX - faceBounds.minX, faceDepth = faceBounds.maxZ - faceBounds.minZ;
    const faceAspectRatio = Math.max(faceWidth, faceDepth) / Math.max(1, Math.min(faceWidth, faceDepth));
    if (openArea >= 7_500 && faceAspectRatio <= 2.5) {
      const maxAdaptiveNodes = 128;
      const selectedNetworkNodes = [...rootWaypoints];
      const selectedKeys = new Set(selectedNetworkNodes.map(node => node.key));
      while (selectedNetworkNodes.length < Math.min(maxAdaptiveNodes, waypointNodes.length)) {
        let best = null;
        for (const node of waypointNodes) {
          if (selectedKeys.has(node.key)) continue;
          const nearestDistance = selectedNetworkNodes
            .filter(selected => selected.componentId === node.componentId)
            .reduce((minimum, selected) => Math.min(minimum,
              (node.point[0] - selected.point[0]) ** 2 + (node.point[1] - selected.point[1]) ** 2), Infinity);
          if (!Number.isFinite(nearestDistance)) continue;
          const tieRank = `${face.id}:${node.key}`;
          let rank = 2166136261;
          for (const character of tieRank) rank = Math.imul(rank ^ character.charCodeAt(0), 16777619) >>> 0;
          if (!best || nearestDistance > best.nearestDistance
              || (nearestDistance === best.nearestDistance && rank < best.rank)) best = { node, nearestDistance, rank };
        }
        if (!best) break;
        selectedNetworkNodes.push(best.node);
        selectedKeys.add(best.node.key);
      }
      const adaptiveEdges = new Map();
      for (const node of selectedNetworkNodes) {
        const nearby = selectedNetworkNodes.filter(candidate => candidate.componentId === node.componentId
          && candidate.key !== node.key).map(candidate => ({
          candidate,
          distance: Math.hypot(candidate.point[0] - node.point[0], candidate.point[1] - node.point[1]),
        })).filter(item => item.distance <= interiorSpacing * 1.7)
          .sort((a, b) => a.distance - b.distance || a.candidate.key.localeCompare(b.candidate.key));
        for (const { candidate } of nearby.slice(0, 2)) {
          const [first, second] = [node, candidate].sort((a, b) => a.key.localeCompare(b.key));
          const edge = `${first.key}|${second.key}`;
          if (routeEdges.has(edge) || adaptiveEdges.has(edge)) continue;
          let rank = 2166136261;
          for (const character of `${face.id}:${edge}`) rank = Math.imul(rank ^ character.charCodeAt(0), 16777619) >>> 0;
          adaptiveEdges.set(edge, { first, second, rank });
        }
      }
      const adaptiveEdgeBudget = Math.min(120, Math.max(24, Math.floor(selectedNetworkNodes.length * .75)));
      for (const { first, second } of [...adaptiveEdges.values()]
        .sort((a, b) => a.rank - b.rank || a.first.key.localeCompare(b.first.key))
        .slice(0, adaptiveEdgeBudget)) makeRoute(first, second);
    }

    for (const edge of routeEdges) {
      const [first, second] = edge.split('|');
      latticeNeighbors.get(first)?.push(second);
      latticeNeighbors.get(second)?.push(first);
    }
    const reachableLattice = new Set(rootWaypoints.map(node => node.key));
    const latticeQueue = [...reachableLattice];
    for (let head = 0; head < latticeQueue.length; head += 1) {
      for (const neighbor of latticeNeighbors.get(latticeQueue[head]) ?? []) {
        if (reachableLattice.has(neighbor)) continue;
        reachableLattice.add(neighbor);
        latticeQueue.push(neighbor);
      }
    }
    const segmentByKey = new Map();
    for (const [edge, route] of routeByLatticeEdge) {
      const [first, second] = edge.split('|');
      if (!reachableLattice.has(first) || !reachableLattice.has(second)) continue;
      networkRoutes.push(route.points);
      for (let index = 1; index < route.points.length; index += 1) {
        const [firstId, secondId] = [route.nodeIds[index - 1], route.nodeIds[index]].sort();
        const key = `${firstId}|${secondId}`;
        if (!segmentByKey.has(key)) segmentByKey.set(key, Object.freeze({
          a: Object.freeze([...route.points[index - 1]]),
          b: Object.freeze([...route.points[index]]),
          width: interiorPathWidth,
        }));
      }
    }
    for (const connection of secondaryNetworkRootConnections) {
      const nodeIds = routeBetween(connection.anchorNodeId, connection.rootNodeId);
      if (!nodeIds) continue;
      const points = nodeIds.map(id => networkGraphNodes.get(id).point);
      networkRoutes.push(points);
      for (let index = 1; index < nodeIds.length; index += 1) {
        const [firstId, secondId] = [nodeIds[index - 1], nodeIds[index]].sort();
        const key = `${firstId}|${secondId}`;
        if (!segmentByKey.has(key)) segmentByKey.set(key, Object.freeze({
          a: Object.freeze([...points[index - 1]]),
          b: Object.freeze([...points[index]]),
          width: interiorPathWidth,
        }));
      }
    }
    if (networkRootConnector) {
      networkRoutes.push(networkRootConnector);
      networkSegments.push(Object.freeze({
        a: networkRootConnector[0], b: networkRootConnector[1], width: interiorPathWidth,
      }));
    }
    networkSegments.push(...segmentByKey.values());
    const landscapeCandidateKeys = new Set();
    for (const node of networkGraphNodes.values()) {
      const componentId = networkComponentIdByNode.get(node.id);
      if (!reachableGraphNodes.has(node.id) || !rootedNetworkComponents.has(componentId)
          || node.ix % 2 !== 0 || node.iz % 2 !== 0) continue;
      const key = `${componentId}:${node.id}`;
      landscapeCandidateKeys.add(key);
      landscapeCandidateNodes.push({ key, componentId, nodeId: node.id, point: node.point });
    }
    for (const node of latticeNodes.values()) if (reachableGraphNodes.has(node.nodeId)
        && rootedNetworkComponents.has(node.componentId)) {
      const key = `${node.componentId}:${node.nodeId}`;
      if (landscapeCandidateKeys.has(key)) continue;
      landscapeCandidateKeys.add(key);
      landscapeCandidateNodes.push(node);
    }
  }
  for (const route of routes) for (let index = 1; index < route.points.length; index += 1) {
    networkSegments.push(Object.freeze({
      a: route.points[index - 1], b: route.points[index], width: route.width,
    }));
  }
  // The route graph is consumed by residual-bed planning and diagnostics. Keep
  // only edges whose matching rendered footprint survives the same clearance
  // checks as the surface mesh; a rejected mesh segment must not remain a
  // phantom walkable link in that graph.
  networkSegments.splice(0, networkSegments.length, ...networkSegments.filter(segment =>
    walkwayFootprintIsClear(walkwayRectangle(segment.a, segment.b, segment.width), containsFacePoint,
      parcelIndex, roads, clearance, obstacleIndex)));
  if (routes.length && networkSegments.length) {
    const pointKey = point => `${point[0].toFixed(2)}:${point[1].toFixed(2)}`;
    const neighbors = new Map();
    for (const segment of networkSegments) {
      const first = pointKey(segment.a), second = pointKey(segment.b);
      neighbors.set(first, [...(neighbors.get(first) ?? []), second]);
      neighbors.set(second, [...(neighbors.get(second) ?? []), first]);
    }
    const reachable = new Set(routes.map(route => pointKey(route.hub))), queue = [...reachable];
    for (let head = 0; head < queue.length; head += 1) {
      for (const next of neighbors.get(queue[head]) ?? []) {
        if (reachable.has(next)) continue;
        reachable.add(next);
        queue.push(next);
      }
    }
    networkSegments.splice(0, networkSegments.length,
      ...networkSegments.filter(segment => reachable.has(pointKey(segment.a)) && reachable.has(pointKey(segment.b))));
    for (let index = networkRoutes.length - 1; index >= 0; index -= 1) {
      if (!networkRoutes[index].every(point => reachable.has(pointKey(point)))) networkRoutes.splice(index, 1);
    }
  }
  if (landscapeCandidateNodes.length) {
    let faceSiteHash = 2166136261;
    for (const character of face.id) faceSiteHash = Math.imul(faceSiteHash ^ character.charCodeAt(0), 16777619) >>> 0;
    const candidates = landscapeCandidateNodes.map(node => {
      let rank = faceSiteHash;
      for (const character of node.key) rank = Math.imul(rank ^ character.charCodeAt(0), 16777619) >>> 0;
      return { point: node.point, rank, key: node.key };
    }).sort((a, b) => a.rank - b.rank || a.key.localeCompare(b.key));
    const distanceToSegment = (point, segment) => {
      const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
      const lengthSquared = dx * dx + dz * dz;
      const along = lengthSquared > EPSILON
        ? Math.max(0, Math.min(1, ((point[0] - segment.a[0]) * dx + (point[1] - segment.a[1]) * dz) / lengthSquared)) : 0;
      return Math.hypot(point[0] - segment.a[0] - dx * along, point[1] - segment.a[1] - dz * along);
    };
    const openArea = Math.max(0, face.area - (face.parcelFootprintAreaM2 ?? 0));
    const targetCount = Math.min(220, Math.max(8, Math.ceil(openArea / 240)));
    for (const [minimumPathDistance, minimumSiteSpacing] of [[5.2, 15], [4.2, 12.5], [3.2, 10], [2.4, 7.5]]) {
      for (const candidate of candidates) {
        if (landscapeSites.length >= targetCount) break;
        if (networkSegments.some(segment => distanceToSegment(candidate.point, segment)
            < minimumPathDistance + (segment.width ?? interiorPathWidth) / 2)) continue;
        if (landscapeSites.some(point => Math.hypot(point[0] - candidate.point[0], point[1] - candidate.point[1])
            < minimumSiteSpacing)) continue;
        landscapeSites.push(Object.freeze([...candidate.point]));
      }
      if (landscapeSites.length >= targetCount) break;
    }
  }

  const quadBySegment = new Map();
  const addPathGeometry = (points, width) => {
    const junctions = new Map();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      const junctionFootprint = walkwayRectangle(point, point, width);
      if (!walkwayFootprintIsClear(junctionFootprint, containsFacePoint,
        parcelIndex, roads, clearance, obstacleIndex)) continue;
      junctions.set(`${point[0].toFixed(2)}:${point[1].toFixed(2)}`,
        Object.freeze(upwardFacingWorldQuad(junctionFootprint).map(vertex => Object.freeze(vertex))));
      if (index === 0) continue;
      const previous = points[index - 1], [first, second] = [previous, point]
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const key = `${first[0].toFixed(2)}:${first[1].toFixed(2)}|${second[0].toFixed(2)}:${second[1].toFixed(2)}`;
      if (!quadBySegment.has(key)) quadBySegment.set(key, Object.freeze(upwardFacingWorldQuad(walkwayRectangle(previous, point, width))
        .map(vertex => Object.freeze(vertex))));
    }
    for (const [key, quad] of junctions) quadBySegment.set(`junction:${key}`, quad);
  };
  for (const route of routes) addPathGeometry(route.points, pathWidth);
  for (const route of networkRoutes) addPathGeometry(route, interiorPathWidth);
  const quads = Object.freeze([...quadBySegment.values()]);
  const plan = {
    routes: Object.freeze(routes),
    networkSegments: Object.freeze(networkSegments),
    landscapeSites: Object.freeze(landscapeSites),
    quads,
  };
  if (includeNetworkDiagnostics) plan.networkComponents = Object.freeze(networkComponentStats.map(component => Object.freeze({
    ...component,
    bounds: Object.freeze(component.bounds),
    anchors: Object.freeze(component.anchors.map(anchor => Object.freeze(anchor))),
  })));
  return Object.freeze(plan);
}

/** Plan deterministic paver tiles fully inside a public block and outside every road/sidewalk corridor. */
export function planUrbanPublicSurfaceTiles(face, {
  tileSize = 5,
  rotation = Math.PI / 4,
  sidewalkDepth = DEFAULT_SIDEWALK_DEPTH,
  clearance = 0.1,
  parcels = [],
} = {}) {
  if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length < face.polygon.length
      || !Number.isFinite(tileSize) || tileSize < 1 || !Number.isFinite(rotation)
      || !Number.isFinite(sidewalkDepth) || sidewalkDepth < 0 || !Number.isFinite(clearance) || clearance < 0
      || !Array.isArray(parcels) || parcels.some(parcel => !parcel || typeof parcel.hub !== 'string'
        || !Array.isArray(parcel.center) || parcel.center.length !== 2 || !parcel.center.every(Number.isFinite)
        || !Number.isFinite(parcel.width) || parcel.width <= 0
        || !Number.isFinite(parcel.depth) || parcel.depth <= 0)) {
    throw new TypeError('Public surface tiles need an aligned face and bounded layout options');
  }
  // A building-programmed face includes private yard and lot residuals. Those
  // areas need frontage or landscape treatment, not a blanket paver overlay.
  if (!['forecourt', 'ground-hardscape', 'civic', 'service'].includes(face.use)) return Object.freeze([]);
  const cosine = Math.cos(rotation), sine = Math.sin(rotation), [originX, originZ] = face.centroid;
  const localPolygon = face.polygon.map(([x, z]) => [
    cosine * (x - originX) + sine * (z - originZ),
    -sine * (x - originX) + cosine * (z - originZ),
  ]);
  const minU = Math.min(...localPolygon.map(([u]) => u)), maxU = Math.max(...localPolygon.map(([u]) => u));
  const minV = Math.min(...localPolygon.map(([, v]) => v)), maxV = Math.max(...localPolygon.map(([, v]) => v));
  const roads = face.boundarySegments.flatMap(segment => (segment.roads ?? []).map(road => ({
    a: segment.a, b: segment.b,
    minimumDistance: (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8)
      + (road.sidewalk ? sidewalkDepth : 0) + clearance,
  })));
  const parcelIndex = regionalParcelFootprintIndex(parcels, face.regionId);
  const half = tileSize / 2, tiles = [];
  for (let u = Math.floor(minU / tileSize) * tileSize + half; u <= maxU - half; u += tileSize) {
    for (let v = Math.floor(minV / tileSize) * tileSize + half; v <= maxV - half; v += tileSize) {
      const center = [originX + cosine * u - sine * v, originZ + sine * u + cosine * v];
      const footprint = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([du, dv]) => [
        center[0] + cosine * du - sine * dv,
        center[1] + sine * du + cosine * dv,
      ]);
      if (!footprint.every(point => pointInPolygon(point, face.polygon))) continue;
      const tileBounds = footprintBounds(footprint);
      if (parcelIndex.overlaps(footprint, tileBounds)) continue;
      let clear = true;
      for (const road of roads) {
        for (let edge = 0; edge < footprint.length; edge += 1) {
          if (segmentDistance(footprint[edge], footprint[(edge + 1) % footprint.length], road.a, road.b)
              < road.minimumDistance) { clear = false; break; }
        }
        if (!clear) break;
      }
      if (clear) tiles.push(Object.freeze(footprint.map(point => Object.freeze(point))));
    }
  }
  return Object.freeze(tiles);
}
