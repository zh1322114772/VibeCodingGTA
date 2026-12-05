const CONTAINER = Object.freeze({ widthM: 2.44, heightM: 2.59, shortLengthM: 6.06, longLengthM: 12.19 });
const CONTAINER_PAINTS = Object.freeze(['#53666f', '#65724f', '#936348', '#b19b68', '#465760', '#8b4f3f']);
const ROAD_MARGIN_M = .6;
const PARCEL_GAP_M = .6;
const ACCESS_LANE_HALF_WIDTH_M = 3.25;

const YARD_FEATURES = Object.freeze({
  gantryCrane: Object.freeze({ widthM: 11, depthM: 4.5, heightM: 10.5 }),
  loadingCanopy: Object.freeze({ widthM: 8, depthM: 5.5, heightM: 4.2 }),
  serviceTank: Object.freeze({ widthM: 3.5, depthM: 3.5, heightM: 4.5 }),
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

function pointOnSegment(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < 1e-12) return Math.hypot(point[0] - a[0], point[1] - a[1]) < 1e-7;
  const t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared;
  return t >= -1e-8 && t <= 1 + 1e-8
    && Math.abs(cross(dx, dz, point[0] - a[0], point[1] - a[1])) < 1e-7 * Math.sqrt(lengthSquared);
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

function orient(a, b, c) { return cross(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]); }

function segmentsIntersect(a, b, c, d) {
  const abC = orient(a, b, c), abD = orient(a, b, d), cdA = orient(c, d, a), cdB = orient(c, d, b);
  if (abC * abD < -1e-10 && cdA * cdB < -1e-10) return true;
  return pointOnSegment(a, c, d) || pointOnSegment(b, c, d) || pointOnSegment(c, a, b) || pointOnSegment(d, a, b);
}

function rectangleAt(x, z, width, depth, rotation) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const localX = sx * width / 2, localZ = sz * depth / 2;
    return [x + cosine * localX - sine * localZ, z + sine * localX + cosine * localZ];
  });
}

function rectangleContainsPoint(point, rectangle) {
  const origin = rectangle[0], edgeX = [rectangle[1][0] - origin[0], rectangle[1][1] - origin[1]];
  const edgeZ = [rectangle[3][0] - origin[0], rectangle[3][1] - origin[1]];
  const relative = [point[0] - origin[0], point[1] - origin[1]];
  const u = (relative[0] * edgeX[0] + relative[1] * edgeX[1]) / (edgeX[0] ** 2 + edgeX[1] ** 2);
  const v = (relative[0] * edgeZ[0] + relative[1] * edgeZ[1]) / (edgeZ[0] ** 2 + edgeZ[1] ** 2);
  return u > 1e-8 && u < 1 - 1e-8 && v > 1e-8 && v < 1 - 1e-8;
}

