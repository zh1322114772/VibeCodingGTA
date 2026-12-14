import { DOWNTOWN_A13_LANDSCAPE_FACE_IDS, URBAN_A13_LANDSCAPE_FACE_IDS, MARQUEE_SQUARE_FACE_ID } from './urban-public-surface.mjs';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 128;
// Dense A13 faces reserve an explicit amenity budget after beds and shade
// trees so large public residuals do not leave all seating at one focal point.
const DENSE_A13_FEATURE_LIMIT = 300;
const DOWNTOWN_A13_LANDSCAPE_BED = Object.freeze({ width: 8.4, depth: 5.8 });
const NEON_MILE_A13_LANDSCAPE_BED = Object.freeze({ width: 5.2, depth: 3.8 });
const MARQUEE_PLANT_SCHEME = Object.freeze(['tree', 'tree', 'raisedBed']);
const MARQUEE_AMENITY_SCHEME = Object.freeze(['bench', 'lamp', 'bench', 'lamp', 'sculpture']);
const ROAD_CLEARANCE = .25;
const ACCESS_HALF_WIDTH = .8;
const ACCESS_CLEARANCE = .35;
const FOOTPRINT_MARGIN = .2;
const FEATURE_GAP = .45;
const LANTERN_FORECOURT_FACE_ID = 'urban-block-0d0eec0c';
const HARDSCAPE_DETAIL_FACES = new Set(['urban-block-16019e32']);
// These faces cover the captured Neon Mile views and Downtown's Market Avenue
// corridor, where large occupied-block residuals still read as vacant lots.
const DOWNTOWN_A13_LANDSCAPE_FACES = new Set(DOWNTOWN_A13_LANDSCAPE_FACE_IDS);
const DENSE_A13_LANDSCAPE_FACES = new Set(URBAN_A13_LANDSCAPE_FACE_IDS);
const FEATURE_SHAPES = Object.freeze({
  fountain: Object.freeze({ width: 3.2, depth: 3.2, height: .72 }),
  sculpture: Object.freeze({ width: 1.7, depth: 1.7, height: 2.4 }),
  raisedBed: Object.freeze({ width: 3.8, depth: 2.1, height: .65 }),
  landscapeBed: Object.freeze({ width: 6.8, depth: 4.8, height: .4 }),
  gardenIsland: Object.freeze({ width: 10.2, depth: 8.2, height: 6.8 }),
  flowerCluster: Object.freeze({ width: 1.8, depth: 1.8, height: .82 }),
  tree: Object.freeze({ width: 3.2, depth: 3.2, height: 4.2 }),
  bench: Object.freeze({ width: 2.1, depth: .85, height: .58 }),
  lamp: Object.freeze({ width: .65, depth: .65, height: 4.6 }),
});

function hash(text) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function cross(ax, az, bx, bz) { return ax * bz - az * bx; }

function pointOnSegment(point, a, b, epsilon = 1e-7) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < epsilon) return Math.hypot(point[0] - a[0], point[1] - a[1]) <= epsilon;
  const t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared;
  if (t < -epsilon || t > 1 + epsilon) return false;
  return Math.abs(cross(dx, dz, point[0] - a[0], point[1] - a[1])) <= epsilon * Math.sqrt(lengthSquared);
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

function createPolygonSpatialIndex(polygon, bandSize = 16) {
  const bounds = polygonBounds(polygon), edgeBands = new Map(), vertexBands = new Map();
  let maximumEdgeLength = 0;
  const edges = polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    maximumEdgeLength = Math.max(maximumEdgeLength, length);
    const edge = { index, a, b, bounds: segmentBounds(a, b), boundaryTolerance: 1e-7 * (length + 1) };
    const tolerance = Math.max(1e-7, length * 1e-7 + 1e-7);
    const minBand = Math.floor((Math.min(a[1], b[1]) - tolerance) / bandSize);
    const maxBand = Math.floor((Math.max(a[1], b[1]) + tolerance) / bandSize);
    for (let band = minBand; band <= maxBand; band += 1) {
      const entries = edgeBands.get(band) ?? [];
      entries.push(edge);
      edgeBands.set(band, entries);
    }
    return edge;
  });
  polygon.forEach((point, index) => {
    const band = Math.floor(point[1] / bandSize), entries = vertexBands.get(band) ?? [];
    entries.push({ point, index });
    vertexBands.set(band, entries);
  });
  const boundaryTolerance = Math.max(1e-7, maximumEdgeLength * 1e-7 + 1e-7);
  return {
    contains(point) {
      const [x, z] = point;
      if (x < bounds.minX - boundaryTolerance || x > bounds.maxX + boundaryTolerance
          || z < bounds.minZ - boundaryTolerance || z > bounds.maxZ + boundaryTolerance) return false;
      let inside = false;
      for (const edge of edgeBands.get(Math.floor(z / bandSize)) ?? []) {
        const { minX, maxX, minZ, maxZ } = edge.bounds;
        if (x >= minX - edge.boundaryTolerance && x <= maxX + edge.boundaryTolerance
            && z >= minZ - edge.boundaryTolerance && z <= maxZ + edge.boundaryTolerance
            && pointOnSegment(point, edge.a, edge.b)) return true;
        if ((edge.a[1] > z) !== (edge.b[1] > z)
            && x < (edge.b[0] - edge.a[0]) * (z - edge.a[1]) / (edge.b[1] - edge.a[1]) + edge.a[0]) inside = !inside;
      }
      return inside;
    },
    edgesInBounds(queryBounds) {
      const minBand = Math.floor((queryBounds.minZ - boundaryTolerance) / bandSize);
      const maxBand = Math.floor((queryBounds.maxZ + boundaryTolerance) / bandSize);
      const found = new Set();
      for (let band = minBand; band <= maxBand; band += 1) {
        for (const edge of edgeBands.get(band) ?? []) {
          if (!found.has(edge.index) && boundsOverlap(edge.bounds, queryBounds, boundaryTolerance)) found.add(edge.index);
        }
      }
      return [...found].sort((a, b) => a - b).map(index => edges[index]);
    },
    verticesInBounds(queryBounds) {
      const minBand = Math.floor(queryBounds.minZ / bandSize), maxBand = Math.floor(queryBounds.maxZ / bandSize);
      const found = [];
      for (let band = minBand; band <= maxBand; band += 1) {
        for (const vertex of vertexBands.get(band) ?? []) {
          if (vertex.point[0] >= queryBounds.minX && vertex.point[0] <= queryBounds.maxX
              && vertex.point[1] >= queryBounds.minZ && vertex.point[1] <= queryBounds.maxZ) found.push(vertex);
        }
      }
      return found.sort((a, b) => a.index - b.index).map(vertex => vertex.point);
    },
  };
}

function orientation(a, b, c) { return cross(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]); }

