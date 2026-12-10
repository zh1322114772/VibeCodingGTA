const DEFAULT_REGIONS = Object.freeze(['downtown', 'neon-mile', 'port-azure']);
const POINT_SCALE = 100;
const EPSILON = 1e-8;
const GROUND_HARDSCAPE_MIN_AREA_M2 = 400;

function pointKey(point) {
  return `${Math.round(point[0] * POINT_SCALE)},${Math.round(point[1] * POINT_SCALE)}`;
}

function pointFromKey(key) {
  const [x, z] = key.split(',').map(Number);
  return [x / POINT_SCALE, z / POINT_SCALE];
}

function cross(ax, az, bx, bz) {
  return ax * bz - az * bx;
}

function addCut(segment, t, point) {
  const clamped = Math.max(0, Math.min(1, t));
  if (Number.isFinite(clamped) && point.every(Number.isFinite)) {
    segment.cuts.push({ t: clamped, key: pointKey(point) });
  }
}

function pointOnSegment(point, segment) {
  const dx = segment.b[0] - segment.a[0], dz = segment.b[1] - segment.a[1];
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < EPSILON) return null;
  const t = ((point[0] - segment.a[0]) * dx + (point[1] - segment.a[1]) * dz) / lengthSquared;
  if (t < -EPSILON || t > 1 + EPSILON) return null;
  const projected = [segment.a[0] + dx * t, segment.a[1] + dz * t];
  if (Math.hypot(projected[0] - point[0], projected[1] - point[1]) > 0.02) return null;
  return Math.max(0, Math.min(1, t));
}

function intersectSegments(first, second) {
  if (first.maxX < second.minX - EPSILON || second.maxX < first.minX - EPSILON
      || first.maxZ < second.minZ - EPSILON || second.maxZ < first.minZ - EPSILON) return;
  const rx = first.b[0] - first.a[0], rz = first.b[1] - first.a[1];
  const sx = second.b[0] - second.a[0], sz = second.b[1] - second.a[1];
  const qx = second.a[0] - first.a[0], qz = second.a[1] - first.a[1];
  const denominator = cross(rx, rz, sx, sz);
  if (Math.abs(denominator) > EPSILON) {
    const t = cross(qx, qz, sx, sz) / denominator;
    const u = cross(qx, qz, rx, rz) / denominator;
    if (t < -EPSILON || t > 1 + EPSILON || u < -EPSILON || u > 1 + EPSILON) return;
    const point = [first.a[0] + rx * t, first.a[1] + rz * t];
    addCut(first, t, point);
    addCut(second, u, point);
    return;
  }

  // Collinear streets can share a partially overlapping centerline. Split at
  // each shared endpoint so the half-edge graph can deduplicate the overlap.
  for (const point of [first.a, first.b]) {
    const t = pointOnSegment(point, second);
    if (t !== null) {
      addCut(first, pointOnSegment(point, first), point);
      addCut(second, t, point);
    }
  }
  for (const point of [second.a, second.b]) {
    const t = pointOnSegment(point, first);
    if (t !== null) {
      addCut(first, t, point);
      addCut(second, pointOnSegment(point, second), point);
    }
  }
}

function makeSegments(edges) {
  const segments = [];
  for (const edge of edges) {
    for (let index = 1; index < edge.points.length; index += 1) {
      const a = edge.points[index - 1], b = edge.points[index];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01) continue;
      segments.push({
        a, b, edge,
        minX: Math.min(a[0], b[0]), maxX: Math.max(a[0], b[0]),
        minZ: Math.min(a[1], b[1]), maxZ: Math.max(a[1], b[1]),
        cuts: [{ t: 0, key: pointKey(a) }, { t: 1, key: pointKey(b) }],
      });
    }
  }
  return segments;
}