function footprintInside(footprint, polygon) {
  if (!footprint.every(point => pointInPolygon(point, polygon))) return false;
  for (let edge = 0; edge < footprint.length; edge += 1) {
    const a = footprint[edge], b = footprint[(edge + 1) % footprint.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5));
    for (let step = 1; step < steps; step += 1) {
      const t = step / steps;
      if (!pointInPolygon([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], polygon)) return false;
    }
  }
  for (let edge = 0; edge < polygon.length; edge += 1) {
    if (rectangleContainsPoint(polygon[edge], footprint)) return false;
    const a = polygon[edge], b = polygon[(edge + 1) % polygon.length];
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

function parcelPolygon(parcel) {
  const center = Array.isArray(parcel.center) ? parcel.center : [parcel.x, parcel.z];
  const width = parcel.width ?? parcel.w, depth = parcel.depth ?? parcel.d;
  if (!center.every(Number.isFinite) || !Number.isFinite(width) || width <= 0 || !Number.isFinite(depth) || depth <= 0) return null;
  return rectangleAt(center[0], center[1], width, depth, Number.isFinite(parcel.rotation) ? parcel.rotation : 0);
}

function polygonBounds(polygon) {
  return {
    minX: Math.min(...polygon.map(point => point[0])), maxX: Math.max(...polygon.map(point => point[0])),
    minZ: Math.min(...polygon.map(point => point[1])), maxZ: Math.max(...polygon.map(point => point[1])),
  };
}

function segmentBounds(a, b) {
  return {
    minX: Math.min(a[0], b[0]), maxX: Math.max(a[0], b[0]),
    minZ: Math.min(a[1], b[1]), maxZ: Math.max(a[1], b[1]),
  };
}

function boundsIntersect(first, second, clearance = 0) {
  return first.minX <= second.maxX + clearance && first.maxX >= second.minX - clearance
    && first.minZ <= second.maxZ + clearance && first.maxZ >= second.minZ - clearance;
}

function longestAxis(face) {
  let longest = null;
  for (const edge of face.boundarySegments ?? []) {
    const length = Math.hypot(edge.b[0] - edge.a[0], edge.b[1] - edge.a[1]);
    if (!longest || length > longest.length) longest = { length, angle: Math.atan2(edge.b[1] - edge.a[1], edge.b[0] - edge.a[0]) };
  }
  return longest?.angle ?? 0;
}

function project(point, origin, cosine, sine) {
  const dx = point[0] - origin[0], dz = point[1] - origin[1];
  return [dx * cosine + dz * sine, -dx * sine + dz * cosine];
}

function unproject(u, v, origin, cosine, sine) {
  return [origin[0] + u * cosine - v * sine, origin[1] + u * sine + v * cosine];
}

function yardGrid(face, angle, spacingU, spacingV) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const projected = face.polygon.map(point => project(point, face.centroid, cosine, sine));
  const minU = Math.min(...projected.map(point => point[0])), maxU = Math.max(...projected.map(point => point[0]));
  const minV = Math.min(...projected.map(point => point[1])), maxV = Math.max(...projected.map(point => point[1]));
  const seed = hash(face.id), phaseU = (seed % 50) / 100, phaseV = ((seed >>> 8) % 50) / 100;
  const points = [];
  let row = 0;
  for (let v = minV + phaseV; v <= maxV; v += spacingV, row += 1) {
    const stagger = row % 2 ? spacingU * .5 : 0;
    for (let u = minU + phaseU + stagger; u <= maxU; u += spacingU) {
      const point = unproject(u, v, face.centroid, cosine, sine);
      if (pointInPolygon(point, face.polygon)) points.push({ point, u, v, row });
    }
  }
  return points.sort((a, b) => (a.row - b.row) || (a.u - b.u));
}

function containerRowGrid(face, angle) {
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const projected = face.polygon.map(point => project(point, face.centroid, cosine, sine));
  const minU = Math.min(...projected.map(point => point[0])), maxU = Math.max(...projected.map(point => point[0]));
  const minV = Math.min(...projected.map(point => point[1])), maxV = Math.max(...projected.map(point => point[1]));
  const seed = hash(face.id), phaseU = (seed % 70) / 100, phaseV = ((seed >>> 8) % 70) / 100;
  const points = [];
  let row = 0;
  for (let v = minV + phaseV + CONTAINER.widthM / 2; v <= maxV; v += 7.5, row += 1) {
    let u = minU + phaseU;
    let ordinal = 0;
    while (u + CONTAINER.shortLengthM / 2 <= maxU) {
      const choice = hash(`${face.id}:row:${row}:${ordinal}`);
      const lengthM = choice % 3 === 0 ? CONTAINER.longLengthM : CONTAINER.shortLengthM;
      if (u + lengthM > maxU) break;
      const point = unproject(u + lengthM / 2, v, face.centroid, cosine, sine);
      if (pointInPolygon(point, face.polygon)) points.push({ point, u, v, row, lengthM });
      u += lengthM + .85;
      ordinal += 1;
    }
  }
  return points;
}

function accessLanes(face) {
  return (face.plan?.accessPoints ?? []).flatMap(access => {
    const point = access.point;
    return Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
      ? [{ a: point, b: face.centroid, bounds: segmentBounds(point, face.centroid) }] : [];
  });
}

function boundaryRoads(face) {
  return (face.boundarySegments ?? []).flatMap(segment => (segment.roads ?? []).map(road => ({
    a: segment.a,
    b: segment.b,
    bounds: segmentBounds(segment.a, segment.b),
    minDistance: (Number.isFinite(road.pavedWidthM) ? road.pavedWidthM / 2 : 3.8) + ROAD_MARGIN_M,
  })));
}

function expandedFootprint(item, margin) {
  return rectangleAt(item.position.x, item.position.z, item.widthM + margin * 2, item.depthM + margin * 2, item.rotation);
}

