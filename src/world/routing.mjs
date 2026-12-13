import { REGIONS, ROAD_EDGES } from './manifest.mjs';

export function nearestRegionId(point, regions) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const region of regions) {
    const [x, z] = region.entry;
    const distance = Math.hypot(point.x - x, point.z - z);
    if (distance < nearestDistance) {
      nearest = region.id;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function cross(ax, az, bx, bz) {
  return ax * bz - az * bx;
}

function buildRoadGraph(roads) {
  const sourceSegments = [];
  for (const edge of roads) {
    for (let i = 1; i < edge.points.length; i += 1) {
      const [x1, z1] = edge.points[i - 1];
      const [x2, z2] = edge.points[i];
      if (Math.hypot(x2 - x1, z2 - z1) < 1e-6) continue;
      sourceSegments.push({
        roadId: edge.id,
        direction: edge.roundaboutId ? (edge.roundaboutDirection === -1 ? -1 : 1) : 0,
        bridge: Boolean(edge.bridge),
        // Vehicle movement only accepts positions within 8 m of a road
        // centerline, so bridge guidance must keep steering inward until the
        // car is inside that same traversable corridor.
        accessToleranceMeters: (edge.bridge ? 7.5 : edge.kind ? 4.4 : 7.5) + 0.1,
        x1, z1, x2, z2,
        minX: Math.min(x1, x2), maxX: Math.max(x1, x2),
        minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2),
        cuts: [0, 1],
      });
    }
  }

  // Split at physical road crossings so local same-region streets join the
  // arterial graph instead of being treated as isolated region metadata.
  for (let i = 0; i < sourceSegments.length; i += 1) {
    const a = sourceSegments[i];
    const rx = a.x2 - a.x1;
    const rz = a.z2 - a.z1;
    for (let j = i + 1; j < sourceSegments.length; j += 1) {
      const b = sourceSegments[j];
      if (a.maxX < b.minX - 1e-7 || b.maxX < a.minX - 1e-7 || a.maxZ < b.minZ - 1e-7 || b.maxZ < a.minZ - 1e-7) continue;
      if (a.bridge !== b.bridge && (a.bridge || b.bridge)) continue;
      const sx = b.x2 - b.x1;
      const sz = b.z2 - b.z1;
      const qx = b.x1 - a.x1;
      const qz = b.z1 - a.z1;
      const denominator = cross(rx, rz, sx, sz);
      if (Math.abs(denominator) < 1e-9) continue;
      const t = cross(qx, qz, sx, sz) / denominator;
      const u = cross(qx, qz, rx, rz) / denominator;
      if (t < -1e-7 || t > 1 + 1e-7 || u < -1e-7 || u > 1 + 1e-7) continue;
      a.cuts.push(Math.max(0, Math.min(1, t)));
      b.cuts.push(Math.max(0, Math.min(1, u)));
    }
  }

  const nodes = new Map();
  const incoming = new Map();
  const segments = [];
  const nodeAt = (x, z) => {
    const key = `${Math.round(x * 1000)}:${Math.round(z * 1000)}`;
    if (!nodes.has(key)) {
      nodes.set(key, { x, z });
      incoming.set(key, []);
    }
    return key;
  };
  for (const segment of sourceSegments) {
    const dx = segment.x2 - segment.x1;
    const dz = segment.z2 - segment.z1;
    const length = Math.hypot(dx, dz);
    const cuts = segment.cuts.sort((a, b) => a - b).filter((value, index, values) => index === 0 || value - values[index - 1] > 1e-7);
    for (let i = 1; i < cuts.length; i += 1) {
      const fromT = cuts[i - 1];
      const toT = cuts[i];
      if (toT - fromT < 1e-8) continue;
      const from = nodeAt(segment.x1 + dx * fromT, segment.z1 + dz * fromT);
      const to = nodeAt(segment.x1 + dx * toT, segment.z1 + dz * toT);
      const pieceLength = length * (toT - fromT);
      const roadSegment = { from, to, a:nodes.get(from), b:nodes.get(to),
        direction:segment.direction, roadId: segment.roadId, accessToleranceMeters: segment.accessToleranceMeters, length: pieceLength };
      segments.push(roadSegment);
      if (segment.direction !== 1) incoming.get(from).push({ node: to, roadId: segment.roadId, length: pieceLength });
      if (segment.direction !== -1) incoming.get(to).push({ node: from, roadId: segment.roadId, length: pieceLength });
    }
  }
  return { nodes, incoming, segments };
}

function nearestRoadPoint(point, graph, { preferredRoadId = null, hysteresisMeters = 0, maxPreferredDistance = Infinity } = {}) {
  let nearest = null;
  let distance = Infinity;
  let preferred = null;
  let preferredDistance = Infinity;
  for (const segment of graph.segments) {
    const { a, b } = segment;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lengthSquared = dx * dx + dz * dz;
    if (!lengthSquared) continue;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSquared));
    const x = a.x + dx * t;
    const z = a.z + dz * t;
    const squared = (point.x - x) ** 2 + (point.z - z) ** 2;
    if (squared >= distance ** 2 && (segment.roadId !== preferredRoadId || squared >= preferredDistance ** 2)) continue;
    const candidateDistance = Math.hypot(point.x - x, point.z - z);
    const candidate = { x, z, t, segment };
    if (segment.roadId === preferredRoadId && candidateDistance < preferredDistance) {
      preferred = candidate;
      preferredDistance = candidateDistance;
    }
    if (candidateDistance < distance) {
      nearest = candidate;
      distance = candidateDistance;
    }
  }
  if (preferred && preferredDistance <= maxPreferredDistance && preferredDistance <= distance + hysteresisMeters) {
    return { ...preferred, distance: preferredDistance };
  }
  return nearest && { ...nearest, distance };
}

