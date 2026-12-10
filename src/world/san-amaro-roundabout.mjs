import { createLocalTrafficGraph } from './local-traffic.mjs';
import { roadHalfWidth } from './road-surface.mjs';

const STEPS = 48;
const round = value => Math.round(value * 1e6) / 1e6;
const freezePoints = points => Object.freeze(points.map(point => Object.freeze(point)));

export const SAN_AMARO_ROUNDABOUT_ID = 'local-san-amaro-airfield-roundabout';
export const SAN_AMARO_ROUNDABOUT_CENTER = Object.freeze([2400, -900]);
export const SAN_AMARO_ROUNDABOUT_RADIUS = 42;
export const SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS = 30;

export function sanAmaroRoundaboutPoint(index) {
  if (!Number.isInteger(index) || index < 0 || index >= STEPS) {
    throw new RangeError('San Amaro roundabout point index must be within the authored loop');
  }
  const angle = Math.PI * 2 * index / STEPS;
  return Object.freeze([
    round(SAN_AMARO_ROUNDABOUT_CENTER[0] + SAN_AMARO_ROUNDABOUT_RADIUS * Math.cos(angle)),
    round(SAN_AMARO_ROUNDABOUT_CENTER[1] + SAN_AMARO_ROUNDABOUT_RADIUS * Math.sin(angle)),
  ]);
}

export const SAN_AMARO_ROUNDABOUT_POINTS = Object.freeze([
  ...Array.from({ length: STEPS }, (_, index) => sanAmaroRoundaboutPoint(index)),
  sanAmaroRoundaboutPoint(0),
]);
export const SAN_AMARO_ROUNDABOUT_ISLAND_POINTS = Object.freeze(
  Array.from({ length: STEPS }, (_, index) => {
    const angle = Math.PI * 2 * index / STEPS;
    return Object.freeze([
      round(SAN_AMARO_ROUNDABOUT_CENTER[0] + SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS * Math.cos(angle)),
      round(SAN_AMARO_ROUNDABOUT_CENTER[1] + SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS * Math.sin(angle)),
    ]);
  }),
);

// Local-world centerpiece layout. Every footprint radius is a conservative
// horizontal bound including geometry scale, so renderers and tests can keep
// the complete memorial and planting inside the authored collision island.
export function createSanAmaroIslandLandscaping() {
  const features = [Object.freeze({
    id: 'airfield-aviation-memorial', kind: 'memorial', x: 0, z: 0,
    footprintRadius: 6.4, height: 8.4,
  })];
  const beds = 12;
  for (let index = 0; index < beds; index += 1) {
    const angle = Math.PI * 2 * index / beds;
    const radius = 18;
    const x = round(Math.cos(angle) * radius);
    const z = round(Math.sin(angle) * radius);
    const rotation = round(angle);
    features.push(Object.freeze({
      id: `airfield-memorial-bed-${index}`, kind: 'bed', x, z, rotation,
      width: 4, depth: 2.4, footprintRadius: Math.hypot(2, 1.2), height: .42,
    }));
    for (const side of [-1, 1]) {
      const offset = side * .8;
      const shrubX = round(x + Math.cos(angle) * offset - Math.sin(angle) * side * .45);
      const shrubZ = round(z + Math.sin(angle) * offset + Math.cos(angle) * side * .45);
      features.push(Object.freeze({
        id: `airfield-memorial-shrub-${index}-${side}`, kind: 'shrub', x: shrubX, z: shrubZ,
        footprintRadius: .68, height: .9,
      }));
      const flowerOffset = side * .46;
      const flowerX = round(x - Math.sin(angle) * flowerOffset);
      const flowerZ = round(z + Math.cos(angle) * flowerOffset);
      features.push(Object.freeze({
        id: `airfield-memorial-flowers-${index}-${side}`, kind: 'flowers', x: flowerX, z: flowerZ,
        footprintRadius: .44, height: .48,
      }));
    }
  }
  return Object.freeze(features);
}

