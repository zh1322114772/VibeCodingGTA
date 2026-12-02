import { REGIONS, ROAD_EDGES } from './manifest.mjs';

function lineLength(points) {
  let distance = 0;
  for (let i = 1; i < points.length; i += 1) distance += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return distance;
}

function nearestRegionId(point, regions) {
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

/** Route through the connected regional road graph, then connect to the destination's local road point. */
export function planRegionalRoute(origin, destination, roads = ROAD_EDGES, regions = REGIONS) {
  if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z) || !destination?.center || !regions.some(region => region.id === destination.regionId)) return null;
  const originRegion = nearestRegionId(origin, regions);
  const destinationRegion = destination.regionId;
  const adjacency = new Map(regions.map(region => [region.id, []]));
  for (const edge of roads) {
    if (edge.from === edge.to || !adjacency.has(edge.from) || !adjacency.has(edge.to)) continue;
    const distance = lineLength(edge.points);
    adjacency.get(edge.from).push({ regionId: edge.to, edge, distance });
    adjacency.get(edge.to).push({ regionId: edge.from, edge, distance });
  }

  const distances = new Map(regions.map(region => [region.id, Infinity]));
  const previous = new Map();
  const remaining = new Set(regions.map(region => region.id));
  distances.set(originRegion, 0);
  while (remaining.size) {
    let current = null;
    let best = Infinity;
    for (const regionId of remaining) {
      const distance = distances.get(regionId);
      if (distance < best) {
        current = regionId;
        best = distance;
      }
    }
    if (current === null || !Number.isFinite(best)) break;
    if (current === destinationRegion) break;
    remaining.delete(current);
    for (const neighbor of adjacency.get(current) ?? []) {
      if (!remaining.has(neighbor.regionId)) continue;
      const candidate = best + neighbor.distance;
      if (candidate >= distances.get(neighbor.regionId)) continue;
      distances.set(neighbor.regionId, candidate);
      previous.set(neighbor.regionId, { regionId: current, edge: neighbor.edge });
    }
  }
  if (originRegion !== destinationRegion && !previous.has(destinationRegion)) return null;

  const reversed = [];
  let current = destinationRegion;
  while (current !== originRegion) {
    const step = previous.get(current);
    if (!step) return null;
    reversed.push({ from: step.regionId, to: current, edge: step.edge });
    current = step.regionId;
  }
  const path = reversed.reverse();
  const points = [[origin.x, origin.z]];
  const originEntry = regions.find(region => region.id === originRegion).entry;
  points.push([...originEntry]);
  for (const step of path) {
    const edgePoints = step.edge.from === step.from ? step.edge.points : step.edge.points.slice().reverse();
    points.push(...edgePoints.map(point => [...point]));
  }
  points.push([...destination.center]);
  const compact = points.filter((point, index) => index === 0 || Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) > 0.01);
  return Object.freeze({
    originRegion,
    destinationRegion,
    edgeIds: Object.freeze(path.map(step => step.edge.id)),
    distanceMeters: lineLength(compact),
    points: Object.freeze(compact.map(point => Object.freeze(point))),
  });
}