function makeGraph(segments) {
  for (let i = 0; i < segments.length; i += 1) {
    for (let j = i + 1; j < segments.length; j += 1) intersectSegments(segments[i], segments[j]);
  }

  const nodes = new Map();
  const links = new Map();
  const ensureNode = key => {
    if (!nodes.has(key)) nodes.set(key, { key, point: pointFromKey(key), neighbors: new Map() });
    return nodes.get(key);
  };
  for (const segment of segments) {
    segment.cuts.sort((a, b) => a.t - b.t || a.key.localeCompare(b.key));
    const cuts = segment.cuts.filter((cut, index, all) => index === 0 || cut.key !== all[index - 1].key);
    for (let index = 1; index < cuts.length; index += 1) {
      const aKey = cuts[index - 1].key, bKey = cuts[index].key;
      if (aKey === bKey) continue;
      const first = ensureNode(aKey), second = ensureNode(bKey);
      const [low, high] = aKey < bKey ? [aKey, bKey] : [bKey, aKey];
      const linkKey = `${low}|${high}`;
      let link = links.get(linkKey);
      if (!link) {
        link = {
          key: linkKey,
          a: low,
          b: high,
          regions: new Map(),
          roadIds: new Set(),
          roadClasses: new Set(),
          roadProfiles: new Map(),
        };
        links.set(linkKey, link);
        first.neighbors.set(bKey, link);
        second.neighbors.set(aKey, link);
      }
      const region = segment.edge.from ?? 'urban';
      link.regions.set(region, (link.regions.get(region) ?? 0) + 1);
      link.roadIds.add(segment.edge.id ?? 'unnamed-road');
      if (segment.edge.roadClass) link.roadClasses.add(segment.edge.roadClass);
      const roadId = segment.edge.id ?? 'unnamed-road';
      link.roadProfiles.set(roadId, Object.freeze({
        id: roadId,
        roadClass: segment.edge.roadClass ?? 'local',
        pavedWidthM: Number.isFinite(segment.edge.pavedWidthM) ? segment.edge.pavedWidthM : 7.6,
        sidewalk: Boolean(segment.edge.sidewalk),
      }));
    }
  }
  for (const node of nodes.values()) {
    node.outgoing = [...node.neighbors.keys()].sort((a, b) => {
      const first = nodes.get(a).point, second = nodes.get(b).point;
      const angleA = Math.atan2(first[1] - node.point[1], first[0] - node.point[0]);
      const angleB = Math.atan2(second[1] - node.point[1], second[0] - node.point[0]);
      return angleA - angleB || a.localeCompare(b);
    });
  }
  return { nodes, links };
}

function signedArea(polygon) {
  let sum = 0;
  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index], next = polygon[(index + 1) % polygon.length];
    sum += current[0] * next[1] - next[0] * current[1];
  }
  return sum / 2;
}

function simplifyPolygon(points) {
  const compact = [];
  for (const point of points) {
    if (!compact.length || pointKey(compact.at(-1)) !== pointKey(point)) compact.push(point);
  }
  let changed = true;
  while (changed && compact.length > 3) {
    changed = false;
    for (let index = 0; index < compact.length; index += 1) {
      const previous = compact[(index + compact.length - 1) % compact.length];
      const current = compact[index];
      const next = compact[(index + 1) % compact.length];
      const firstX = current[0] - previous[0], firstZ = current[1] - previous[1];
      const secondX = next[0] - current[0], secondZ = next[1] - current[1];
      if (Math.abs(cross(firstX, firstZ, secondX, secondZ)) < 0.002
          && firstX * secondX + firstZ * secondZ >= 0) {
        compact.splice(index, 1);
        changed = true;
        break;
      }
    }
  }
  return compact;
}

function segmentsCross(a, b, c, d) {
  const orient = (p, q, r) => cross(q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1]);
  const abC = orient(a, b, c), abD = orient(a, b, d);
  const cdA = orient(c, d, a), cdB = orient(c, d, b);
  return abC * abD < -EPSILON && cdA * cdB < -EPSILON;
}

function isSimplePolygon(points) {
  const keys = points.map(pointKey);
  if (new Set(keys).size !== keys.length) return false;
  for (let first = 0; first < points.length; first += 1) {
    const firstNext = (first + 1) % points.length;
    for (let second = first + 1; second < points.length; second += 1) {
      const secondNext = (second + 1) % points.length;
      if (first === second || firstNext === second || secondNext === first) continue;
      if (segmentsCross(points[first], points[firstNext], points[second], points[secondNext])) return false;
    }
  }
  return true;
}

function centroidOf(points, area) {
  let xSum = 0, zSum = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [x, z] = points[index], [nextX, nextZ] = points[(index + 1) % points.length];
    const weight = x * nextZ - nextX * z;
    xSum += (x + nextX) * weight;
    zSum += (z + nextZ) * weight;
  }
  return Object.freeze([xSum / (6 * area), zSum / (6 * area)]);
}