function segmentsIntersect(a, b, c, d) {
  const abC = orientation(a, b, c), abD = orientation(a, b, d);
  const cdA = orientation(c, d, a), cdB = orientation(c, d, b);
  if (abC * abD < -1e-10 && cdA * cdB < -1e-10) return true;
  return pointOnSegment(a, c, d) || pointOnSegment(b, c, d)
    || pointOnSegment(c, a, b) || pointOnSegment(d, a, b);
}

function pointInRectangle(point, rectangle) {
  const origin = rectangle[0], edgeX = [rectangle[1][0] - origin[0], rectangle[1][1] - origin[1]];
  const edgeZ = [rectangle[3][0] - origin[0], rectangle[3][1] - origin[1]];
  const relative = [point[0] - origin[0], point[1] - origin[1]];
  const x = (relative[0] * edgeX[0] + relative[1] * edgeX[1]) / (edgeX[0] ** 2 + edgeX[1] ** 2);
  const z = (relative[0] * edgeZ[0] + relative[1] * edgeZ[1]) / (edgeZ[0] ** 2 + edgeZ[1] ** 2);
  return x > 1e-7 && x < 1 - 1e-7 && z > 1e-7 && z < 1 - 1e-7;
}

function rectangleAt(x, z, width, depth, rotation) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const localX = sx * width / 2, localZ = sz * depth / 2;
    return [x + cosine * localX + sine * localZ, z - sine * localX + cosine * localZ];
  });
}

function footprintInsidePolygon(footprint, polygonIndex) {
  if (!footprint.every(point => polygonIndex.contains(point))) return false;
  // Corner containment plus boundary crossing/enclosed-vertex checks below
  // fully characterize a rectangle inside a simple polygon. Sampling each
  // footprint edge here repeated the same polygon lookups many times per site.
  const footprintBounds = polygonBounds(footprint);
  if (polygonIndex.verticesInBounds(footprintBounds).some(point => pointInRectangle(point, footprint))) return false;
  for (const { a, b } of polygonIndex.edgesInBounds(footprintBounds)) {
    for (let corner = 0; corner < footprint.length; corner += 1) {
      if (segmentsIntersect(a, b, footprint[corner], footprint[(corner + 1) % footprint.length])) return false;
    }
  }
  return true;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function candidatesNearPaths(candidates, pathIndex, maximumDistance = 12) {
  if (!pathIndex) return [];
  return candidates.filter(candidate => {
    const [x, z] = candidate.point;
    const nearbyPaths = pathIndex.query({
      minX: x - maximumDistance,
      maxX: x + maximumDistance,
      minZ: z - maximumDistance,
      maxZ: z + maximumDistance,
    });
    return nearbyPaths.some(path => pointSegmentDistance(candidate.point, path.a, path.b) <= maximumDistance);
  });
}

function collectPathsideAmenityCandidates(pathPlan, polygonIndex, faceId) {
  const candidatesByCell = new Map(), cellSize = 6, pathSpacing = 8;
  const segments = [
    ...(pathPlan?.networkSegments ?? []),
    ...(pathPlan?.routes ?? []).flatMap(route => route.points.slice(1).map((b, index) => ({
      a: route.points[index], b, width: route.width,
    }))),
  ];
  for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex += 1) {
    const segment = segments[segmentIndex], { a, b } = segment;
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < 5) continue;
    const nx = -dz / length, nz = dx / length;
    const rotation = Math.atan2(-dz, dx);
    const sampleCount = Math.max(1, Math.ceil(length / pathSpacing));
    for (let sample = 0; sample < sampleCount; sample += 1) {
      const along = (sample + .5) * length / sampleCount;
      for (const side of [-1, 1]) for (const setback of [2.6, 5.5]) {
        const offset = (Number.isFinite(segment.width) ? segment.width : ACCESS_HALF_WIDTH * 2) / 2 + setback;
        const point = [a[0] + dx / length * along + nx * offset * side,
          a[1] + dz / length * along + nz * offset * side];
        if (!polygonIndex.contains(point)) continue;
        const cell = `${Math.floor(point[0] / cellSize)}:${Math.floor(point[1] / cellSize)}`;
        const index = `pathside-${segmentIndex}-${sample}-${side}-${setback}`;
        const candidate = { point, index, rotation, pathside: true, rank: hash(`${faceId}:${index}`) };
        const previous = candidatesByCell.get(cell);
        if (!previous || candidate.rank < previous.rank) candidatesByCell.set(cell, candidate);
      }
    }
  }
  return [...candidatesByCell.values()].sort((a, b) => a.rank - b.rank || String(a.index).localeCompare(String(b.index)));
}

