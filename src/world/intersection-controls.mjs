import { createLocalTrafficGraph } from './local-traffic.mjs';

const SIGNAL_ROAD_CLASSES = new Set(['arterial', 'boulevard', 'main-street']);
const COLLECTOR_CLASSES = new Set(['collector']);
const ROAD_PRIORITY = Object.freeze({
  highway: 5,
  arterial: 4,
  boulevard: 4,
  'main-street': 4,
  collector: 3,
  rural: 2,
  scenic: 2,
  mountain: 2,
  local: 1,
  ramp: 0,
});
const axisThreshold = Math.SQRT1_2;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function roadSourcesById(roads) {
  const roadBySourceId = new Map();
  for (const road of roads) {
    roadBySourceId.set(road.sourceRoadId ?? road.id, road);
  }
  return roadBySourceId;
}

export function trafficNodeKey(point) {
  if (!Number.isFinite(point?.x) || !Number.isFinite(point?.z)) return null;
  const x = Math.round(point.x * 1e6) / 1e6;
  const z = Math.round(point.z * 1e6) / 1e6;
  return `${x},${z}`;
}

/** Plan signals on urban, same-grade junctions where a major street meets another road, or where four approaches meet. */
export function createTrafficSignalPlan(roads, { regionIds = ['downtown', 'neon-mile', 'port-azure'] } = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Traffic signal planning needs a road array');
  const allowedRegions = new Set(regionIds);
  const roadById = roadSourcesById(roads);
  const { nodes } = createLocalTrafficGraph(roads);
  const plan = [];

  for (const node of nodes.values()) {
    if (node.edges.length < 3) continue;
    const sourceRoadIds = [...new Set(node.edges.map(edge => edge.sourceRoadId))];
    if (sourceRoadIds.length < 2 || sourceRoadIds.some(id => id.toLowerCase().includes('roundabout'))) continue;

    const sourceRoads = sourceRoadIds.map(id => roadById.get(id)).filter(Boolean);
    if (node.edges.some(edge => edge.bridge) || sourceRoads.some(road => road.bridge)) continue;
    const regions = [...new Set(sourceRoads.map(road => road.from).filter(Boolean))];
    if (!regions.some(region => allowedRegions.has(region))) continue;

    const majorEdges = node.edges.filter(edge => SIGNAL_ROAD_CLASSES.has(edge.roadClass));
    // A three-arm collector junction is still a busy urban crossing even when
    // no arterial reaches it. Keep this narrow: local streets and rural roads
    // do not gain signals from this rule.
    const collectorT = node.edges.length === 3
      && node.edges.every(edge => COLLECTOR_CLASSES.has(edge.roadClass));
    if (!majorEdges.length && node.edges.length < 4 && !collectorT) continue;
    const primaryEdge = majorEdges[0] ?? node.edges.reduce((best, edge) =>
      (ROAD_PRIORITY[edge.roadClass] ?? 1) > (ROAD_PRIORITY[best.roadClass] ?? 1) ? edge : best);
    const primaryNeighbor = primaryEdge.a === node ? primaryEdge.b : primaryEdge.a;
    const primaryLength = Math.hypot(primaryNeighbor.x - node.x, primaryNeighbor.z - node.z);
    if (primaryLength < 1e-6) continue;
    const primaryAxis = {
      x: (primaryNeighbor.x - node.x) / primaryLength,
      z: (primaryNeighbor.z - node.z) / primaryLength,
    };
    const key = trafficNodeKey(node);
    const phaseOffset = (Math.abs(Math.round(node.x * 17 + node.z * 31)) % 2000) / 100;
    const approaches = node.edges.map(edge => {
      const neighbor = edge.a === node ? edge.b : edge.a;
      const length = Math.hypot(neighbor.x - node.x, neighbor.z - node.z);
      const outward = length > 1e-6
        ? { x: (neighbor.x - node.x) / length, z: (neighbor.z - node.z) / length }
        : { x: 0, z: 0 };
      const alignment = Math.abs(outward.x * primaryAxis.x + outward.z * primaryAxis.z);
      return {
        outward,
        axis: alignment >= axisThreshold ? 0 : 1,
        roadClass: edge.roadClass,
        laneCount: edge.laneCount,
      };
    });

    plan.push({ key, x: node.x, z: node.z, regions, sourceRoadIds, phaseOffset, primaryAxis, approaches });
  }

  return plan.sort((a, b) => a.x - b.x || a.z - b.z);
}

/** Return a coordinated light state with a one-second all-red clearance interval. */
export function trafficSignalPhase(control, travelDirection, simulationTimeSeconds) {
  if (!control || !travelDirection || !Number.isFinite(simulationTimeSeconds)) return 'uncontrolled';
  const length = Math.hypot(travelDirection.x, travelDirection.z);
  if (length < 1e-6) return 'uncontrolled';
  const alignment = Math.abs(
    (travelDirection.x / length) * control.primaryAxis.x
      + (travelDirection.z / length) * control.primaryAxis.z,
  );
  const axis = alignment >= axisThreshold ? 0 : 1;
  const phase = ((simulationTimeSeconds + control.phaseOffset + axis * 10) % 20 + 20) % 20;
  return phase < 7 ? 'green' : phase < 9 ? 'yellow' : 'red';
}