function canonicalCycle(points) {
  let best = 0;
  for (let index = 1; index < points.length; index += 1) {
    const comparison = pointKey(points[index]).localeCompare(pointKey(points[best]));
    if (comparison < 0) best = index;
  }
  return [...points.slice(best), ...points.slice(0, best)];
}

function stableHash(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function chooseProgram(regionId, area, boundaryRoadIds, boundaryRoadClasses, parcelCount = 0) {
  const names = boundaryRoadIds.join(' ').toLowerCase();
  const classes = new Set(boundaryRoadClasses);
  if (regionId === 'port-azure') {
    return names.includes('terminal') || names.includes('yard') || names.includes('service')
      || classes.has('industrial') ? 'service-yard' : 'building';
  }
  if (regionId === 'downtown') {
    if (/waterfront-parkway|civic-park-approach|garden-quarter-road|southwest-esplanade/.test(names)
        && area >= 8_000 && parcelCount === 0) return 'park';
    if (/civic-roundabout|city-hall|civic-center/.test(names) && parcelCount === 0) return 'civic-plaza';
    if (area >= 25_000 && parcelCount === 0) return 'park';
    return 'building';
  }
  if (regionId === 'neon-mile') {
    if (/lantern-row/.test(names) && area >= 2_000 && parcelCount === 0) return 'park';
    if (area >= 25_000 && parcelCount === 0) return 'park';
    if (/market|arcade|studio|cinema|theatre/.test(names)) return 'forecourt';
    return 'building';
  }
  if (classes.has('industrial') || /terminal|yard|service/.test(names)) return 'service-yard';
  return area >= 14_000 && parcelCount === 0 ? 'park' : 'building';
}

function parcelBounds(parcel) {
  const rotation = Number.isFinite(parcel.rotation) ? parcel.rotation : 0;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const halfX = (Math.abs(cosine) * parcel.width + Math.abs(sine) * parcel.depth) / 2;
  const halfZ = (Math.abs(sine) * parcel.width + Math.abs(cosine) * parcel.depth) / 2;
  return {
    minX: parcel.center[0] - halfX, maxX: parcel.center[0] + halfX,
    minZ: parcel.center[1] - halfZ, maxZ: parcel.center[1] + halfZ,
  };
}

function parcelFootprint(parcel) {
  const rotation = Number.isFinite(parcel.rotation) ? parcel.rotation : 0;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const localX = sx * parcel.width / 2, localZ = sz * parcel.depth / 2;
    return [parcel.center[0] + cosine * localX + sine * localZ,
      parcel.center[1] - sine * localX + cosine * localZ];
  });
}

function pointInParcel(point, parcel) {
  const rotation = Number.isFinite(parcel.rotation) ? parcel.rotation : 0;
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const dx = point[0] - parcel.center[0], dz = point[1] - parcel.center[1];
  const localX = cosine * dx - sine * dz, localZ = sine * dx + cosine * dz;
  return Math.abs(localX) < parcel.width / 2 && Math.abs(localZ) < parcel.depth / 2;
}

function parcelOverlapsFace(parcel, polygon, faceBounds) {
  const bounds = parcelBounds(parcel);
  if (bounds.maxX <= faceBounds.minX || bounds.minX >= faceBounds.maxX
      || bounds.maxZ <= faceBounds.minZ || bounds.minZ >= faceBounds.maxZ) return false;
  const footprint = parcelFootprint(parcel);
  if (footprint.some(point => pointInPolygon(point, polygon))
      || polygon.some(point => pointInParcel(point, parcel))) return true;
  for (let first = 0; first < footprint.length; first += 1) {
    for (let second = 0; second < polygon.length; second += 1) {
      if (segmentsCross(footprint[first], footprint[(first + 1) % footprint.length],
        polygon[second], polygon[(second + 1) % polygon.length])) return true;
    }
  }
  return false;
}

function parcelOccupancy(regionId, polygon, parcels) {
  const xs = polygon.map(point => point[0]), zs = polygon.map(point => point[1]);
  const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  const contained = parcels.filter(parcel => parcel.hub === regionId && parcelOverlapsFace(parcel, polygon, bounds));
  return Object.freeze({
    parcelCount: contained.length,
    parcelFootprintAreaM2: Math.round(contained.reduce((area, parcel) => area + parcel.width * parcel.depth, 0)),
  });
}

