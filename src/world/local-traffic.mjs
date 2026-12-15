// Split same-grade road crossings so vehicles can recognize real junctions.
const TRAFFIC_GRAPH_CELL_SIZE = 256;
const TRAFFIC_GRAPH_MAX_CELLS_PER_LINE = 1024;
const TRAFFIC_GRAPH_BOUNDS_PADDING = 1e-3;

function createIntersectionCandidates(lines) {
  const cells = new Map(), cellsByLine = Array.from({ length: lines.length }, () => null), globalLines = [];
  for (let index = 0; index < lines.length; index += 1) {
    const { a, b } = lines[index], padding = TRAFFIC_GRAPH_BOUNDS_PADDING;
    const minX = Math.floor((Math.min(a[0], b[0]) - padding) / TRAFFIC_GRAPH_CELL_SIZE);
    const maxX = Math.floor((Math.max(a[0], b[0]) + padding) / TRAFFIC_GRAPH_CELL_SIZE);
    const minZ = Math.floor((Math.min(a[1], b[1]) - padding) / TRAFFIC_GRAPH_CELL_SIZE);
    const maxZ = Math.floor((Math.max(a[1], b[1]) + padding) / TRAFFIC_GRAPH_CELL_SIZE);
    const width = maxX - minX + 1, height = maxZ - minZ + 1;
    if (![minX, maxX, minZ, maxZ, width, height].every(Number.isSafeInteger)
        || width <= 0 || height <= 0 || width * height > TRAFFIC_GRAPH_MAX_CELLS_PER_LINE) {
      globalLines.push(index);
      continue;
    }
    const lineCells = [];
    for (let cellZ = minZ; cellZ <= maxZ; cellZ += 1) {
      for (let cellX = minX; cellX <= maxX; cellX += 1) {
        const key = `${cellX},${cellZ}`;
        let bucket = cells.get(key);
        if (!bucket) cells.set(key, bucket = []);
        bucket.push(index);
        lineCells.push(key);
      }
    }
    cellsByLine[index] = lineCells;
  }

  return index => {
    if (!cellsByLine[index]) return Array.from({ length: lines.length - index - 1 }, (_, offset) => index + offset + 1);
    const candidates = new Set(globalLines.filter(candidate => candidate > index));
    for (const key of cellsByLine[index]) {
      for (const candidate of cells.get(key)) if (candidate > index) candidates.add(candidate);
    }
    return [...candidates].sort((a, b) => a - b);
  };
}

export function createLocalTrafficGraph(roads) {
  const nodes = new Map(), segments = [], lines = [];
  for (const road of roads) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1], b = road.points[i];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6)
      lines.push({ road, a, b, cuts: [0, 1] });
  }
  const intersectionCandidates = createIntersectionCandidates(lines);
  for (let i = 0; i < lines.length; i++) for (const j of intersectionCandidates(i)) {
    const a = lines[i], b = lines[j];
    if (a.road === b.road || Boolean(a.road.bridge) !== Boolean(b.road.bridge)) continue;
    const ax = a.b[0] - a.a[0], az = a.b[1] - a.a[1];
    const bx = b.b[0] - b.a[0], bz = b.b[1] - b.a[1];
    const cross = ax * bz - az * bx;
    if (Math.abs(cross) < 1e-8) continue;
    const dx = b.a[0] - a.a[0], dz = b.a[1] - a.a[1];
    const t = (dx * bz - dz * bx) / cross, u = (dx * az - dz * ax) / cross;
    if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
      a.cuts.push(Math.max(0, Math.min(1, t)));
      b.cuts.push(Math.max(0, Math.min(1, u)));
    }
  }
  function node(point) {
    const x = Math.round(point[0] * 1e6) / 1e6, z = Math.round(point[1] * 1e6) / 1e6;
    const key = `${x},${z}`;
    if (!nodes.has(key)) nodes.set(key, { x, z, edges: [] });
    return nodes.get(key);
  }
  for (const line of lines) {
    const cuts = line.cuts.sort((a, b) => a - b).filter((cut, i, all) => !i || cut - all[i - 1] > 1e-8);
    const point = t => [line.a[0] + (line.b[0] - line.a[0]) * t, line.a[1] + (line.b[1] - line.a[1]) * t];
    for (let i = 1; i < cuts.length; i++) {
      const a = node(point(cuts[i - 1])), b = node(point(cuts[i]));
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 1e-6) continue;
      const segment = {
        a, b, length,
        roadId: line.road.id,
        sourceRoadId: line.road.sourceRoadId ?? line.road.id,
        roadClass: line.road.roadClass ?? 'local',
        speedLimitKph: Number.isFinite(line.road.speedLimitKph) ? line.road.speedLimitKph : 30,
        ...(Object.hasOwn(line.road,'pavedWidthM') ? {pavedWidthM:line.road.pavedWidthM} : {}),
        laneCount: Number.isInteger(line.road.laneCount) ? line.road.laneCount : 2,
        bridge: Boolean(line.road.bridge),
        roundaboutId: typeof line.road.roundaboutId === 'string' ? line.road.roundaboutId : null,
        roundaboutDirection: line.road.roundaboutDirection === -1 ? -1 : 1,
      };
      segments.push(segment); a.edges.push(segment); b.edges.push(segment);
    }
  }
  return { nodes, segments };
}

