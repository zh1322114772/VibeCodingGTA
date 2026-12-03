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