class MinHeap {
  values = [];

  push(value) {
    const values = this.values;
    values.push(value);
    let index = values.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (values[parent].distance <= value.distance) break;
      values[index] = values[parent];
      index = parent;
    }
    values[index] = value;
  }

  pop() {
    const values = this.values;
    if (!values.length) return null;
    const first = values[0];
    const last = values.pop();
    if (values.length) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        if (left >= values.length) break;
        const child = right < values.length && values[right].distance < values[left].distance ? right : left;
        if (values[child].distance >= last.distance) break;
        values[index] = values[child];
        index = child;
      }
      values[index] = last;
    }
    return first;
  }
}

const DEFAULT_GRAPH = buildRoadGraph(ROAD_EDGES);

// One reverse search serves every moving origin for the active waypoint.
// Custom graphs are per call. The shared graph retains only its latest destination.
function pathsTo(graph, point) {
  if (graph.last?.x === point.x && graph.last.z === point.z) return graph.last;
  const snap = nearestRoadPoint(point, graph);
  if (!snap) return null;
  const {segment, t} = snap;
  const paths = new Map(), heap = new MinHeap();
  function offer(node, distance, next, roadId) {
    if (distance >= (paths.get(node)?.distance ?? Infinity)) return;
    const path = {node, distance, next, roadId};
    paths.set(node, path);
    heap.push(path);
  }
  if (segment.direction !== -1 || t === 0) offer(segment.from, t * segment.length, null, segment.roadId);
  if (segment.direction !== 1 || t === 1) offer(segment.to, (1-t) * segment.length, null, segment.roadId);
  while (heap.values.length) {
    const current = heap.pop();
    if (paths.get(current.node) !== current) continue;
    for (const link of graph.incoming.get(current.node)) {
      offer(link.node, current.distance + link.length, current, link.roadId);
    }
  }
  return graph.last = {...point, snap, paths};
}

