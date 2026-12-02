import { REGIONS, ROAD_EDGES } from './manifest.mjs';

export function roadLengthMeters(edges = ROAD_EDGES) {
  return edges.reduce((total, edge) => {
    let length = 0;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1];
      const [bx, bz] = edge.points[i];
      length += Math.hypot(bx - ax, bz - az);
    }
    return total + length;
  }, 0);
}

export function connectedRegionIds(regions = REGIONS, edges = ROAD_EDGES) {
  if (!regions.length) return new Set();
  const adjacency = new Map(regions.map(({ id }) => [id, new Set()]));
  for (const edge of edges) {
    if (!adjacency.has(edge.from) || !adjacency.has(edge.to)) continue;
    adjacency.get(edge.from).add(edge.to);
    adjacency.get(edge.to).add(edge.from);
  }
  const visited = new Set();
  const queue = [regions[0].id];
  while (queue.length) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);
    for (const next of adjacency.get(id) || []) if (!visited.has(next)) queue.push(next);
  }
  return visited;
}
