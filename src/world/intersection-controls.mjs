import { createLocalTrafficGraph } from './local-traffic.mjs';
import { bridgeDeckOffsetAtStation, roadHalfWidth } from './road-surface.mjs';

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
const opposingApproachDot = -Math.cos(15 * Math.PI / 180);
const sameApproachDot = Math.cos(5 * Math.PI / 180);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function assignConflictSafePhases(approaches, primaryAxis) {
  const remaining = new Set(approaches.map((_, index) => index));
  const groups = [];
  while (remaining.size) {
    const seed = [...remaining].sort((left, right) => {
      const a = approaches[left].outward, b = approaches[right].outward;
      return Math.abs(b.x * primaryAxis.x + b.z * primaryAxis.z)
        - Math.abs(a.x * primaryAxis.x + a.z * primaryAxis.z);
    })[0];
    remaining.delete(seed);
    const outward = approaches[seed].outward;
    const group = [seed];
    for (const index of [...remaining]) {
      const candidate = approaches[index].outward;
      if (outward.x * candidate.x + outward.z * candidate.z >= sameApproachDot) {
        group.push(index);
        remaining.delete(index);
      }
    }
    const opposing = [...remaining]
      .map(index => ({ index, dot: outward.x * approaches[index].outward.x + outward.z * approaches[index].outward.z }))
      .filter(candidate => candidate.dot <= opposingApproachDot)
      .sort((a, b) => a.dot - b.dot)[0];
    if (opposing) {
      const opposingDirection = approaches[opposing.index].outward;
      for (const index of [...remaining]) {
        const candidate = approaches[index].outward;
        if (opposingDirection.x * candidate.x + opposingDirection.z * candidate.z >= sameApproachDot) {
          group.push(index);
          remaining.delete(index);
        }
      }
    }
    groups.push(group);
  }
  groups.forEach((group, phase) => group.forEach(index => { approaches[index].phase = phase; }));
  return groups.length;
}

function roadSourcesById(roads) {
  const roadBySourceId = new Map();
  for (const road of roads) {
    roadBySourceId.set(road.sourceRoadId ?? road.id, road);
  }
  return roadBySourceId;
}

function isLevelBridgeEndpoint(edge, node, roadBySourceId) {
  const road = roadBySourceId.get(edge.sourceRoadId);
  if (!road?.bridge || !Array.isArray(road.points) || road.points.length < 2) return false;
  const first = road.points[0], last = road.points.at(-1);
  const matches = point => Math.abs(point[0] - node.x) <= 1e-6
    && Math.abs(point[1] - node.z) <= 1e-6;
  const atStart = matches(first), atEnd = matches(last);
  if (!atStart && !atEnd) return false;
  const totalLength = road.points.slice(1).reduce((length, point, index) =>
    length + Math.hypot(point[0] - road.points[index][0], point[1] - road.points[index][1]), 0);
  if (totalLength < 1e-6) return false;
  return bridgeDeckOffsetAtStation(atStart ? 0 : totalLength, totalLength) <= 1e-6;
}

export function trafficNodeKey(point) {
  if (!Number.isFinite(point?.x) || !Number.isFinite(point?.z)) return null;
  const x = Math.round(point.x * 1e6) / 1e6;
  const z = Math.round(point.z * 1e6) / 1e6;
  return `${x},${z}`;
}

/** Find entry nodes where an authored one-way roundabout meets its approaches. */
export function createRoundaboutYieldPlan(roads) {
  if (!Array.isArray(roads)) throw new TypeError('Roundabout yield planning needs a road array');
  const graph = createLocalTrafficGraph(roads);
  const plan = [];
  for (const node of graph.nodes.values()) {
    const ringIds = [...new Set(node.edges.map(edge => edge.roundaboutId).filter(Boolean))];
    if (ringIds.length !== 1) continue;
    const roundaboutId = ringIds[0];
    const ringEdges = node.edges.filter(edge => edge.roundaboutId === roundaboutId);
    const approaches = node.edges.filter(edge => edge.roundaboutId !== roundaboutId);
    if (ringEdges.length !== 2 || !approaches.length) continue;
    plan.push({
      key: trafficNodeKey(node),
      x: node.x,
      z: node.z,
      roundaboutId,
      approachRoadIds: [...new Set(approaches.map(edge => edge.sourceRoadId))],
      circulatingRoadId: roundaboutId,
    });
  }
  return plan.sort((a, b) => a.x - b.x || a.z - b.z);
}