function preferPathsideCandidates(pathsideCandidates, nearbyCandidates, cellSize = 12) {
  const candidatesByCell = new Map();
  for (const candidate of [...pathsideCandidates, ...nearbyCandidates]) {
    const [x, z] = candidate.point, cell = `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
    const previous = candidatesByCell.get(cell);
    if (!previous || (candidate.pathside && !previous.pathside)) candidatesByCell.set(cell, candidate);
  }
  return [...candidatesByCell.values()];
}

function segmentDistance(a, b, c, d) {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

function polygonsOverlap(first, second) {
  for (let a = 0; a < first.length; a += 1) for (let b = 0; b < second.length; b += 1) {
    if (segmentsIntersect(first[a], first[(a + 1) % first.length], second[b], second[(b + 1) % second.length])) return true;
  }
  return pointInPolygon(first[0], second) || pointInPolygon(second[0], first);
}

function parcelFootprint(parcel) {
  const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
  const width = parcel.width ?? parcel.w, depth = parcel.depth ?? parcel.d;
  const rotation = Number.isFinite(parcel.rotation) ? parcel.rotation : 0;
  if (!center.every(Number.isFinite) || !Number.isFinite(width) || width <= 0
      || !Number.isFinite(depth) || depth <= 0) return null;
  const polygon = rectangleAt(center[0], center[1], width, depth, rotation);
  return { polygon, bounds: polygonBounds(polygon) };
}

function polygonBounds(polygon) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of polygon) {
    minX = Math.min(minX, x);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, minZ, maxX, maxZ };
}

function segmentBounds(a, b) {
  return {
    minX: Math.min(a[0], b[0]),
    minZ: Math.min(a[1], b[1]),
    maxX: Math.max(a[0], b[0]),
    maxZ: Math.max(a[1], b[1]),
  };
}

function polygonBoundsIndex(polygons, cellSize = 24) {
  const items = polygons.map(polygon => ({ polygon, bounds: polygonBounds(polygon) }));
  const cells = new Map();
  for (const [index, item] of items.entries()) {
    const minX = Math.floor(item.bounds.minX / cellSize), maxX = Math.floor(item.bounds.maxX / cellSize);
    const minZ = Math.floor(item.bounds.minZ / cellSize), maxZ = Math.floor(item.bounds.maxZ / cellSize);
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
          if (seen.has(index) || !boundsOverlap(bounds, items[index].bounds)) continue;
          seen.add(index);
          matches.push(items[index]);
        }
      }
      return matches;
    },
  };
}

function createMutablePolygonBoundsIndex(cellSize = 16) {
  const items = [], cells = new Map();
  return {
    add(item) {
      const index = items.push(item) - 1;
      const { bounds } = item;
      const minX = Math.floor(bounds.minX / cellSize), maxX = Math.floor(bounds.maxX / cellSize);
      const minZ = Math.floor(bounds.minZ / cellSize), maxZ = Math.floor(bounds.maxZ / cellSize);
      for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
        const key = `${x}:${z}`, bucket = cells.get(key) ?? [];
        bucket.push(index);
        cells.set(key, bucket);
      }
    },
    query(bounds) {
      const minX = Math.floor(bounds.minX / cellSize), maxX = Math.floor(bounds.maxX / cellSize);
      const minZ = Math.floor(bounds.minZ / cellSize), maxZ = Math.floor(bounds.maxZ / cellSize);
      const seen = new Set(), matches = [];
      for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
        for (const index of cells.get(`${x}:${z}`) ?? []) {
          if (seen.has(index) || !boundsOverlap(bounds, items[index].bounds)) continue;
          seen.add(index);
          matches.push(items[index]);
        }
      }
      return matches;
    },
  };
}

function pathSegmentBoundsIndex(paths, cellSize = 24) {
  const indexed = paths.map(path => {
    const padding = (Number.isFinite(path.width) ? path.width / 2 : ACCESS_HALF_WIDTH) + ACCESS_CLEARANCE;
    return {
      path,
      bounds: {
        minX: path.bounds.minX - padding, maxX: path.bounds.maxX + padding,
        minZ: path.bounds.minZ - padding, maxZ: path.bounds.maxZ + padding,
      },
    };
  });
  const cells = new Map();
  for (const [index, item] of indexed.entries()) {
    const minX = Math.floor(item.bounds.minX / cellSize), maxX = Math.floor(item.bounds.maxX / cellSize);
    const minZ = Math.floor(item.bounds.minZ / cellSize), maxZ = Math.floor(item.bounds.maxZ / cellSize);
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
          if (seen.has(index) || !boundsOverlap(bounds, indexed[index].bounds)) continue;
          seen.add(index);
          matches.push(indexed[index].path);
        }
      }
      return matches;
    },
  };
}

function boundsOverlap(first, second, clearance = 0) {
  return first.minX <= second.maxX + clearance && first.maxX >= second.minX - clearance
    && first.minZ <= second.maxZ + clearance && first.maxZ >= second.minZ - clearance;
}

function publicAccessPaths(face) {
  const accessPoints = face.plan?.accessPoints ?? [];
  return accessPoints.flatMap(access => {
    // Access points already include the road, sidewalk, and walk-up setback.
    const start = access.point;
    if (!start || start.length !== 2 || !start.every(Number.isFinite)) return [];
    const destination = face.centroid;
    const fits = end => {
      const dx = end[0] - start[0], dz = end[1] - start[1], length = Math.hypot(dx, dz);
      if (length < 1) return false;
      const nx = -dz / length * ACCESS_HALF_WIDTH, nz = dx / length * ACCESS_HALF_WIDTH;
      for (let step = 0; step <= 16; step += 1) {
        const t = step / 16, x = start[0] + dx * t, z = start[1] + dz * t;
        if (!pointInPolygon([x, z], face.polygon)
            || !pointInPolygon([x + nx, z + nz], face.polygon)
            || !pointInPolygon([x - nx, z - nz], face.polygon)) return false;
      }
      return true;
    };
    if (fits(destination)) return [{ a: start, b: destination, bounds: segmentBounds(start, destination) }];
    for (let step = 95; step >= 5; step -= 5) {
      const t = step / 100, candidate = [start[0] + (destination[0] - start[0]) * t,
        start[1] + (destination[1] - start[1]) * t];
      if (fits(candidate)) return [{ a: start, b: candidate, bounds: segmentBounds(start, candidate) }];
    }
    return [];
  });
}

function featureScheme(face) {
  if (face.program === 'civic-plaza' || face.use === 'civic') {
    return face.regionId === 'downtown'
      ? ['fountain', 'sculpture', 'bench', 'lamp', 'raisedBed', 'tree']
      : ['sculpture', 'raisedBed', 'bench', 'lamp', 'tree'];
  }
  if (face.program === 'forecourt' || face.use === 'forecourt') {
    return face.regionId === 'neon-mile'
      ? ['raisedBed', 'bench', 'lamp', 'sculpture', 'raisedBed']
      : ['raisedBed', 'bench', 'lamp', 'tree'];
  }
  return face.regionId === 'neon-mile'
    ? ['raisedBed', 'tree', 'bench', 'lamp', 'sculpture']
    : ['tree', 'raisedBed', 'bench', 'lamp', 'sculpture'];
}

function roadSegments(face) {
  return (face.boundarySegments ?? []).flatMap(segment => (segment.roads ?? []).map(road => ({
    a: segment.a, b: segment.b,
    bounds: segmentBounds(segment.a, segment.b),
    id: road.id,
    sidewalk: Boolean(road.sidewalk),
    minimumDistance: (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8) + ROAD_CLEARANCE,
  })));
}

function drivableRoadSegments(roadEdges, sidewalkClearance = 0) {
  return roadEdges.flatMap(road => {
    if (!road || road.bridge || !Array.isArray(road.points) || road.points.length < 2) return [];
    const minimumDistance = (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8)
      + ROAD_CLEARANCE + (road.sidewalk ? sidewalkClearance : 0);
    return road.points.slice(1).flatMap((b, index) => {
      const a = road.points[index];
      if (!Array.isArray(a) || !Array.isArray(b) || ![...a, ...b].every(Number.isFinite)) return [];
      return [{ a, b, bounds: segmentBounds(a, b), id: road.id, minimumDistance }];
    });
  });
}

function roadSegmentsNearFace(face, sharedRoadSegments, sidewalkClearance = 0) {
  const faceBounds = polygonBounds(face.polygon);
  const boundaryRoads = roadSegments(face).map(road => ({
    ...road,
    minimumDistance: road.minimumDistance + (road.sidewalk ? sidewalkClearance : 0),
  }));
  return [
    ...boundaryRoads,
    ...sharedRoadSegments.filter(road => boundsOverlap(faceBounds, road.bounds, road.minimumDistance)),
  ];
}

function clearanceRectangle(feature) {
  return rectangleAt(feature.position.x, feature.position.z,
    feature.width + 2 * (FOOTPRINT_MARGIN + FEATURE_GAP / 2),
    feature.depth + 2 * (FOOTPRINT_MARGIN + FEATURE_GAP / 2), feature.rotation);
}

function candidateIsClear(face, polygonIndex, feature, roads, parcels, pathIndex, pathQuadIndex, placedClearanceIndex) {
  const footprint = clearanceRectangle(feature);
  if (!footprintInsidePolygon(footprint, polygonIndex)) return false;
  const footprintBounds = polygonBounds(footprint);
  for (const road of roads) {
    if (!boundsOverlap(footprintBounds, road.bounds, road.minimumDistance)) continue;
    if (pointInPolygon(road.a, footprint) || pointInPolygon(road.b, footprint)) return false;
    for (let edge = 0; edge < footprint.length; edge += 1) {
      if (segmentDistance(footprint[edge], footprint[(edge + 1) % footprint.length], road.a, road.b) < road.minimumDistance) return false;
    }
  }
  for (const parcel of parcels) {
    if (boundsOverlap(footprintBounds, parcel.bounds) && polygonsOverlap(footprint, parcel.polygon)) return false;
  }
  for (const path of pathIndex.query(footprintBounds)) {
    const pathWidth = Number.isFinite(path.width) ? path.width : ACCESS_HALF_WIDTH * 2;
    const pathClearance = pathWidth / 2 + ACCESS_CLEARANCE;
    if (!boundsOverlap(footprintBounds, path.bounds, pathClearance)) continue;
    if (pointInPolygon(path.a, footprint) || pointInPolygon(path.b, footprint)) return false;
    for (let edge = 0; edge < footprint.length; edge += 1) {
      if (segmentDistance(footprint[edge], footprint[(edge + 1) % footprint.length], path.a, path.b)
          < pathClearance) return false;
    }
  }
  if (pathQuadIndex?.query(footprintBounds).some(path => polygonsOverlap(footprint, path.polygon))) return false;
  for (const previous of placedClearanceIndex.query(footprintBounds)) {
    // Multiple filling passes can revisit the same candidate. Keep the
    // terrain available for mixed planting, but never double a flower site.
    if (feature.kind === 'flowerCluster' && previous.kind === 'flowerCluster'
        && previous.feature.position.x === feature.position.x
        && previous.feature.position.z === feature.position.z) return false;
    // Ground-cover flowers have no collision volume and may layer with beds,
    // trees, or amenities without blocking their placement.
    if (!feature.blocksMovement || !previous.feature.blocksMovement) continue;
    const treeInsideBed = feature.kind === 'tree' && previous.kind === 'landscapeBed'
      && pointInPolygon([feature.position.x, feature.position.z], previous.feature.footprint);
    const bedAroundTree = feature.kind === 'landscapeBed' && previous.kind === 'tree'
      && pointInPolygon([previous.feature.position.x, previous.feature.position.z], feature.footprint);
    if (treeInsideBed || bedAroundTree) continue;
    if (polygonsOverlap(footprint, previous.footprint)) return false;
  }
  return true;
}

function featureCandidates(face, polygonIndex, { spacing = 3, jitter = 0 } = {}) {
  const xs = face.polygon.map(point => point[0]), zs = face.polygon.map(point => point[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  // The former 6 m grid could miss narrow residual faces between curved
  // streets. A 3 m interval stays bounded at the urban face area limit while
  // finding sidewalk-side pockets for small lights, beds, and benches.
  // This narrow hardscape remnant needs a finer search to find its small
  // residual pocket between road buffers and public access walks.
  const seed = hash(face.id), step = HARDSCAPE_DETAIL_FACES.has(face.id) ? .5 : spacing;
  const offsetX = (seed % 400) / 100, offsetZ = ((seed >>> 9) % 400) / 100;
  const candidates = [{ point: face.centroid, index: 0 }];
  for (let x = minX + offsetX; x <= maxX; x += step) for (let z = minZ + offsetZ; z <= maxZ; z += step) {
    const index = candidates.length;
    const rank = hash(`${face.id}:${index}:${x.toFixed(2)}:${z.toFixed(2)}`);
    const jitterX = jitter ? (((rank & 0xffff) / 0xffff) * 2 - 1) * jitter : 0;
    const jitterZ = jitter ? ((((rank >>> 16) & 0xffff) / 0xffff) * 2 - 1) * jitter : 0;
    const point = [x + jitterX, z + jitterZ];
    if (polygonIndex.contains(point)) candidates.push({ point, index, rank });
  }
  return candidates.map(candidate => {
    const [x, z] = candidate.point;
    return {
      ...candidate,
      distance: (x - face.centroid[0]) ** 2 + (z - face.centroid[1]) ** 2,
      rank: candidate.rank ?? hash(`${face.id}:${candidate.index}:${x.toFixed(2)}:${z.toFixed(2)}`),
    };
  }).sort((a, b) => a.distance - b.distance || a.rank - b.rank);
}

function spreadAcrossPublicFace(candidates, origin) {
  const remaining = new Set(candidates), nearestDistances = new Map(candidates.map(candidate => [candidate,
    (candidate.point[0] - origin[0]) ** 2 + (candidate.point[1] - origin[1]) ** 2])), distributed = [];
  while (remaining.size) {
    let best = null, bestDistance = -1;
    for (const candidate of remaining) {
      const nearestDistance = nearestDistances.get(candidate);
      if (nearestDistance > bestDistance || (nearestDistance === bestDistance && candidate.rank < best.rank)) {
        best = candidate;
        bestDistance = nearestDistance;
      }
    }
    remaining.delete(best);
    distributed.push(best);
    for (const candidate of remaining) {
      const distance = (candidate.point[0] - best.point[0]) ** 2 + (candidate.point[1] - best.point[1]) ** 2;
      if (distance < nearestDistances.get(candidate)) nearestDistances.set(candidate, distance);
    }
  }
  return distributed;
}

function spreadResidualCandidates(candidates, origin, faceId, alignToWorldGrid = false, roundRobin = false) {
  const cellSize = 12, cells = new Map();
  for (const candidate of candidates) {
    const cellX = Math.floor((candidate.point[0] - (alignToWorldGrid ? 0 : origin[0])) / cellSize);
    const cellZ = Math.floor((candidate.point[1] - (alignToWorldGrid ? 0 : origin[1])) / cellSize);
    const key = `${cellX}:${cellZ}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { rank: hash(`${faceId}:residual-cell:${key}`), candidates: [] };
      cells.set(key, cell);
    }
    cell.candidates.push(candidate);
  }
  const orderedCells = [...cells.values()].sort((a, b) => a.rank - b.rank);
  for (const cell of orderedCells) cell.candidates.sort((a, b) => a.rank - b.rank || a.index - b.index);
  if (!roundRobin) return orderedCells.flatMap(cell => cell.candidates);
  const distributed = [];
  const maxCandidatesPerCell = Math.max(0, ...orderedCells.map(cell => cell.candidates.length));
  // Visit one candidate from each spatial pocket before returning for a second
  // one, so a large face gains detail across its full footprint instead of
  // filling one corner first.
  for (let offset = 0; offset < maxCandidatesPerCell; offset += 1) {
    for (const cell of orderedCells) if (cell.candidates[offset]) distributed.push(cell.candidates[offset]);
  }
  return distributed;
}