/** Stop a vehicle before a red light or a yellow it can still safely stop for. */
export function shouldStopForTrafficSignal(control, route, simulationTimeSeconds, {
  stopDistance = 18,
  yellowCommitDistance = 6,
} = {}) {
  if (!control || !route?.segment || trafficNodeKey(route.to) !== control.key) return false;
  const remaining = route.segment.length - route.distance;
  if (remaining < 0 || remaining > clamp(stopDistance, 0, 100)) return false;
  const direction = { x: route.to.x - route.from.x, z: route.to.z - route.from.z };
  const phase = trafficSignalPhase(control, direction, simulationTimeSeconds);
  return phase === 'red' || (phase === 'yellow' && remaining > clamp(yellowCommitDistance, 0, stopDistance));
}

/** Plan stop controls on low-priority approaches to rural, same-grade junctions. */
export function createRuralStopPlan(roads, {
  regionIds = ['golden-valley', 'redstone', 'silver-lake', 'pinewood', 'northern-range', 'west-cape'],
} = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Rural stop planning needs a road array');
  const allowedRegions = new Set(regionIds);
  const roadById = roadSourcesById(roads);
  const { nodes } = createLocalTrafficGraph(roads);
  const plan = [];

  for (const node of nodes.values()) {
    if (node.edges.length < 3 || node.edges.some(edge => edge.bridge || edge.roadClass === 'ramp')) continue;
    const sourceRoadIds = [...new Set(node.edges.map(edge => edge.sourceRoadId))];
    if (sourceRoadIds.length < 2 || sourceRoadIds.some(id => id.toLowerCase().includes('roundabout'))) continue;
    const sourceRoads = sourceRoadIds.map(id => roadById.get(id)).filter(Boolean);
    const regions = [...new Set(sourceRoads.map(road => road.from).filter(Boolean))];
    if (!regions.some(region => allowedRegions.has(region))) continue;

    const priority = Math.max(...node.edges.map(edge => ROAD_PRIORITY[edge.roadClass] ?? 1));
    const minorEdges = node.edges.filter(edge => (ROAD_PRIORITY[edge.roadClass] ?? 1) < priority);
    const controlledEdges = minorEdges.length ? minorEdges : node.edges;
    const approaches = controlledEdges.map(edge => {
      const neighbor = edge.a === node ? edge.b : edge.a;
      const length = Math.hypot(neighbor.x - node.x, neighbor.z - node.z);
      return {
        outward: length > 1e-6
          ? { x: (neighbor.x - node.x) / length, z: (neighbor.z - node.z) / length }
          : { x: 0, z: 0 },
        roadClass: edge.roadClass,
        laneCount: edge.laneCount,
      };
    }).filter(approach => Math.hypot(approach.outward.x, approach.outward.z) > 0);
    if (!approaches.length) continue;
    plan.push({ key: trafficNodeKey(node), x: node.x, z: node.z, regions, approaches });
  }

  return plan.sort((a, b) => a.x - b.x || a.z - b.z);
}

/** Make an AI vehicle pause at a rural stop sign, then release it after a short full stop. */
export function shouldStopForRuralControl(control, route, simulationTimeSeconds, vehicle, {
  approachDistance = 15,
  dwellSeconds = 1.1,
  stopSpeed = 0.35,
} = {}) {
  if (!route?.to || !Number.isFinite(simulationTimeSeconds) || !vehicle
      || !Number.isFinite(vehicle.currentSpeed)) return false;
  const key = trafficNodeKey(route.to);
  if (vehicle.ruralStopKey && vehicle.ruralStopKey !== key) {
    vehicle.ruralStopKey = null;
    vehicle.ruralStopReleaseAt = 0;
  }
  if (!control || control.key !== key || !Number.isFinite(route.segment?.length)
      || !Number.isFinite(route.distance)) return false;
  const approachLength = Math.hypot(route.from?.x - route.to.x, route.from?.z - route.to.z);
  if (!Number.isFinite(approachLength) || approachLength < 1e-6) return false;
  const outward = {
    x: (route.from.x - route.to.x) / approachLength,
    z: (route.from.z - route.to.z) / approachLength,
  };
  const controlledApproach = control.approaches.some(approach =>
    approach.roadClass === route.segment.roadClass
      && outward.x * approach.outward.x + outward.z * approach.outward.z > 0.94);
  if (!controlledApproach) return false;
  const remaining = route.segment.length - route.distance;
  if (remaining < 0 || remaining > clamp(approachDistance, 0, 100)) return false;
  if (vehicle.ruralStopKey !== key) {
    vehicle.ruralStopKey = key;
    vehicle.ruralStopReleaseAt = Infinity;
  }
  if (vehicle.currentSpeed > clamp(stopSpeed, 0, 10)) return true;
  if (!Number.isFinite(vehicle.ruralStopReleaseAt)) {
    vehicle.ruralStopReleaseAt = simulationTimeSeconds + clamp(dwellSeconds, 0, 10);
    return true;
  }
  return simulationTimeSeconds < vehicle.ruralStopReleaseAt;
}