function surfaceUse(program) {
  if (program === 'building') return 'building';
  if (program === 'forecourt') return 'forecourt';
  if (program === 'ground-hardscape') return 'ground-hardscape';
  if (program === 'vacant-land') return 'vacant-land';
  if (program === 'park') return 'park';
  if (program === 'civic-plaza') return 'civic';
  if (program === 'service-yard') return 'service';
  throw new RangeError(`Unknown urban block program: ${program}`);
}

function siteCoverageTarget(program, regionId, area, boundaryRoadClasses) {
  const classes = new Set(boundaryRoadClasses);
  if (program === 'service-yard') return 0.56;

  const arterialFrontage = classes.has('arterial') || classes.has('main-street') || classes.has('boulevard');
  const districtBase = regionId === 'downtown' ? 0.64 : regionId === 'neon-mile' ? 0.58 : 0.5;
  const scaleRelief = area > 10_000 ? -0.06 : area < 3_000 ? 0.04 : 0;
  return Math.max(0.42, Math.min(0.74, districtBase + (arterialFrontage ? 0.06 : 0) + scaleRelief));
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const current = polygon[index], prior = polygon[previous];
    if ((current[1] > point[1]) !== (prior[1] > point[1])
        && point[0] < (prior[0] - current[0]) * (point[1] - current[1])
          / (prior[1] - current[1]) + current[0]) inside = !inside;
  }
  return inside;
}

function accessPointForFrontage(frontage, polygon, centroid) {
  const [ax, az] = frontage.a, [bx, bz] = frontage.b;
  const dx = bx - ax, dz = bz - az, length = frontage.lengthM;
  if (length <= 0.01) return null;
  const midpoint = [(ax + bx) / 2, (az + bz) / 2];
  let nx = -dz / length, nz = dx / length;
  if ((centroid[0] - midpoint[0]) * nx + (centroid[1] - midpoint[1]) * nz < 0) {
    nx = -nx;
    nz = -nz;
  }
  const sidewalkWidthM = frontage.sidewalk ? 2.5 : 0;
  const firstOffset = frontage.pavedWidthM / 2 + sidewalkWidthM + 0.75;
  for (let step = 0; step <= 32; step += 1) {
    const offset = firstOffset + step * 0.5;
    const point = [midpoint[0] + nx * offset, midpoint[1] + nz * offset];
    if (pointInPolygon(point, polygon)) return Object.freeze(point);
  }
  return null;
}

function createBlockPlan({ regionId, program, area, polygon, centroid, boundarySegments, boundaryRoadClasses }) {
  const frontageRhythmM = regionId === 'downtown' ? 24 : regionId === 'neon-mile' ? 20 : 30;
  const frontageByRoad = new Map();
  for (const segment of boundarySegments) {
    for (const road of segment.roads) {
      const current = frontageByRoad.get(road.id);
      if (!current) {
        frontageByRoad.set(road.id, {
          id: road.id,
          roadClass: road.roadClass,
          pavedWidthM: road.pavedWidthM,
          sidewalk: road.sidewalk,
          frontageLengthM: segment.lengthM,
          accessSegment: segment,
        });
      } else {
        current.frontageLengthM += segment.lengthM;
        if (segment.lengthM > current.accessSegment.lengthM) current.accessSegment = segment;
      }
    }
  }
  const frontagePlans = [...frontageByRoad.values()]
    .filter(frontage => frontage.sidewalk || program === 'service-yard')
    .sort((a, b) => b.frontageLengthM - a.frontageLengthM || a.id.localeCompare(b.id));
  const accessPoints = frontagePlans.flatMap(frontage => {
    const point = accessPointForFrontage({ ...frontage, ...frontage.accessSegment }, polygon, centroid);
    return point ? [Object.freeze({
      roadId: frontage.id,
      roadClass: frontage.roadClass,
      frontageLengthM: Number(frontage.frontageLengthM.toFixed(2)),
      point,
    })] : [];
  });
  const longestFrontageM = frontagePlans.reduce((longest, frontage) => Math.max(longest, frontage.frontageLengthM), 0);
  const frontageDepthM = longestFrontageM > 0 ? area / longestFrontageM : 0;
  const minimumBuildingDepthM = regionId === 'neon-mile' ? 14 : regionId === 'downtown' ? 15 : 12;
  const dimensionallyBuildable = frontageDepthM >= minimumBuildingDepthM;
  const buildingProgram = ['building', 'service-yard'].includes(program);
  const buildable = buildingProgram && dimensionallyBuildable && accessPoints.length > 0;
  const coverageTarget = buildable ? siteCoverageTarget(program, regionId, area, boundaryRoadClasses) : 0;
  const buildingAreaTargetM2 = Math.round(area * coverageTarget);
  const openSpaceAreaTargetM2 = area - buildingAreaTargetM2;
  const frontageParcelCapacity = Math.max(1, Math.floor(longestFrontageM / frontageRhythmM));
  const perimeterM = polygon.reduce((sum, point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return sum + Math.hypot(next[0] - point[0], next[1] - point[1]);
  }, 0);
  return Object.freeze({
    program,
    buildable,
    accessRequiredMet: program === 'vacant-land' ? false : accessPoints.length > 0,
    frontageRhythmM,
    frontageParcelCapacity,
    frontageLengthM: Number(frontagePlans.reduce((sum, frontage) => sum + frontage.frontageLengthM, 0).toFixed(2)),
    frontageDepthM: Number(frontageDepthM.toFixed(2)),
    minimumBuildingDepthM,
    dimensionallyBuildable,
    perimeterM: Number(perimeterM.toFixed(2)),
    coverageTarget,
    buildingAreaTargetM2,
    openSpaceAreaTargetM2,
    accessPoints: Object.freeze(accessPoints),
    accessCount: accessPoints.length,
  });
}

