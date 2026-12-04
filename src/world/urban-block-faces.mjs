const DEFAULT_REGIONS = Object.freeze(['downtown', 'neon-mile', 'port-azure']);
const POINT_SCALE = 100;
const EPSILON = 1e-8;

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
        link = { key: linkKey, a: low, b: high, regions: new Map(), roadIds: new Set(), roadClasses: new Set() };
        links.set(linkKey, link);
        first.neighbors.set(bKey, link);
        second.neighbors.set(aKey, link);
      }
      const region = segment.edge.from ?? 'urban';
      link.regions.set(region, (link.regions.get(region) ?? 0) + 1);
      link.roadIds.add(segment.edge.id ?? 'unnamed-road');
      if (segment.edge.roadClass) link.roadClasses.add(segment.edge.roadClass);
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

function chooseUse(regionId, area, boundaryRoadIds, boundaryRoadClasses) {
  const names = boundaryRoadIds.join(' ').toLowerCase();
  const classes = new Set(boundaryRoadClasses);
  if (regionId === 'port-azure') {
    return names.includes('terminal') || names.includes('yard') || names.includes('service')
      || classes.has('industrial') ? 'service' : 'open';
  }
  if (regionId === 'downtown') {
    if (/waterfront|garden|civic-park|esplanade|market-avenue/.test(names)) return 'park';
    if (/civic-roundabout|city-hall|civic-center/.test(names)) return 'civic';
    if (area >= 14_000) return 'park';
    return 'open';
  }
  if (regionId === 'neon-mile') {
    if (area >= 15_000) return 'park';
    if (/lantern|crescent|theatre-boulevard|music-quarter|oceanfront|marina|waterfront|esplanade|garden/.test(names)) return 'park';
    // Compact studio, market, arcade, and cinema blocks are useful as paved
    // or planted commercial forecourts rather than residential parks.
    if (/market|arcade|studio|cinema/.test(names)) return 'open';
    return 'open';
  }
  if (classes.has('industrial') || /terminal|yard|service/.test(names)) return 'service';
  return area >= 14_000 ? 'park' : 'open';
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
} = {}) {
  if (!Array.isArray(roads) || !Array.isArray(regionIds) || !regionIds.every(id => typeof id === 'string')
      || !Number.isFinite(minArea) || minArea < 0 || !Number.isFinite(maxArea) || maxArea <= minArea) {
    throw new TypeError('Urban block faces need roads, region IDs, and a valid area range');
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
      faces.push(Object.freeze({
        id: `urban-block-${stableHash(identity).toString(16).padStart(8, '0')}`,
        regionId,
        use: chooseUse(regionId, area, boundaryRoadIds, boundaryRoadClasses),
        area,
        centroid: centroidOf(polygon, area),
        polygon: Object.freeze(polygon.map(point => Object.freeze(point))),
        boundaryRoadIds: Object.freeze(boundaryRoadIds),
        boundaryRoadClasses: Object.freeze(boundaryRoadClasses),
      }));
    }
  }
  return Object.freeze(faces.sort((a, b) => a.regionId.localeCompare(b.regionId) || a.id.localeCompare(b.id)));
}