function placeAcrossLeastOccupiedWorldCells(candidates, placed, faceId, maximumPlacements, place) {
  if (maximumPlacements <= 0 || candidates.length === 0) return 0;
  const occupancy = new Map(), cells = new Map();
  for (const feature of placed) {
    if (!feature?.position || !Number.isFinite(feature.position.x) || !Number.isFinite(feature.position.z)) continue;
    const key = `${Math.floor(feature.position.x / 12)}:${Math.floor(feature.position.z / 12)}`;
    occupancy.set(key, (occupancy.get(key) ?? 0) + 1);
  }
  candidates.forEach((candidate, index) => {
    if (!candidate || !Array.isArray(candidate.point) || !candidate.point.every(Number.isFinite)) return;
    const key = `${Math.floor(candidate.point[0] / 12)}:${Math.floor(candidate.point[1] / 12)}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { key, rank: hash(`${faceId}:world-cell:${key}`), candidates: [] };
      cells.set(key, cell);
    }
    const rank = Number.isFinite(candidate.rank) ? candidate.rank
      : hash(`${faceId}:world-candidate:${candidate.index ?? index}:${candidate.point[0]}:${candidate.point[1]}`);
    cell.candidates.push({ candidate, rank, index });
  });
  for (const cell of cells.values()) {
    cell.candidates.sort((a, b) => a.rank - b.rank || a.index - b.index);
    cell.nextCandidate = 0;
  }

  // Keep the original lowest-occupancy, then stable-rank ordering without
  // rescanning every cell or shifting candidate arrays on each attempt.
  const heap = [];
  const comesBefore = (first, second) => {
    const firstOccupancy = occupancy.get(first.key) ?? 0;
    const secondOccupancy = occupancy.get(second.key) ?? 0;
    return firstOccupancy < secondOccupancy
      || (firstOccupancy === secondOccupancy && first.rank < second.rank)
      || (firstOccupancy === secondOccupancy && first.rank === second.rank && first.order < second.order);
  };
  const push = cell => {
    let index = heap.push(cell) - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!comesBefore(heap[index], heap[parent])) break;
      [heap[index], heap[parent]] = [heap[parent], heap[index]];
      index = parent;
    }
  };
  const pop = () => {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let index = 0;
      while (true) {
        const left = index * 2 + 1, right = left + 1;
        let smallest = index;
        if (left < heap.length && comesBefore(heap[left], heap[smallest])) smallest = left;
        if (right < heap.length && comesBefore(heap[right], heap[smallest])) smallest = right;
        if (smallest === index) break;
        [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
        index = smallest;
      }
    }
    return first;
  };
  let order = 0;
  for (const cell of cells.values()) {
    cell.order = order++;
    if (cell.candidates.length) push(cell);
  }

  let placedCount = 0;
  while (placedCount < maximumPlacements && heap.length) {
    const nextCell = pop();
    const candidate = nextCell.candidates[nextCell.nextCandidate++].candidate;
    if (place(candidate)) {
      occupancy.set(nextCell.key, (occupancy.get(nextCell.key) ?? 0) + 1);
      placedCount += 1;
    }
    if (nextCell.nextCandidate < nextCell.candidates.length) push(nextCell);
  }
  return placedCount;
}

/** Plan deterministic, collision-checked public-space furnishings in world X/Z coordinates. */
export function planUrbanBlockFurnishings(faces, {
  parcels = [],
  roadEdges = [],
  excludedFaceIds = [],
  maxFeaturesPerFace = DEFAULT_LIMIT,
  includeOccupiedResiduals = false,
  residualAreaPerFeature = 360,
  groundHeightAt = () => 0,
  pathPlansByFace = new Map(),
  featureKinds = null,
  reservedFeaturesByFace = new Map(),
} = {}) {
  if (!Array.isArray(faces) || !Array.isArray(parcels) || !Array.isArray(roadEdges) || !Array.isArray(excludedFaceIds)
      || !excludedFaceIds.every(id => typeof id === 'string') || typeof groundHeightAt !== 'function'
      || !Number.isInteger(maxFeaturesPerFace) || maxFeaturesPerFace < 0 || maxFeaturesPerFace > MAX_LIMIT
      || typeof includeOccupiedResiduals !== 'boolean' || !Number.isFinite(residualAreaPerFeature) || residualAreaPerFeature < 1
      || !(pathPlansByFace instanceof Map) || !(reservedFeaturesByFace instanceof Map)
      || (featureKinds !== null && (!Array.isArray(featureKinds)
        || featureKinds.some(kind => typeof kind !== 'string' || !Object.hasOwn(FEATURE_SHAPES, kind))))) {
    throw new TypeError('Urban block furnishings need faces, parcel footprints, a height sampler, and a bounded feature limit');
  }
  const includedFeatureKinds = featureKinds === null ? null : new Set(featureKinds);
  const isFeatureKindEnabled = kind => includedFeatureKinds === null || includedFeatureKinds.has(kind);
  const excludedFaces = new Set(excludedFaceIds);
  const parcelFootprints = parcels.map(parcelFootprint).filter(Boolean);
  const sharedRoadSegments = drivableRoadSegments(roadEdges);
  const sharedSidewalkRoadSegments = drivableRoadSegments(roadEdges, 2.5);
  const features = [];
  for (const face of faces) {
    if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3 || !Array.isArray(face.centroid)
        || !Number.isFinite(face.area) || !face.id || !face.regionId) throw new TypeError('Urban furnishing faces need identity, polygon, centroid, and area');
    const hardscapeDetail = HARDSCAPE_DETAIL_FACES.has(face.id) && face.program === 'vacant-land';
    const residualOpenArea = Math.max(0, face.area - (face.parcelFootprintAreaM2 ?? 0));
    const occupiedResidual = includeOccupiedResiduals && face.parcelCount > 0
      && ['building', 'forecourt'].includes(face.program ?? face.use)
      && face.regionId !== 'port-azure'
      && residualOpenArea >= residualAreaPerFeature;
    const marqueeSquare = face.id === MARQUEE_SQUARE_FACE_ID && !occupiedResidual;
    const neonPublicResidual = occupiedResidual && face.regionId === 'neon-mile' && face.use === 'forecourt';
    const denseA13Landscape = DENSE_A13_LANDSCAPE_FACES.has(face.id)
      && ['downtown', 'neon-mile'].includes(face.regionId) && residualOpenArea >= 1_000;
    const urbanGardenResidual = occupiedResidual && ['downtown', 'neon-mile'].includes(face.regionId)
      && (face.program ?? face.use) === 'building' && residualOpenArea >= 4_000
      && !DENSE_A13_LANDSCAPE_FACES.has(face.id);
    const gardenResidual = denseA13Landscape || urbanGardenResidual;
    if (maxFeaturesPerFace === 0 || excludedFaces.has(face.id) || (face.parcelCount > 0 && !occupiedResidual)
        || (!hardscapeDetail && !occupiedResidual && !['park', 'civic-plaza', 'forecourt'].includes(face.program ?? face.use))) continue;
    const faceBounds = polygonBounds(face.polygon);
    const polygonIndex = createPolygonSpatialIndex(face.polygon);
    const faceParcels = parcelFootprints.filter(parcel => boundsOverlap(parcel.bounds, faceBounds)
      && polygonsOverlap(parcel.polygon, face.polygon));
    const roads = roadSegmentsNearFace(face, occupiedResidual || marqueeSquare ? sharedSidewalkRoadSegments : sharedRoadSegments,
      occupiedResidual || marqueeSquare ? 2.5 : 0);
    const pathPlan = pathPlansByFace.get(face.id);
    const pathQuadIndex = pathPlan?.networkSegments?.length
      ? polygonBoundsIndex(pathPlan.quads) : null;
    const plannedPaths = [
      ...(pathPlan?.routes?.flatMap(route => route.points.slice(1).map((point, index) => ({
        a: route.points[index],
        b: point,
        width: route.width,
        bounds: segmentBounds(route.points[index], point),
      }))) ?? []),
      ...(pathPlan?.networkSegments?.map(segment => ({
        ...segment,
        bounds: segmentBounds(segment.a, segment.b),
      })) ?? []),
    ];
    const paths = [...publicAccessPaths(face), ...plannedPaths];
    const pathIndex = pathSegmentBoundsIndex(paths);
    const renderedInteriorPathIndex = plannedPaths.length ? pathSegmentBoundsIndex(plannedPaths) : null;
    const candidates = featureCandidates(face, polygonIndex, occupiedResidual
      ? { spacing: DOWNTOWN_A13_LANDSCAPE_FACES.has(face.id) || face.id === 'urban-block-b2d25adf' ? 3
        : gardenResidual ? 4 : neonPublicResidual ? 6 : 9,
      jitter: gardenResidual && face.regionId === 'neon-mile' ? 1.25 : 2.25 }
      : {});
    if (face.id === MARQUEE_SQUARE_FACE_ID && !occupiedResidual) {
      candidates.splice(0, candidates.length, ...spreadAcrossPublicFace(candidates, face.centroid));
    }
    const minimumCount = marqueeSquare ? 48 : face.program === 'civic-plaza' ? 6 : face.program === 'forecourt' ? 5 : 3;
    const areaPerFeature = marqueeSquare ? 125 : face.program === 'civic-plaza' ? 300 : face.program === 'forecourt' ? 350 : 900;
    const downtownA13Landscape = denseA13Landscape && DOWNTOWN_A13_LANDSCAPE_FACES.has(face.id);
    const faceLimit = denseA13Landscape
      ? Math.min(DENSE_A13_FEATURE_LIMIT, Math.max(maxFeaturesPerFace, Math.ceil(residualOpenArea / 80)))
      : marqueeSquare || gardenResidual ? maxFeaturesPerFace
      : neonPublicResidual ? Math.min(maxFeaturesPerFace, 56) : Math.min(maxFeaturesPerFace, 32);
    const occupiedAreaPerFeature = downtownA13Landscape ? 125
      : denseA13Landscape ? 80 : urbanGardenResidual ? 200 : neonPublicResidual ? 240 : residualAreaPerFeature;
    const desiredCount = Math.min(faceLimit, hardscapeDetail
      ? 1 : occupiedResidual
        ? Math.max(1, Math.floor(residualOpenArea / occupiedAreaPerFeature))
        : Math.max(minimumCount, Math.floor(face.area / areaPerFeature)));
    const scheme = hardscapeDetail ? ['lamp'] : gardenResidual
      ? ['landscapeBed', 'tree', 'landscapeBed', 'bench', 'landscapeBed', 'tree', 'lamp']
      : occupiedResidual
        ? ['tree', 'raisedBed', 'tree', 'bench', 'lamp']
      : featureScheme(face), placed = [...(reservedFeaturesByFace.get(face.id) ?? [])];
    const spatialAspectRatio = Math.max(faceBounds.maxX - faceBounds.minX, faceBounds.maxZ - faceBounds.minZ)
      / Math.max(1, Math.min(faceBounds.maxX - faceBounds.minX, faceBounds.maxZ - faceBounds.minZ));
    const candidateSequence = occupiedResidual
      ? spreadResidualCandidates(candidates, face.centroid, face.id,
        denseA13Landscape && spatialAspectRatio > 2.5, denseA13Landscape)
      : candidates;
    const treeCandidates = denseA13Landscape && face.id === 'urban-block-b2d25adf'
      ? featureCandidates(face, polygonIndex, { spacing: 1, jitter: .25 }) : candidates;
    const treeCandidateSequence = treeCandidates === candidates ? candidateSequence
      : spreadResidualCandidates(treeCandidates, face.centroid, face.id, true, true);
    const flowerCoverageCandidates = denseA13Landscape && face.id === 'urban-block-b2d25adf'
      ? featureCandidates(face, polygonIndex, { spacing: 1, jitter: .25 }) : [];
    const pathsideAmenityCandidates = occupiedResidual
      ? collectPathsideAmenityCandidates(pathPlan, polygonIndex, face.id) : [];
    const nearbyAmenityCandidates = occupiedResidual ? candidatesNearPaths(candidates, pathIndex) : [];
    const amenityCandidateSequence = occupiedResidual
      ? spreadResidualCandidates(pathsideAmenityCandidates.length || nearbyAmenityCandidates.length
        ? preferPathsideCandidates(pathsideAmenityCandidates, nearbyAmenityCandidates,
          denseA13Landscape ? 6 : 12) : candidates,
        face.centroid, face.id,
        denseA13Landscape && spatialAspectRatio > 2.5, true)
      : candidates;
    const placedClearanceIndex = createMutablePolygonBoundsIndex();
    for (const feature of placed) {
      if (!feature || !Array.isArray(feature.footprint) || typeof feature.kind !== 'string') {
        throw new TypeError('Reserved urban furnishings need planned feature geometry');
      }
      const clearance = clearanceRectangle(feature);
      placedClearanceIndex.add({ footprint: clearance, bounds: polygonBounds(clearance),
        kind: feature.kind, feature });
    }
    const placedCounts = new Map();
    for (const feature of placed) placedCounts.set(feature.kind, (placedCounts.get(feature.kind) ?? 0) + 1);
    const countKind = kind => placedCounts.get(kind) ?? 0;
    const countAmenities = () => countKind('bench') + countKind('lamp') + countKind('sculpture');
    const placeFeature = (candidate, kind) => {
      if (!isFeatureKindEnabled(kind)) return false;
      const baseShape = kind === 'landscapeBed' && DOWNTOWN_A13_LANDSCAPE_FACES.has(face.id)
        ? { ...FEATURE_SHAPES[kind], ...DOWNTOWN_A13_LANDSCAPE_BED }
      : kind === 'landscapeBed' && gardenResidual && face.regionId === 'neon-mile'
          ? { ...FEATURE_SHAPES[kind], ...NEON_MILE_A13_LANDSCAPE_BED }
          : FEATURE_SHAPES[kind];
      const seed = hash(`${face.id}:${kind}:${placed.length}:${candidate.index}`);
      const bedShapeVariant = [
        [1, 1], [1.18, 1], [1, 1.28], [1.55, 1.2],
      ][seed % 4];
      const variedA13Bed = kind === 'landscapeBed' && denseA13Landscape
        && face.id !== LANTERN_FORECOURT_FACE_ID;
      const shape = variedA13Bed
        ? { ...baseShape, width: baseShape.width * bedShapeVariant[0], depth: baseShape.depth * bedShapeVariant[1] }
        : baseShape;
      const pathAlignedRotation = kind === 'landscapeBed' && denseA13Landscape
        ? -(pathPlan?.landscapeRotation ?? 0) : 0;
      const rotation = Number.isFinite(candidate.rotation)
        ? candidate.rotation : (seed % 4) * Math.PI / 2 + pathAlignedRotation;
      const [x, z] = candidate.point;
      const shapes = shape.width === baseShape.width && shape.depth === baseShape.depth
        ? [shape] : [shape, baseShape];
      for (const candidateShape of shapes) {
        const feature = {
          id: `${face.id}:furnishing:${placed.length}:${kind}`,
          seed,
          kind,
          blocksMovement: kind !== 'flowerCluster',
          district: face.regionId,
          material: `${face.regionId}-${kind}`,
          // Candidate rejection only needs the horizontal coordinates. Sample
          // terrain once a shape is known to be placeable.
          position: { x, y: 0, z },
          rotation,
          width: candidateShape.width,
          depth: candidateShape.depth,
          height: candidateShape.height,
          footprint: rectangleAt(x, z, candidateShape.width, candidateShape.depth, rotation),
        };
        if (['bench', 'lamp', 'sculpture'].includes(kind) && renderedInteriorPathIndex
            && !renderedInteriorPathIndex.query({ minX: x - 12, maxX: x + 12, minZ: z - 12, maxZ: z + 12 }).some(segment =>
              pointSegmentDistance([x, z], segment.a, segment.b) <= 12)) continue;
        if (!candidateIsClear(face, polygonIndex, feature, roads, faceParcels,
          pathIndex, pathQuadIndex, placedClearanceIndex)) continue;
        feature.position = Object.freeze({ x, y: groundHeightAt(x, z), z });
        feature.footprint = Object.freeze(feature.footprint.map(point => Object.freeze(point)));
        placed.push(Object.freeze(feature));
        placedCounts.set(kind, countKind(kind) + 1);
        const clearance = clearanceRectangle(feature);
        placedClearanceIndex.add({ footprint: clearance, bounds: polygonBounds(clearance),
          kind: feature.kind, feature });
        return true;
      }
      return false;
    };
    const placeFromScheme = (candidate, activeScheme, startIndex = 0) => {
      const firstKindIndex = startIndex % activeScheme.length;
      const candidateKinds = [...activeScheme.slice(firstKindIndex), ...activeScheme.slice(0, firstKindIndex)];
      for (const kind of candidateKinds) {
        if (placeFeature(candidate, kind)) return true;
      }
      return false;
    };
    if (gardenResidual) {
      if (face.id === LANTERN_FORECOURT_FACE_ID && isFeatureKindEnabled('gardenIsland')) {
        const gardenIslandTarget = 14;
        for (const candidate of candidateSequence) {
          if (countKind('gardenIsland') >= gardenIslandTarget) break;
          placeFeature(candidate, 'gardenIsland');
        }
      }
      const amenityScheme = ['bench', 'lamp', 'bench', 'lamp', 'sculpture'];
      const amenityTarget = denseA13Landscape
        ? Math.min(64, Math.max(24, Math.ceil(residualOpenArea / 450)))
        : desiredCount;
      const fillAmenities = () => {
        if (!amenityScheme.some(isFeatureKindEnabled)) return;
        const existingAmenities = countAmenities();
        const remainingFeatureSlots = desiredCount - placed.length + countKind('flowerCluster');
        const remainingAmenities = Math.max(0, Math.min(remainingFeatureSlots, amenityTarget - existingAmenities));
        if (face.id === 'urban-block-b2d25adf') {
          placeAcrossLeastOccupiedWorldCells(amenityCandidateSequence, placed, face.id, remainingAmenities,
            candidate => placeFromScheme(candidate, amenityScheme, placed.length));
        } else for (const candidate of amenityCandidateSequence) {
          if (placed.length - countKind('flowerCluster') >= desiredCount
              || countAmenities() >= amenityTarget) break;
          placeFromScheme(candidate, amenityScheme, placed.length);
        }
      };
      // Claim path-side furnishing sites before planted beds and shade trees
      // occupy them. The final path network already leaves these offsets clear.
      if (denseA13Landscape && face.id !== 'urban-block-b2d25adf') fillAmenities();
      const treeTarget = denseA13Landscape
        ? Math.min(64, Math.max(8, Math.ceil(residualOpenArea / 260)))
        : urbanGardenResidual
        ? Math.min(44, Math.max(8, Math.ceil(residualOpenArea / 650)))
        : face.id === LANTERN_FORECOURT_FACE_ID
        ? Math.min(32, Math.max(10, Math.floor(residualOpenArea / 700)))
        : Math.min(40, Math.max(6, Math.floor(residualOpenArea / 350)));
      if (face.id === 'urban-block-b2d25adf' && isFeatureKindEnabled('tree')) {
        const existingTrees = countKind('tree');
        placeAcrossLeastOccupiedWorldCells(treeCandidateSequence, placed, face.id,
          treeTarget - existingTrees, candidate => placeFeature(candidate, 'tree'));
        fillAmenities();
      }
      const denseA13BedArea = DOWNTOWN_A13_LANDSCAPE_FACES.has(face.id)
        ? DOWNTOWN_A13_LANDSCAPE_BED.width * DOWNTOWN_A13_LANDSCAPE_BED.depth
        : NEON_MILE_A13_LANDSCAPE_BED.width * NEON_MILE_A13_LANDSCAPE_BED.depth;
      const landscapeBedTarget = denseA13Landscape
        ? DOWNTOWN_A13_LANDSCAPE_FACES.has(face.id)
          // Market Avenue's broad residuals need enough planted mass to read
          // as designed garden rooms rather than vacant turf between paths.
          ? Math.min(DENSE_A13_FEATURE_LIMIT, Math.max(12, Math.ceil(residualOpenArea * .18 / denseA13BedArea)))
          : Math.min(128, Math.max(24, Math.ceil(residualOpenArea * .10 / denseA13BedArea)))
        : urbanGardenResidual
        ? Math.min(64, Math.max(10, Math.ceil(residualOpenArea * .07 / (6.8 * 4.8))))
        : face.id === LANTERN_FORECOURT_FACE_ID
        ? Math.min(64, Math.max(28, Math.ceil(residualOpenArea * .1 / (6.8 * 4.8))))
        : DOWNTOWN_A13_LANDSCAPE_FACES.has(face.id)
          ? Math.min(DENSE_A13_FEATURE_LIMIT, Math.max(12, Math.floor(residualOpenArea / 225)))
          : Math.min(96, Math.max(12, Math.ceil(residualOpenArea * .1 / (6.8 * 4.8))));
      const landscapeSiteCandidates = denseA13Landscape
        ? (pathPlan?.landscapeSites ?? []).map((point, index) => ({
          point,
          index: `garden-cell-${index}`,
          rank: hash(`${face.id}:garden-cell:${index}`),
        }))
        : [];
      if (isFeatureKindEnabled('landscapeBed')) {
        const existingBeds = countKind('landscapeBed');
        const bedCandidates = [...landscapeSiteCandidates, ...candidateSequence];
        if (face.id === 'urban-block-b2d25adf') {
          placeAcrossLeastOccupiedWorldCells(bedCandidates, placed,
            face.id, landscapeBedTarget - existingBeds, candidate => placeFeature(candidate, 'landscapeBed'));
        } else for (const candidate of bedCandidates) {
          if (countKind('landscapeBed') >= landscapeBedTarget) break;
          placeFeature(candidate, 'landscapeBed');
        }
      }
      if (isFeatureKindEnabled('tree')) {
        const existingTrees = countKind('tree');
        if (face.id === 'urban-block-b2d25adf') {
          placeAcrossLeastOccupiedWorldCells(treeCandidateSequence, placed,
            face.id, treeTarget - existingTrees, candidate => placeFeature(candidate, 'tree'));
        } else for (const candidate of treeCandidateSequence) {
          if (countKind('tree') >= treeTarget) break;
          placeFeature(candidate, 'tree');
        }
      }
      if (denseA13Landscape && isFeatureKindEnabled('tree')) {
        const plantedCanopySites = placed.filter(feature => feature.kind === 'landscapeBed')
          .map((bed, index) => ({ point: [bed.position.x, bed.position.z], index: `bed-canopy-${index}` }));
        for (const candidate of plantedCanopySites) {
          if (countKind('tree') >= treeTarget) break;
          placeFeature(candidate, 'tree');
        }
      }
      const flowerClusterTarget = gardenResidual
        ? Math.min(160, Math.ceil(residualOpenArea / 150))
        : Math.min(900, Math.ceil(residualOpenArea / 18));
      const fillFlowerClusters = (target = flowerClusterTarget) => {
        let flowerClusters = countKind('flowerCluster');
        // Spread pollinator clusters through the open lawn before layering
        // additional blossoms into the planted beds.
        const bedSites = placed.filter(feature => feature.kind === 'landscapeBed')
          .flatMap((bed, index) => {
            const cosine = Math.cos(bed.rotation), sine = Math.sin(bed.rotation);
            return [[0, 0], [-.28, .24], [.28, -.24], [-.28, -.24], [.28, .24]].map(([u, v], offset) => ({
              point: [bed.position.x + cosine * bed.width * u + sine * bed.depth * v,
                bed.position.z - sine * bed.width * u + cosine * bed.depth * v],
              index: `bed-bloom-${index}-${offset}`,
              bedIndex: index,
            }));
          });
        const remainingFlowers = Math.max(0, target - flowerClusters);
        const flowerCandidates = [...landscapeSiteCandidates, ...flowerCoverageCandidates,
          ...candidateSequence, ...bedSites];
        if (denseA13Landscape) {
          // Layer paired blossoms into dispersed beds first. Then place the
          // remaining clusters in low-occupancy lawn cells so flowers do not
          // gather in one patch or end up as isolated dots across the block.
          const bedLayerTarget = Math.ceil(remainingFlowers * .6);
          const beds = placed.filter(feature => feature.kind === 'landscapeBed');
          const sitesByBed = new Map();
          for (const candidate of bedSites) {
            const sites = sitesByBed.get(candidate.bedIndex) ?? [];
            sites.push(candidate);
            sitesByBed.set(candidate.bedIndex, sites);
          }
          let layeredFlowersPlaced = 0;
          const orderedBeds = [...sitesByBed.keys()].sort((first, second) =>
            hash(`${face.id}:flowering-bed:${first}`) - hash(`${face.id}:flowering-bed:${second}`) || first - second);
          for (const bedIndex of orderedBeds) {
            if (layeredFlowersPlaced >= bedLayerTarget) break;
            const bed = beds[bedIndex];
            if (!bed) continue;
            let flowersInBed = placed.filter(feature => feature.kind === 'flowerCluster'
              && pointInPolygon([feature.position.x, feature.position.z], bed.footprint)).length;
            for (const candidate of sitesByBed.get(bedIndex)) {
              if (flowersInBed >= 2 || layeredFlowersPlaced >= bedLayerTarget) break;
              if (placeFeature(candidate, 'flowerCluster')) {
                flowersInBed += 1;
                layeredFlowersPlaced += 1;
              }
            }
          }
          const flowersAfterBedLayer = countKind('flowerCluster');
          placeAcrossLeastOccupiedWorldCells([...landscapeSiteCandidates, ...flowerCoverageCandidates,
            ...candidateSequence], placed, face.id,
          Math.max(0, target - flowersAfterBedLayer), candidate => placeFeature(candidate, 'flowerCluster'));
        } else if (face.id === 'urban-block-b2d25adf') {
          placeAcrossLeastOccupiedWorldCells(flowerCandidates, placed,
            face.id, remainingFlowers, candidate => placeFeature(candidate, 'flowerCluster'));
        } else {
          for (const candidate of candidateSequence) {
            if (flowerClusters >= target) break;
            if (placeFeature(candidate, 'flowerCluster')) flowerClusters += 1;
          }
          for (const candidate of bedSites) {
            if (flowerClusters >= target) break;
            if (placeFeature(candidate, 'flowerCluster')) flowerClusters += 1;
          }
        }
      };
      if (isFeatureKindEnabled('flowerCluster') && gardenResidual) fillFlowerClusters(Math.min(flowerClusterTarget, 8));
      if (!denseA13Landscape) fillAmenities();
      if (isFeatureKindEnabled('flowerCluster') && (gardenResidual || pathPlan?.networkSegments?.length)) fillFlowerClusters();
    } else if (marqueeSquare) {
      const plantLimit = Math.min(30, desiredCount);
      for (const candidate of candidateSequence) {
        if (placed.length >= plantLimit) break;
        placeFromScheme(candidate, MARQUEE_PLANT_SCHEME, placed.length);
      }
      const amenityStart = Math.min(plantLimit, placed.length);
      for (const candidate of candidateSequence) {
        if (placed.length >= desiredCount) break;
        placeFromScheme(candidate, MARQUEE_AMENITY_SCHEME, placed.length - amenityStart);
      }
    } else {
      for (const candidate of candidateSequence) {
        if (placed.length >= desiredCount) break;
        placeFromScheme(candidate, scheme, placed.length);
      }
    }
    features.push(...placed);
  }
  return Object.freeze(features);
}