function publicSpacePriority(face) {
  const names = face.boundaryRoadIds.join(' ').toLowerCase();
  if (/civic-roundabout|city-hall|civic-center/.test(names)) return 1_000_000_000 + face.area;
  if (/waterfront-parkway|civic-park-approach|garden-quarter-road|southwest-esplanade|lantern-row/.test(names)) {
    return 100_000_000 + face.area;
  }
  return face.area;
}

function allocatePublicPrograms(drafts) {
  const programs = new Map(drafts.map(face => [face.id, face.program]));
  const regionIds = [...new Set(drafts.map(face => face.regionId))].sort();
  for (const regionId of regionIds) {
    const regionFaces = drafts.filter(face => face.regionId === regionId);
    const parkLimit = regionId === 'downtown' || regionId === 'neon-mile' ? 3 : 1;
    const parks = regionFaces.filter(face => face.program === 'park')
      .sort((a, b) => publicSpacePriority(b) - publicSpacePriority(a) || a.id.localeCompare(b.id));
    for (const face of parks.slice(parkLimit)) programs.set(face.id, 'building');

    const civicPlazas = regionFaces.filter(face => face.program === 'civic-plaza')
      .sort((a, b) => publicSpacePriority(b) - publicSpacePriority(a) || a.id.localeCompare(b.id));
    for (const face of civicPlazas.slice(regionId === 'downtown' ? 1 : 0)) programs.set(face.id, 'building');
  }
  return drafts.map(face => {
    let program = programs.get(face.id);
    const planInput = {
      regionId: face.regionId,
      program,
      area: face.area,
      polygon: face.polygon,
      centroid: face.centroid,
      boundarySegments: face.boundarySegments,
      boundaryRoadClasses: face.boundaryRoadClasses,
    };
    let plan = createBlockPlan(planInput);
    if (face.parcelCount === 0 && ['building', 'forecourt'].includes(program)
        && (plan.accessCount === 0 || !plan.dimensionallyBuildable)) {
      program = 'vacant-land';
      plan = createBlockPlan({ ...planInput, program });
    }
    return Object.freeze({ ...face, program, use: surfaceUse(program), plan });
  });
}

function programAccessibleEmptyCoreFaces(faces) {
  return faces.map(face => {
    if (!['downtown', 'neon-mile'].includes(face.regionId) || face.parcelCount > 0
        || !['building', 'vacant-land'].includes(face.program) || face.area < 400
        || face.plan.accessCount === 0) return face;
    const program = 'forecourt';
    const plan = createBlockPlan({
      regionId: face.regionId,
      program,
      area: face.area,
      polygon: face.polygon,
      centroid: face.centroid,
      boundarySegments: face.boundarySegments,
      boundaryRoadClasses: face.boundaryRoadClasses,
    });
    return Object.freeze({ ...face, program, use: surfaceUse(program), plan });
  });
}

