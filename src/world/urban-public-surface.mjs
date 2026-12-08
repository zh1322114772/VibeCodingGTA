const DEFAULT_SIDEWALK_DEPTH = 2.5;
const EPSILON = 1e-8;
export const MARQUEE_SQUARE_FACE_ID = 'urban-block-1cbeeaab';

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
    for (let band = minBand; band <= maxBand; band += 1) {
      const edges = bands.get(band) ?? [];
      edges.push([a, b]);
      bands.set(band, edges);
    }
  }
  return point => {
    const [x, z] = point;
    if (x < bounds.minX - tolerance || x > bounds.maxX + tolerance
        || z < bounds.minZ - tolerance || z > bounds.maxZ + tolerance) return false;
    let inside = false;
    for (const [a, b] of bands.get(Math.floor(z / bandSize)) ?? []) {
      if (pointOnSegment(point, a, b)) return true;
      if ((a[1] > z) !== (b[1] > z)
          && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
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
  return {
    minX: Math.min(...polygon.map(point => point[0])),
    maxX: Math.max(...polygon.map(point => point[0])),
    minZ: Math.min(...polygon.map(point => point[1])),
    maxZ: Math.max(...polygon.map(point => point[1])),
  };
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

function walkwayFootprintIsClear(footprint, containsFacePoint, parcelIndex, roads, clearance) {
  if (!footprint.every(containsFacePoint)) return false;
  const bounds = footprintBounds(footprint);
  if (parcelIndex.query(bounds).some(parcel => footprintsOverlap(footprint, parcel.polygon))) return false;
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
} = {}) {
  if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length < face.polygon.length
      || !Number.isFinite(gridStep) || gridStep < 1.5 || !Number.isFinite(pathWidth) || pathWidth < 1.5
      || !Number.isFinite(clearance) || clearance < 0 || !Array.isArray(parcels)
      || parcels.some(parcel => !parcel || typeof parcel.hub !== 'string'
        || !Array.isArray(parcel.center) || parcel.center.length !== 2 || !parcel.center.every(Number.isFinite)
        || !Number.isFinite(parcel.width) || parcel.width <= 0
        || !Number.isFinite(parcel.depth) || parcel.depth <= 0)) {
    throw new TypeError('Public access paths need an aligned face and bounded layout options');
  }
  const emptyPlan = () => Object.freeze({ routes: Object.freeze([]), quads: Object.freeze([]) });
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
  }).filter(component => component.anchors.length >= 2 && component.hub)
    .sort((a, b) => b.anchors.length - a.anchors.length || b.members.length - a.members.length
      || Math.hypot(a.hub.point[0] - face.centroid[0], a.hub.point[1] - face.centroid[1])
      - Math.hypot(b.hub.point[0] - face.centroid[0], b.hub.point[1] - face.centroid[1]));
  const selected = componentPlans[0];
  if (!selected) return emptyPlan();

  const routes = [];
  for (const anchor of selected.anchors) {
    const queue = [selected.hub.id], parents = new Map([[selected.hub.id, null]]);
    for (let head = 0; head < queue.length && !parents.has(anchor.node.id); head += 1) {
      for (const neighborId of nodes.get(queue[head]).neighbors) {
        if (parents.has(neighborId)) continue;
        parents.set(neighborId, queue[head]);
        queue.push(neighborId);
      }
    }
    if (!parents.has(anchor.node.id)) continue;
    const points = [];
    for (let id = anchor.node.id; id !== null; id = parents.get(id)) points.push(nodes.get(id).point);
    routes.push(Object.freeze({
      id: `${face.id}:public-path:${anchor.roadId}`,
      roadId: anchor.roadId,
      width: pathWidth,
      hub: Object.freeze([...selected.hub.point]),
      points: Object.freeze(points.map(point => Object.freeze([...point]))),
    }));
  }
  if (routes.length < 2) return emptyPlan();

  const quadBySegment = new Map();
  for (const route of routes) {
    const junctions = new Map();
    for (let index = 0; index < route.points.length; index += 1) {
      const point = route.points[index];
      junctions.set(`${point[0].toFixed(2)}:${point[1].toFixed(2)}`,
        Object.freeze([[point[0] - pathWidth / 2, point[1] - pathWidth / 2],
          [point[0] + pathWidth / 2, point[1] - pathWidth / 2],
          [point[0] + pathWidth / 2, point[1] + pathWidth / 2],
          [point[0] - pathWidth / 2, point[1] + pathWidth / 2]].map(vertex => Object.freeze(vertex))));
      if (index === 0) continue;
      const previous = route.points[index - 1], [first, second] = [previous, point]
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const key = `${first[0].toFixed(2)}:${first[1].toFixed(2)}|${second[0].toFixed(2)}:${second[1].toFixed(2)}`;
      if (!quadBySegment.has(key)) quadBySegment.set(key, Object.freeze(walkwayRectangle(previous, point, pathWidth)
        .map(vertex => Object.freeze(vertex))));
    }
    for (const [key, quad] of junctions) quadBySegment.set(`junction:${key}`, quad);
  }
  const quads = Object.freeze([...quadBySegment.values()]);
  return Object.freeze({ routes: Object.freeze(routes), quads });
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
      if (parcelIndex.query(tileBounds).some(parcel => footprintsOverlap(footprint, parcel.polygon))) continue;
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
