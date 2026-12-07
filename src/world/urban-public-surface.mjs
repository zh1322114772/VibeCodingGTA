const DEFAULT_SIDEWALK_DEPTH = 1.8;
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

/** Move a street-side plaza entrance to the clear inner edge of its sidewalk. */
export function insetUrbanPublicAccessStart(face, access, { sidewalkDepth = DEFAULT_SIDEWALK_DEPTH } = {}) {
  if (!face?.plan?.accessPoints?.includes(access) || !Array.isArray(access.point)
      || !Array.isArray(face.centroid) || !Number.isFinite(sidewalkDepth) || sidewalkDepth < 0) return null;
  const road = (face.boundarySegments ?? []).flatMap(segment => segment.roads ?? [])
    .find(candidate => candidate.id === access.roadId);
  const inset = road ? (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8)
    + (road.sidewalk ? sidewalkDepth : 0) : 0;
  const dx = face.centroid[0] - access.point[0], dz = face.centroid[1] - access.point[1];
  const length = Math.hypot(dx, dz);
  if (length < EPSILON) return null;
  return Object.freeze([access.point[0] + dx / length * inset, access.point[1] + dz / length * inset]);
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

/** Plan deterministic paver tiles fully inside a public block and outside every road/sidewalk corridor. */
export function planUrbanPublicSurfaceTiles(face, {
  tileSize = 5,
  rotation = Math.PI / 4,
  sidewalkDepth = DEFAULT_SIDEWALK_DEPTH,
  clearance = 0.1,
} = {}) {
  if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3
      || !Array.isArray(face.boundarySegments) || face.boundarySegments.length !== face.polygon.length
      || !Number.isFinite(tileSize) || tileSize < 1 || !Number.isFinite(rotation)
      || !Number.isFinite(sidewalkDepth) || sidewalkDepth < 0 || !Number.isFinite(clearance) || clearance < 0) {
    throw new TypeError('Public surface tiles need an aligned face and bounded layout options');
  }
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
  const half = tileSize / 2, tiles = [];
  for (let u = Math.floor(minU / tileSize) * tileSize + half; u <= maxU - half; u += tileSize) {
    for (let v = Math.floor(minV / tileSize) * tileSize + half; v <= maxV - half; v += tileSize) {
      const center = [originX + cosine * u - sine * v, originZ + sine * u + cosine * v];
      const footprint = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([du, dv]) => [
        center[0] + cosine * du - sine * dv,
        center[1] + sine * du + cosine * dv,
      ]);
      if (!footprint.every(point => pointInPolygon(point, face.polygon))) continue;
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

export const DEFAULT_URBAN_SIDEWALK_DEPTH = DEFAULT_SIDEWALK_DEPTH;