/** Keep an empty face's new public-space label only when visible detail fits. */
export function selectFurnishedEmptyBlockFaces(originalFaces, designedFaces, furnishings) {
  if (!Array.isArray(originalFaces) || !Array.isArray(designedFaces) || !Array.isArray(furnishings)
      || furnishings.some(feature => !feature || typeof feature.id !== 'string')) {
    throw new TypeError('Urban block selection needs original faces, designed faces, and feature plans');
  }
  const originalById = new Map(originalFaces.map(face => [face.id, face]));
  const furnishedIds = new Set();
  for (const feature of furnishings) {
    const marker = feature.id.lastIndexOf(':furnishing:');
    if (marker > 0) furnishedIds.add(feature.id.slice(0, marker));
  }
  return Object.freeze(designedFaces.map(face => {
    const original = originalById.get(face.id);
    const becameEmptyForecourt = original?.parcelCount === 0
      && ['building', 'vacant-land'].includes(original.program)
      && face.program === 'forecourt';
    if (!becameEmptyForecourt || furnishedIds.has(face.id)) return face;

    // A large reachable face can be intentionally finished as ground-only
    // hardscape when collision checks leave no safe furnishing placements.
    // Keep the authored polygon, access targets, and clearance result intact;
    // this label makes no claim that fixtures were placed.
    if (['downtown', 'neon-mile'].includes(face.regionId)
        && face.area >= GROUND_HARDSCAPE_MIN_AREA_M2
        && face.plan?.accessCount > 0
        && face.parcelCount === 0) {
      return Object.freeze({
        ...face,
        program: 'ground-hardscape',
        use: surfaceUse('ground-hardscape'),
        plan: Object.freeze({ ...face.plan, program: 'ground-hardscape' }),
      });
    }
    return original;
  }));
}

/**
 * Extract bounded, same-grade urban block faces from shared road centerlines.
 * Input roads are treated as block boundaries; returned coordinates remain in
 * the input world frame. Bridge decks and non-local roads are not faces.
 */