/** Select complete authored routes, including split spans and ramps, by stable source ID. */
export function selectRoadsBySourceIds(roads, roadIds) {
  if (!Array.isArray(roads) || !Array.isArray(roadIds)) {
    throw new TypeError('Road selection needs road and source-ID arrays');
  }
  const sources = new Set(roadIds);
  return roads.filter(road => sources.has(road.sourceRoadId ?? road.id));
}

export function createLocalTrafficState(segment, fraction, id) {
  return { segment, from: segment.a, to: segment.b,
    distance: Math.max(0, Math.min(1, fraction)) * segment.length, id, turns: 0 };
}

/** Distribute a fixed vehicle pool over distinct, deterministic local road spans. */
export function createRegionalTrafficAssignments(segmentsByRegion, vehiclesPerRegion, firstId = 0) {
  if (!(segmentsByRegion instanceof Map) || !Number.isInteger(vehiclesPerRegion) || vehiclesPerRegion <= 0
      || !Number.isInteger(firstId) || firstId < 0) {
    throw new TypeError('Regional traffic needs a segment map, a positive population and a non-negative first ID');
  }

  const assignments = [];
  let regionIndex = 0;
  for (const [regionId, segments] of segmentsByRegion) {
    if (typeof regionId !== 'string' || !regionId || !Array.isArray(segments)
        || segments.some(segment => !segment || !Number.isFinite(segment.length) || segment.length <= 30)) {
      throw new TypeError('Regional traffic segments must be named road spans longer than 30 m');
    }
    if (segments.length < vehiclesPerRegion) {
      throw new RangeError(`${regionId} needs at least one distinct road span per traffic vehicle`);
    }

    for (let index = 0; index < vehiclesPerRegion; index += 1) {
      const segmentIndex = Math.floor(index * segments.length / vehiclesPerRegion);
      assignments.push(Object.freeze({
        regionId,
        segment: segments[segmentIndex],
        fraction: 0.14 + ((index * 37 + regionIndex * 19) % 73) / 100,
        id: firstId + assignments.length,
      }));
    }
    regionIndex += 1;
  }
  return Object.freeze(assignments);
}

export function legalTrafficExits(segment, junction, localOnly = false) {
  let candidates = junction.edges.filter(edge => edge !== segment &&
    (!localOnly || edge.inWestbrook !== false));
  if (segment.roundaboutId) {
    // Stay on the authored one-way circulation path or take an exit.
    const direction = segment.roundaboutDirection;
    candidates = candidates.filter(edge => edge.roundaboutId !== segment.roundaboutId
      || (direction > 0 ? edge.a === junction : edge.b === junction));
  } else if (candidates.some(edge => edge.roundaboutId)) {
    // Enter the roundabout in its authored direction; do not U-turn or enter
    // against the flow when leaving an approach.
    candidates = candidates.filter(edge => edge.roundaboutId
      && (edge.roundaboutDirection > 0 ? edge.a === junction : edge.b === junction));
  }
  return candidates;
}