/** Straight-line guidance for transport modes that do not use the road network. */
export function planDirectRoute(origin, destination) {
  if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z) || !destination?.center || !Number.isFinite(destination.center[0]) || !Number.isFinite(destination.center[1])) return null;
  const target = [destination.center[0], destination.center[1]];
  return Object.freeze({
    destinationRegion: destination.regionId,
    edgeIds: Object.freeze([]),
    distanceMeters: Math.hypot(target[0] - origin.x, target[1] - origin.z),
    guidanceMode: 'direct',
    origin: Object.freeze([origin.x, origin.z]),
    points: Object.freeze([[origin.x, origin.z], target].map(point => Object.freeze(point))),
  });
}

/** Snap both endpoints to the shared road geometry and return the shortest path along connected road centerlines. */
export function planRegionalRoute(origin, destination, roads = ROAD_EDGES, regions = REGIONS, options = {}) {
  if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z) || !destination?.center || !regions.some(region => region.id === destination.regionId)) return null;
  const graph = roads === ROAD_EDGES ? DEFAULT_GRAPH : buildRoadGraph(roads);
  const destinationPoint = { x: destination.center[0], z: destination.center[1] };
  const originSnap = nearestRoadPoint(origin, graph, {
    preferredRoadId: options.preferredOriginRoadId,
    hysteresisMeters: options.originSnapHysteresisMeters ?? 3,
    maxPreferredDistance: options.maxPreferredOriginDistanceMeters ?? 36,
  });
  const goal = pathsTo(graph, destinationPoint);
  if (!originSnap || !goal) return null;
  const {snap:destinationSnap, paths} = goal;
  const {segment, t} = originSnap;
  const delta = destinationSnap.t - t;
  const direct = segment === destinationSnap.segment && segment.direction * delta >= 0;
  let roadDistance = direct ? Math.abs(delta) * segment.length : Infinity;
  let first = null;
  function startVia(node, access) {
    const path = paths.get(node);
    if (path && path.distance + access < roadDistance) {
      roadDistance = path.distance + access;
      first = path;
    }
  }
  if (segment.direction !== 1 || t === 0) startVia(segment.from, t * segment.length);
  if (segment.direction !== -1 || t === 1) startVia(segment.to, (1-t) * segment.length);
  if (!Number.isFinite(roadDistance)) return null;
  const roadPoints = [], usedRoadIds = [segment.roadId];
  for (let step = first; step; step = step.next) {
    const point = graph.nodes.get(step.node);
    roadPoints.push([point.x,point.z]);
    usedRoadIds.push(step.roadId);
  }

  const points = [[origin.x, origin.z], [originSnap.x, originSnap.z], ...roadPoints, [destinationSnap.x, destinationSnap.z], [destinationPoint.x, destinationPoint.z]];
  const compact = points.filter((point, index) => index === 0 || Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) > 0.01);
  const edgeIds = [...new Set(usedRoadIds)];
  return Object.freeze({
    originRegion: nearestRegionId(origin, regions),
    destinationRegion: destination.regionId,
    edgeIds: Object.freeze(edgeIds),
    distanceMeters: originSnap.distance + roadDistance + destinationSnap.distance,
    offRoadMeters: originSnap.distance + destinationSnap.distance,
    originAccessMeters: originSnap.distance,
    originAccessToleranceMeters: originSnap.segment.accessToleranceMeters,
    originRoadId: originSnap.segment.roadId,
    destinationCenter: Object.freeze([destinationPoint.x, destinationPoint.z]),
    destinationAccessMeters: destinationSnap.distance,
    origin: Object.freeze([origin.x, origin.z]),
    points: Object.freeze(compact.map(point => Object.freeze(point))),
  });
}