export function extractUrbanBlockFaces(roads, {
  regionIds = DEFAULT_REGIONS,
  minArea = 400,
  maxArea = 90_000,
  parcels = [],
  designAccessibleEmptyFaces = false,
} = {}) {
  if (!Array.isArray(roads) || !Array.isArray(regionIds) || !regionIds.every(id => typeof id === 'string')
      || !Array.isArray(parcels) || parcels.some(parcel => !parcel || typeof parcel.hub !== 'string'
        || !Array.isArray(parcel.center) || parcel.center.length !== 2 || !parcel.center.every(Number.isFinite)
        || !Number.isFinite(parcel.width) || parcel.width <= 0 || !Number.isFinite(parcel.depth) || parcel.depth <= 0)
      || !Number.isFinite(minArea) || minArea < 0 || !Number.isFinite(maxArea) || maxArea <= minArea
      || typeof designAccessibleEmptyFaces !== 'boolean') {
    throw new TypeError('Urban block faces need roads, valid parcel placements, region IDs, and a valid area range');
  }
  const regions = new Set(regionIds);
  const selected = roads.filter(edge => edge && !edge.bridge && edge.kind === 'local'
    && edge.from === edge.to && regions.has(edge.from)
    && Array.isArray(edge.points) && edge.points.length >= 2
    && edge.points.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)));
  const { nodes } = makeGraph(makeSegments(selected));
  const visited = new Set();
  const faces = [];

  for (const node of [...nodes.values()].sort((a, b) => a.key.localeCompare(b.key))) {
    for (const neighborKey of node.outgoing) {
      const directedStart = `${node.key}>${neighborKey}`;
      if (visited.has(directedStart)) continue;
      const cycle = [];
      const cycleRegions = new Map();
      let from = node.key, to = neighborKey, closed = false;
      for (let step = 0; step <= nodes.size * 4; step += 1) {
        const directed = `${from}>${to}`;
        if (visited.has(directed)) {
          closed = from === node.key && to === neighborKey;
          break;
        }
        visited.add(directed);
        cycle.push(from);
        const link = nodes.get(from).neighbors.get(to);
        for (const [regionId, count] of link.regions) {
          cycleRegions.set(regionId, (cycleRegions.get(regionId) ?? 0) + count);
        }
        const outgoing = nodes.get(to).outgoing;
        const reverseIndex = outgoing.indexOf(from);
        if (reverseIndex < 0 || outgoing.length < 2) break;
        const next = outgoing[(reverseIndex + outgoing.length - 1) % outgoing.length];
        from = to;
        to = next;
        if (from === node.key && to === neighborKey) {
          closed = true;
          break;
        }
      }
      if (!closed || cycle.length < 3) continue;
      let polygon = simplifyPolygon(cycle.map(key => nodes.get(key).point));
      const areaSigned = signedArea(polygon);
      if (areaSigned <= minArea || areaSigned > maxArea || !isSimplePolygon(polygon)) continue;
      polygon = canonicalCycle(polygon);
      const area = signedArea(polygon);
      if (area <= minArea || area > maxArea) continue;
      const regionId = [...cycleRegions].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? 'urban';
      const identity = polygon.map(pointKey).join(';');
      const roadIds = new Set();
      const roadClasses = new Set();
      for (let index = 0; index < cycle.length; index += 1) {
        const link = nodes.get(cycle[index]).neighbors.get(cycle[(index + 1) % cycle.length]);
        for (const id of link.roadIds) roadIds.add(id);
        for (const roadClass of link.roadClasses) roadClasses.add(roadClass);
      }
      const boundaryRoadIds = [...roadIds].sort();
      const boundaryRoadClasses = [...roadClasses].sort();
      const boundarySegments = cycle.map((fromKey, index) => {
        const a = nodes.get(fromKey).point;
        const b = nodes.get(cycle[(index + 1) % cycle.length]).point;
        const link = nodes.get(fromKey).neighbors.get(cycle[(index + 1) % cycle.length]);
        const roads = [...link.roadProfiles.values()].sort((first, second) => first.id.localeCompare(second.id));
        return Object.freeze({
          a: Object.freeze(a),
          b: Object.freeze(b),
          lengthM: Math.hypot(b[0] - a[0], b[1] - a[1]),
          roads: Object.freeze(roads),
        });
      });
      const occupancy = parcelOccupancy(regionId, polygon, parcels);
      const proposedProgram = chooseProgram(regionId, area, boundaryRoadIds, boundaryRoadClasses, occupancy.parcelCount);
      const program = occupancy.parcelCount > 0 && ['park', 'civic-plaza'].includes(proposedProgram)
        ? 'building' : proposedProgram;
      const centroid = centroidOf(polygon, area);
      faces.push({
        id: `urban-block-${stableHash(identity).toString(16).padStart(8, '0')}`,
        regionId,
        program,
        area,
        centroid,
        polygon: Object.freeze(polygon.map(point => Object.freeze(point))),
        boundaryRoadIds: Object.freeze(boundaryRoadIds),
        boundaryRoadClasses: Object.freeze(boundaryRoadClasses),
        boundarySegments: Object.freeze(boundarySegments),
        ...occupancy,
      });
    }
  }
  const allocated = allocatePublicPrograms(faces);
  const designed = designAccessibleEmptyFaces ? programAccessibleEmptyCoreFaces(allocated) : allocated;
  return Object.freeze(designed
    .sort((a, b) => a.regionId.localeCompare(b.regionId) || a.id.localeCompare(b.id)));
}

/** Extract both face views from one road-graph/parcel-occupancy pass. */
export function extractUrbanBlockFaceVariants(roads, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)
      || (options.designAccessibleEmptyFaces !== undefined
        && typeof options.designAccessibleEmptyFaces !== 'boolean')) {
    throw new TypeError('Urban block face variants need valid extraction options');
  }
  const { designAccessibleEmptyFaces: _designAccessibleEmptyFaces, ...extractionOptions } = options;
  const originalFaces = extractUrbanBlockFaces(roads, {
    ...extractionOptions,
    designAccessibleEmptyFaces: false,
  });
  const designedFaces = Object.freeze(programAccessibleEmptyCoreFaces(originalFaces)
    .sort((a, b) => a.regionId.localeCompare(b.regionId) || a.id.localeCompare(b.id)));
  return Object.freeze({ originalFaces, designedFaces });
}