function fitsYard(face, faceBounds, item, roads, parcels, lanes, previous, margin) {
  const footprint = expandedFootprint(item, margin);
  const footprintBounds = polygonBounds(footprint);
  if (!boundsIntersect(footprintBounds, faceBounds) || !footprintInside(footprint, face.polygon)) return false;
  for (const road of roads) {
    if (!boundsIntersect(footprintBounds, road.bounds, road.minDistance)) continue;
    for (let edge = 0; edge < footprint.length; edge += 1) {
      if (segmentDistance(footprint[edge], footprint[(edge + 1) % footprint.length], road.a, road.b) < road.minDistance) return false;
    }
  }
  for (const parcel of parcels) {
    if (boundsIntersect(footprintBounds, parcel.bounds) && polygonsOverlap(footprint, parcel.polygon)) return false;
  }
  const laneClearance = ACCESS_LANE_HALF_WIDTH_M + margin;
  for (const lane of lanes) {
    if (!boundsIntersect(footprintBounds, lane.bounds, laneClearance)) continue;
    for (let edge = 0; edge < footprint.length; edge += 1) {
      if (segmentDistance(footprint[edge], footprint[(edge + 1) % footprint.length], lane.a, lane.b) < laneClearance) return false;
    }
  }
  for (const other of previous) {
    const otherFootprint = expandedFootprint(other, margin);
    if (boundsIntersect(footprintBounds, polygonBounds(otherFootprint)) && polygonsOverlap(footprint, otherFootprint)) return false;
  }
  return true;
}

function makeRecord(face, kind, center, widthM, depthM, heightM, rotation, seed, extra = {}) {
  const footprint = rectangleAt(center[0], center[1], widthM, depthM, rotation);
  return {
    id: `${face.id}:yard:${kind}:${seed.toString(16)}`,
    seed,
    kind,
    district: face.regionId,
    material: `port-azure-${kind}`,
    position: { x: center[0], y: 0, z: center[1] },
    rotation,
    widthM,
    depthM,
    heightM,
    footprint,
    ...extra,
  };
}

/** Convert a planned Port Azure X/Z angle to its Three.js scene yaw. */
export function portYardSceneYaw(worldYaw) {
  if (!Number.isFinite(worldYaw)) throw new RangeError('Port yard scene yaw must be finite');
  // For these centered rectangular plans, reflecting scene Z reverses the
  // source footprint orientation and Three.js's local-Z convention reverses
  // it once more. The numeric yaw therefore stays the same for rendering.
  return worldYaw;
}

/** Build the legacy-scene collision bounds for a rendered yard feature. */
export function portYardCollisionBounds(feature, { x, z, y = 0 } = {}) {
  if (!feature || !feature.id || !feature.kind
      || ![x, z, y, feature.rotation, feature.widthM, feature.depthM, feature.heightM].every(Number.isFinite)
      || feature.widthM <= 0 || feature.depthM <= 0 || feature.heightM < 0) {
    throw new RangeError('Port yard collision bounds need a feature and finite scene coordinates');
  }

  const rotation = portYardSceneYaw(feature.rotation);
  const cosine = Math.abs(Math.cos(rotation)), sine = Math.abs(Math.sin(rotation));
  return {
    id: feature.id,
    kit: 'port-yard-detail',
    kind: feature.kind,
    hub: 'port-azure',
    x, z,
    w: feature.widthM * cosine + feature.depthM * sine,
    d: feature.widthM * sine + feature.depthM * cosine,
    width: feature.widthM,
    depth: feature.depthM,
    h: feature.heightM,
    y,
    rotation,
  };
}

function placeSpecials(face, faceBounds, grid, angle, roads, parcels, lanes, containerRecords, groundHeightAt) {
  if (face.area < 5_000) return [];
  const wanted = face.area >= 20_000 ? 3 : face.area >= 12_000 ? 2 : 1;
  const types = ['gantryCrane', 'loadingCanopy', 'serviceTank'];
  const firstType = hash(face.id) % types.length;
  const placed = [];
  for (const candidate of grid) {
    if (placed.length >= wanted) break;
    const kind = types[(firstType + placed.length) % types.length], shape = YARD_FEATURES[kind];
    const seed = hash(`${face.id}:${kind}:${candidate.u.toFixed(1)}:${candidate.v.toFixed(1)}`);
    const record = makeRecord(face, kind, candidate.point, shape.widthM, shape.depthM, shape.heightM,
      angle + (seed % 2) * Math.PI / 2, seed, { serviceRole: kind === 'gantryCrane' ? 'cargo-lift' : kind === 'loadingCanopy' ? 'covered-loading' : 'utilities' });
    record.position = Object.freeze({ x: candidate.point[0], y: groundHeightAt(candidate.point[0], candidate.point[1]), z: candidate.point[1] });
    if (!fitsYard(face, faceBounds, record, roads, parcels, lanes, [...containerRecords, ...placed], .5)) continue;
    record.footprint = Object.freeze(record.footprint.map(point => Object.freeze(point)));
    placed.push(Object.freeze(record));
  }
  return placed;
}