/** Yield at a roundabout entry only while a vehicle is already circulating through it. */
export function shouldYieldForRoundabout(control, route, peers, {
  yieldDistance = 14,
  circulatingClearanceDistance = 24,
} = {}) {
  if (!control || !route?.segment || !Array.isArray(peers)
      || route.segment.roundaboutId === control.roundaboutId
      || trafficNodeKey(route.to) !== control.key) return false;
  const remaining = route.segment.length - route.distance;
  if (remaining < 0 || remaining > clamp(yieldDistance, 0, 100)) return false;
  const clearance = clamp(circulatingClearanceDistance, 0, 200);
  return peers.some(peer => {
    const peerRoute = peer?.route ?? peer;
    if (!peerRoute || peerRoute === route || peerRoute.segment?.roundaboutId !== control.roundaboutId) return false;
    if (![peerRoute.from?.x, peerRoute.from?.z, peerRoute.to?.x, peerRoute.to?.z,
      peerRoute.segment.length, peerRoute.distance].every(Number.isFinite) || peerRoute.segment.length <= 0) return false;
    const fraction = clamp(peerRoute.distance / peerRoute.segment.length, 0, 1);
    const x = peerRoute.from.x + (peerRoute.to.x - peerRoute.from.x) * fraction;
    const z = peerRoute.from.z + (peerRoute.to.z - peerRoute.from.z) * fraction;
    return Math.hypot(x - control.x, z - control.z) <= clearance;
  });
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
    // Bridge spans stay outside at-grade signal planning, but a road may end
    // at a level landing where it joins ordinary surface approaches. Only
    // admit that node when every bridge edge is an authored, zero-offset road
    // endpoint; bridge crossings through a junction remain disconnected.
    if (node.edges.some(edge => edge.bridge && !isLevelBridgeEndpoint(edge, node, roadById))) continue;
    const regions = [...new Set(sourceRoads.map(road => road.from).filter(Boolean))];
    const majorEdges = node.edges.filter(edge => SIGNAL_ROAD_CLASSES.has(edge.roadClass));
    const majorRoadIds = new Set(majorEdges.map(edge => edge.sourceRoadId));
    if (!regions.some(region => allowedRegions.has(region))) continue;
    // A three-arm collector junction is still a busy urban crossing even when
    // no arterial reaches it. Keep this narrow: local streets and rural roads
    // do not gain signals from this rule.
    const collectorT = node.edges.length === 3
      && node.edges.every(edge => COLLECTOR_CLASSES.has(edge.roadClass));
    const urbanNeighborhoodT = node.edges.length === 3
      && regions.some(region => allowedRegions.has(region))
      && node.edges.every(edge => ['street', 'collector'].includes(edge.roadClass));
    // A local driveway or cul-de-sac meeting a through arterial is not a
    // signal warrant by itself. Three-arm nodes need multiple public roads or
    // the explicit busy urban T policy. Keep a safety controller on larger
    // urban knots even when all approaches are local streets.
    const signalWarrant = node.edges.length === 3
      ? collectorT || urbanNeighborhoodT || majorRoadIds.size >= 2 || (majorEdges.length > 0
        && node.edges.some(edge => ['street', 'collector'].includes(edge.roadClass)))
      : node.edges.length >= 4;
    if (!signalWarrant) continue;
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
        phase: 0,
        roadClass: edge.roadClass,
        laneCount: edge.laneCount,
      };
    });
    const phaseCount = assignConflictSafePhases(approaches, primaryAxis);
    plan.push({ key, x: node.x, z: node.z, regions, sourceRoadIds, phaseOffset, primaryAxis, phaseCount, approaches });
  }

  return plan.sort((a, b) => a.x - b.x || a.z - b.z);
}