export const SAN_AMARO_ISLAND_LANDSCAPING = createSanAmaroIslandLandscaping();

// Six exits are intentionally spaced around the circle. Regional arterial
// routes and terminal/service access enter at separate nodes instead of
// sharing the old airfield center point.
export const SAN_AMARO_ROUNDABOUT_GATES = Object.freeze({
  airportLoop: sanAmaroRoundaboutPoint(0),
  terminal: sanAmaroRoundaboutPoint(8),
  palmHeights: sanAmaroRoundaboutPoint(16),
  pinewood: sanAmaroRoundaboutPoint(24),
  westHangar: sanAmaroRoundaboutPoint(32),
  eastService: sanAmaroRoundaboutPoint(40),
});

function triangle(tip, baseCenter, direction, width) {
  const length = Math.hypot(direction.x, direction.z) || 1;
  const dx = direction.x / length, dz = direction.z / length;
  const rightX = dz, rightZ = -dx;
  return [
    [tip.x, tip.z],
    [baseCenter.x + rightX * width / 2, baseCenter.z + rightZ * width / 2],
    [baseCenter.x - rightX * width / 2, baseCenter.z - rightZ * width / 2],
  ];
}

/** Mark each roundabout entry with a yield line and three approach-facing triangles. */
export function createSanAmaroRoundaboutMarkings(roads) {
  if (!Array.isArray(roads)) throw new TypeError('Roundabout marking needs a road array');
  const roundaboutRoad = roads.find(road => road.id === SAN_AMARO_ROUNDABOUT_ID);
  if (!roundaboutRoad) return Object.freeze([]);
  const graph = createLocalTrafficGraph(roads);
  const ringId = roundaboutRoad.sourceRoadId ?? roundaboutRoad.id;
  const ringHalfWidth = roadHalfWidth(roundaboutRoad);
  const markings = [];

  for (const [key, node] of graph.nodes) {
    const ringEdges = node.edges.filter(edge => edge.sourceRoadId === ringId);
    const approaches = node.edges.filter(edge => edge.sourceRoadId !== ringId);
    if (ringEdges.length !== 2 || approaches.length !== 1) continue;
    const edge = approaches[0];
    const neighbor = edge.a === node ? edge.b : edge.a;
    const length = Math.hypot(neighbor.x - node.x, neighbor.z - node.z);
    if (length < 1e-6) continue;
    const outward = { x: (neighbor.x - node.x) / length, z: (neighbor.z - node.z) / length };
    const halfWidth = roadHalfWidth(edge);
    const lineDistance = Math.min(8, length * 0.45);
    const center = { x: node.x + outward.x * lineDistance, z: node.z + outward.z * lineDistance };
    const right = { x: outward.z, z: -outward.x };
    const line = [
      [center.x - right.x * halfWidth, center.z - right.z * halfWidth],
      [center.x + right.x * halfWidth, center.z + right.z * halfWidth],
    ];
    const triangleTip = { x: node.x + outward.x * (ringHalfWidth + 1.5), z: node.z + outward.z * (ringHalfWidth + 1.5) };
    const triangleBase = { x: node.x + outward.x * (ringHalfWidth + 5.5), z: node.z + outward.z * (ringHalfWidth + 5.5) };
    const triangles = [-1, 0, 1].map(lane => triangle(
      { x: triangleBase.x + right.x * lane * 1.55, z: triangleBase.z + right.z * lane * 1.55 },
      { x: triangleTip.x + right.x * lane * 1.55, z: triangleTip.z + right.z * lane * 1.55 },
      outward,
      1.1,
    ));
    markings.push(Object.freeze({ key, x: node.x, z: node.z, roadId: edge.sourceRoadId, outward: Object.freeze(outward), line: freezePoints(line), triangles: Object.freeze(triangles.map(freezePoints)) }));
  }

  return Object.freeze(markings.sort((a, b) => a.x - b.x || a.z - b.z));
}