/** Describe the next useful road action without treating sampled curve points as turns. */
export function getNextRouteInstruction(route, heading = null) {
  if (!route?.points?.length || !Number.isFinite(route.distanceMeters)) return null;
  if (route.distanceMeters <= 30) return { type: 'arrive', distanceMeters: route.distanceMeters };
  if (route.guidanceMode === 'direct') return { type: 'direct', distanceMeters: route.distanceMeters };

  const alignment = (from, to) => {
    if (!Number.isFinite(heading) || !from || !to) return null;
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    if (Math.hypot(dx, dz) < 1) return null;
    // Route Z is reflected from legacy car coordinates, where yaw moves along
    // (-sin(yaw), -cos(yaw)); in world space the forward Z component is +cos(yaw).
    const targetHeading = Math.atan2(-dx, dz);
    const delta = Math.atan2(Math.sin(targetHeading - heading), Math.cos(targetHeading - heading));
    if (Math.abs(delta) < Math.PI / 4) return null;
    return { turnType: delta > 0 ? 'left' : 'right', turnDegrees: Math.round(Math.abs(delta) * 180 / Math.PI) };
  };
  const accessPoint = route.origin && route.points.length > 1 && Math.hypot(route.points[0][0] - route.origin[0], route.points[0][1] - route.origin[1]) < 1
    ? route.points[1]
    : route.points[0];

  // Match the access threshold to the authored road mesh width so vehicles on
  // arterial, local and bridge surfaces keep road-heading guidance.
  if (route.originAccessMeters > (route.originAccessToleranceMeters ?? 4.5)) {
    const turn = alignment(route.origin, accessPoint);
    const accessIndex = accessPoint === route.points[0] ? 0 : 1;
    const nextRoadPoint = route.points[accessIndex + 1];
    const turnPreview = {};
    if (route.origin && nextRoadPoint) {
      const connectorX = accessPoint[0] - route.origin[0];
      const connectorZ = accessPoint[1] - route.origin[1];
      const roadX = nextRoadPoint[0] - accessPoint[0];
      const roadZ = nextRoadPoint[1] - accessPoint[1];
      const joinAngle = Math.atan2(cross(connectorX, connectorZ, roadX, roadZ), connectorX * roadX + connectorZ * roadZ);
      if (Math.abs(joinAngle) >= Math.PI / 5) {
        turnPreview.nextTurnType = joinAngle > 0 ? 'left' : 'right';
        turnPreview.nextTurnDistanceMeters = route.originAccessMeters;
      }
    }
    return { type: 'join-road', distanceMeters: route.originAccessMeters, ...turn, ...turnPreview };
  }

  const points = route.points;
  if (points.length > 1) {
    const hasRoadAccessConnector = route.originAccessMeters > 0.01 && points.length > 2;
    const from = hasRoadAccessConnector ? points[1] : points[0];
    const to = hasRoadAccessConnector ? points[2] : points[1];
    const turn = alignment(from, to);
    if (turn) return { type: 'align', distanceMeters: 0, ...turn };
  }

  let distanceToPoint = 0;
  const firstTurnIndex = route.originAccessMeters > 0.5 ? 2 : 1;
  for (let i = 1; i < points.length - 1; i += 1) {
    const incomingX = points[i][0] - points[i - 1][0];
    const incomingZ = points[i][1] - points[i - 1][1];
    const outgoingX = points[i + 1][0] - points[i][0];
    const outgoingZ = points[i + 1][1] - points[i][1];
    const incomingLength = Math.hypot(incomingX, incomingZ);
    const outgoingLength = Math.hypot(outgoingX, outgoingZ);
    if (i >= firstTurnIndex && incomingLength > 1 && outgoingLength > 1) {
      const angle = Math.atan2(cross(incomingX, incomingZ, outgoingX, outgoingZ), incomingX * outgoingX + incomingZ * outgoingZ);
      if (Math.abs(angle) >= Math.PI / 5) {
        return {
          type: angle > 0 ? 'left' : 'right',
          distanceMeters: Math.round((distanceToPoint + incomingLength) / 10) * 10,
          turnDegrees: Math.round(Math.abs(angle) * 180 / Math.PI),
        };
      }
    }
    distanceToPoint += incomingLength;
  }
  return { type: 'continue', distanceMeters: route.distanceMeters };
}