/** Return a coordinated light state with a one-second all-red clearance interval. */
export function trafficSignalPhase(control, travelDirection, simulationTimeSeconds) {
  if (!control || !travelDirection || !Number.isFinite(simulationTimeSeconds)) return 'uncontrolled';
  const length = Math.hypot(travelDirection.x, travelDirection.z);
  if (length < 1e-6) return 'uncontrolled';
  const direction = { x: travelDirection.x / length, z: travelDirection.z / length };
  let approach = null, alignment = -1;
  for (const candidate of control.approaches ?? []) {
    const score = Math.abs(direction.x * candidate.outward.x + direction.z * candidate.outward.z);
    if (score > alignment) { alignment = score; approach = candidate; }
  }
  if (!approach || alignment < .8) return 'uncontrolled';
  const phaseCount = Math.max(1, control.phaseCount ?? 2);
  const cycleSeconds = Math.max(20, phaseCount * 4);
  const phaseDuration = cycleSeconds / phaseCount;
  const yellowSeconds = phaseCount === 2 ? 2 : 1;
  const greenSeconds = Math.max(1, phaseDuration - yellowSeconds - 1);
  const elapsed = ((simulationTimeSeconds + (control.phaseOffset ?? 0)) % cycleSeconds + cycleSeconds) % cycleSeconds;
  const activePhase = Math.floor(elapsed / phaseDuration);
  const withinPhase = elapsed - activePhase * phaseDuration;
  if (activePhase !== approach.phase) return 'red';
  return withinPhase < greenSeconds ? 'green'
    : withinPhase < greenSeconds + yellowSeconds ? 'yellow' : 'red';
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
    if (node.edges.length < 3 || node.edges.some(edge => edge.roadClass === 'ramp')) continue;
    const bridgeEdges = node.edges.filter(edge => edge.bridge);
    if (bridgeEdges.some(edge => !isLevelBridgeEndpoint(edge, node, roadById))) continue;
    const sourceRoadIds = [...new Set(node.edges.map(edge => edge.sourceRoadId))];
    if (sourceRoadIds.length < 2 || sourceRoadIds.some(id => id.toLowerCase().includes('roundabout'))) continue;
    const sourceRoads = sourceRoadIds.map(id => roadById.get(id)).filter(Boolean);
    if (sourceRoads.some(road => road.turnaround)) continue;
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
        halfWidthM: roadHalfWidth(edge),
      };
    }).filter(approach => Math.hypot(approach.outward.x, approach.outward.z) > 0);
    if (!approaches.length) continue;
    plan.push({ key: trafficNodeKey(node), x: node.x, z: node.z, regions, approaches });
  }

  return plan.sort((a, b) => a.x - b.x || a.z - b.z);
}

/** Place a rural stop sign on the driver's right shoulder before the junction. */
export function ruralStopSignPlacement(node, approach, {
  setbackMeters = 12,
  shoulderClearanceMeters = 0.85,
} = {}) {
  if (![node?.x, node?.z, approach?.outward?.x, approach?.outward?.z,
    approach?.halfWidthM, setbackMeters, shoulderClearanceMeters].every(Number.isFinite)
      || approach.halfWidthM <= 0 || setbackMeters <= 0 || shoulderClearanceMeters < 0) {
    throw new RangeError('Rural stop-sign placement needs a junction, road approach and finite dimensions');
  }

  const length = Math.hypot(approach.outward.x, approach.outward.z);
  if (length < 1e-6) throw new RangeError('Rural stop-sign approach must have a direction');
  const outwardX = approach.outward.x / length;
  const outwardZ = approach.outward.z / length;
  const rightX = outwardZ;
  const rightZ = -outwardX;
  const lateralOffset = approach.halfWidthM + shoulderClearanceMeters;
  return Object.freeze({
    x: node.x + outwardX * setbackMeters + rightX * lateralOffset,
    z: node.z + outwardZ * setbackMeters + rightZ * lateralOffset,
    yaw: Math.atan2(-outwardX, -outwardZ),
    setbackMeters,
    lateralOffset,
    halfWidthM: approach.halfWidthM,
  });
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
