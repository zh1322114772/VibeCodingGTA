// Build a graph from authored polyline vertices. Shared coordinates join roads.
export function createLocalTrafficGraph(roads) {
  const nodes = new Map(), segments = [];
  function node(point) {
    const key = `${point[0]},${point[1]}`;
    if (!nodes.has(key)) nodes.set(key, { x: point[0], z: point[1], edges: [] });
    return nodes.get(key);
  }
  for (const road of roads) for (let i = 1; i < road.points.length; i++) {
    const a = node(road.points[i - 1]), b = node(road.points[i]);
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (!length) continue;
    const segment = { a, b, length, roadId: road.id };
    segments.push(segment); a.edges.push(segment); b.edges.push(segment);
  }
  return { nodes, segments };
}

export function createLocalTrafficState(segment, fraction, id) {
  return { segment, from: segment.a, to: segment.b,
    distance: Math.max(0, Math.min(1, fraction)) * segment.length, id, turns: 0 };
}

export function advanceLocalTraffic(state, distance) {
  let remaining = Math.max(0, distance);
  while (remaining > 0) {
    const available = state.segment.length - state.distance;
    if (remaining < available) { state.distance += remaining; break; }
    remaining -= available;
    const junction = state.to, candidates = junction.edges.filter(edge => edge !== state.segment);
    const next = candidates.length ? candidates[(state.id + state.turns++) % candidates.length] : state.segment;
    state.from = junction;
    state.to = next.a === junction ? next.b : next.a;
    state.segment = next;
    state.distance = 0;
  }
  return state;
}

export function sampleLocalTraffic(state) {
  const { from, to, segment, distance } = state;
  const fraction = distance / segment.length;
  return { x: from.x + (to.x - from.x) * fraction, z: from.z + (to.z - from.z) * fraction,
    dx: (to.x - from.x) / segment.length, dz: (to.z - from.z) / segment.length };
}

// Yield to a vehicle already leaving this junction, or to the closest approach.
// IDs break equal-distance ties so two cars never both decide to wait.
export function shouldYieldAtJunction(state, peers) {
  const junction = state.to, distance = state.segment.length - state.distance;
  if (junction.edges.length < 3 || distance > 14) return false;
  for (const other of peers) {
    if (other === state) continue;
    if (other.from === junction && other.distance < 11) return true;
    if (other.to !== junction || other.segment === state.segment) continue;
    const otherDistance = other.segment.length - other.distance;
    if (otherDistance > 14) continue;
    if (otherDistance < distance - .1 || (Math.abs(otherDistance - distance) <= .1 && other.id < state.id)) return true;
  }
  return false;
}
