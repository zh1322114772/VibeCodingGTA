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
  const faceBounds = footprintBounds(face.polygon);
  const faceParcels = parcels.filter(parcel => parcel.hub === face.regionId).map(parcelFootprint)
    .filter(parcel => boundsOverlap(faceBounds, parcel.bounds));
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
      if (faceParcels.some(parcel => boundsOverlap(tileBounds, parcel.bounds)
          && footprintsOverlap(footprint, parcel.polygon))) continue;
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