/** Plan stable Port Azure container rows and service-yard fixtures in world coordinates. */
export function planPortYardDetails(faces, {
  parcels = [],
  maxContainersPerFace = 32,
  groundHeightAt = () => 0,
} = {}) {
  if (!Array.isArray(faces) || !Array.isArray(parcels) || typeof groundHeightAt !== 'function'
      || !Number.isInteger(maxContainersPerFace) || maxContainersPerFace < 0 || maxContainersPerFace > 96) {
    throw new TypeError('Port yard details need faces, parcel footprints, a height sampler, and a bounded container limit');
  }
  const parcelFootprints = parcels.map(parcel => {
    const polygon = parcelPolygon(parcel);
    return polygon ? { polygon, bounds: polygonBounds(polygon) } : null;
  }).filter(Boolean);
  const output = [];
  for (const face of faces) {
    if (!face || !Array.isArray(face.polygon) || face.polygon.length < 3 || !Array.isArray(face.centroid)
        || !Number.isFinite(face.area) || !face.id || !face.regionId) throw new TypeError('Port yards need face identity, polygon, centroid, and area');
    if (face.regionId !== 'port-azure' || (face.program ?? face.use) !== 'service-yard' || maxContainersPerFace === 0) continue;
    // Yard fixtures can sit just inside a block boundary while their required
    // safety margin crosses into the neighboring parcel. Include those nearby
    // footprints before exact polygon checks so a face edge cannot hide a clash.
    const faceBounds = polygonBounds(face.polygon);
    const expandedFaceBounds = { minX: faceBounds.minX - 12, maxX: faceBounds.maxX + 12,
      minZ: faceBounds.minZ - 12, maxZ: faceBounds.maxZ + 12 };
    const footprint = parcelFootprints.filter(parcel => boundsIntersect(parcel.bounds, expandedFaceBounds));
    const roads = boundaryRoads(face), lanes = accessLanes(face), angle = longestAxis(face);
    const featureGrid = yardGrid(face, angle, 8, 7.5);
    const specials = placeSpecials(face, faceBounds, featureGrid, angle, roads, footprint, lanes, [], groundHeightAt);
    const records = [...specials];
    const containerGrid = containerRowGrid(face, angle);
    const desired = Math.min(maxContainersPerFace, Math.max(1, Math.floor(face.area / 700)));
    let containerCount = records.reduce((count, record) => count + Number(record.kind === 'containerStack'), 0);
    for (const candidate of containerGrid) {
      if (containerCount >= desired) break;
      const seed = hash(`${face.id}:container:${candidate.row}:${candidate.u.toFixed(1)}:${candidate.v.toFixed(1)}`);
      const long = candidate.lengthM === CONTAINER.longLengthM;
      const lengthM = candidate.lengthM;
      const widthM = CONTAINER.widthM;
      const stackCount = 1 + ((seed >>> 4) % 3);
      const record = makeRecord(face, 'containerStack', candidate.point, lengthM, widthM,
        CONTAINER.heightM * stackCount, angle, seed, {
          containerLengthM: lengthM,
          containerWidthM: widthM,
          containerHeightM: CONTAINER.heightM,
          stackCount,
          paintColor: CONTAINER_PAINTS[(seed >>> 8) % CONTAINER_PAINTS.length],
          wear: ((seed >>> 12) % 26) / 100,
          row: candidate.row,
          containerSize: long ? '40ft' : '20ft',
        });
      record.position.y = groundHeightAt(candidate.point[0], candidate.point[1]);
      if (!fitsYard(face, faceBounds, record, roads, footprint, lanes, records, .4)) continue;
      record.position = Object.freeze(record.position);
      record.footprint = Object.freeze(record.footprint.map(point => Object.freeze(point)));
      records.push(Object.freeze(record));
      containerCount += 1;
    }
    output.push(...records);
  }
  return Object.freeze(output);
}