export function advanceLocalTraffic(state, distance) {
  let remaining = Math.max(0, distance);
  while (remaining > 0) {
    const available = state.segment.length - state.distance;
    if (remaining < available) { state.distance += remaining; break; }
    remaining -= available;
    state.distance = state.segment.length;
    const incoming = sampleLocalTrafficPose(state);
    const junction = state.to;
    let candidates = legalTrafficExits(state.segment, junction, state.localOnly);
    const planned = state.responsePlan?.next(state.segment, junction);
    if (planned && candidates.includes(planned)) candidates = [planned];
    if(!state.responsePlan && state.diversion && candidates.includes(state.diversion)){
      candidates=[state.diversion];
      state.diversions=(state.diversions??0)+1;
    }
    state.diversion=null;
    state.lane=null;
    const next = candidates.length ? candidates[(state.id + state.turns++) % candidates.length] : state.segment;
    state.from = junction;
    state.to = next.a === junction ? next.b : next.a;
    state.segment = next;
    state.distance = 0;
    state.incoming = { dx: incoming.dx, dz: incoming.dz };
  }
  return state;
}

// Smooth the lane offset and visual heading over the first metres after a node.
// The centerline state remains authoritative for routing and junction priority.
export function sampleLocalTrafficPose(state, laneOffset = 1.6, transitionLength = 7) {
  const p = sampleLocalTraffic(state);
  let angle = Math.atan2(p.dz, p.dx);
  if (state.incoming && transitionLength > 0) {
    const previous = Math.atan2(state.incoming.dz, state.incoming.dx);
    const delta = Math.atan2(Math.sin(angle - previous), Math.cos(angle - previous));
    const t = Math.max(0, Math.min(1, state.distance / transitionLength));
    angle = previous + delta * t * t * (3 - 2 * t);
  }
  const dx = Math.cos(angle), dz = Math.sin(angle);
  return { x: p.x + dz * laneOffset, z: p.z - dx * laneOffset, dx, dz };
}

export function sampleLocalTraffic(state) {
  const { from, to, segment, distance } = state;
  const fraction = distance / segment.length;
  return { x: from.x + (to.x - from.x) * fraction, z: from.z + (to.z - from.z) * fraction,
    dx: (to.x - from.x) / segment.length, dz: (to.z - from.z) / segment.length };
}

/** Keep a traffic vehicle braking behind a same-lane lead vehicle within the current headway. */
export function hasLocalTrafficLead(vehicle, peers, forwardX, forwardZ) {
  const position = vehicle?.g?.position, segment = vehicle?.route?.segment;
  if (!position || !segment || !Array.isArray(peers)
      || ![position.x, position.z, forwardX, forwardZ].every(Number.isFinite)) return false;
  return peers.some(other => {
    const otherPosition = other?.g?.position;
    if (other === vehicle || other?.route?.segment !== segment || !otherPosition
        || ![otherPosition.x, otherPosition.z].every(Number.isFinite)) return false;
    const offsetX = otherPosition.x - position.x, offsetZ = otherPosition.z - position.z;
    const gap = offsetX * forwardX + offsetZ * forwardZ;
    const lateral = Math.abs(offsetX * forwardZ - offsetZ * forwardX);
    return gap > 0 && gap < 9 && lateral < 2.2;
  });
}

// Reserve turning space early enough to brake before the intersection.
// Include followers on the same arm until the lead car clears its turn.
// IDs break equal-distance ties so two cars never both decide to wait.
export function shouldYieldAtJunction(state, peers) {
  const junction = state.to, distance = state.segment.length - state.distance;
  if (junction.edges.length < 3 || distance > 28) return false;
  for (const other of peers) {
    if (other === state) continue;
    if (other.from === junction && other.distance < 11) {
      // A diversion can pass a queue beyond the intersection. Still yield
      // to any car inside the junction or on the selected exit.
      if(state.diversion && other.segment!==state.diversion && other.distance>=7)continue;
      return true;
    }
    if (other.to !== junction) continue;
    const otherDistance = other.segment.length - other.distance;
    if (otherDistance > 28) continue;
    if (otherDistance < distance - .1 || (Math.abs(otherDistance - distance) <= .1 && other.id < state.id)) return true;
  }
  return false;
}
