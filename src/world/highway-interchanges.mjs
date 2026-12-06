import { withRoadClass } from './road-classes.mjs';

const frozenPoints = points => Object.freeze(points.map(point => Object.freeze(point)));

export const HIGHWAY_INTERCHANGE_PLANS = Object.freeze([
  Object.freeze({
    id: 'westbrook-south-suburban-interchange',
    highwayId: 'ring-westbrook-golden-valley',
    crossingRoadId: 'local-westbrook-southwest-loop',
    point: Object.freeze([-1857.067669, 841.804511]),
  }),
  Object.freeze({
    id: 'golden-valley-field-interchange',
    highwayId: 'ring-westbrook-golden-valley',
    crossingRoadId: 'local-golden-valley-outer-field-lane',
    point: Object.freeze([-2443.203176, 422.897089]),
  }),
  Object.freeze({
    id: 'golden-valley-orchard-interchange',
    highwayId: 'ring-westbrook-golden-valley',
    crossingRoadId: 'local-golden-valley-orchard-loop-west',
    point: Object.freeze([-2914.938396, -144.815187]),
    accessRamps: false,
  }),
  Object.freeze({
    id: 'redstone-main-street-interchange',
    highwayId: 'ring-golden-valley-redstone',
    crossingRoadId: 'local-redstone-main-street',
    point: Object.freeze([-3457.119228, -1988.00827]),
    rampLengthM: 150,
  }),
  Object.freeze({
    id: 'golden-valley-field-expressway',
    highwayId: 'port-westbrook-access-highway',
    crossingRoadId: 'local-golden-valley-outer-field-lane',
    point: Object.freeze([-2420.39, 505.84]),
    halfSpanM: 230,
    accessRamps: false,
  }),
  Object.freeze({
    id: 'west-cape-westbrook-expressway',
    highwayId: 'port-westbrook-access-highway',
    crossingRoadId: 'west-cape-westbrook',
    point: Object.freeze([-3233.98, 2337.89]),
    halfSpanM: 420,
    rampJoinDistanceM: 80,
  }),
  Object.freeze({
    id: 'port-azure-terminal-expressway',
    highwayId: 'port-westbrook-access-highway',
    crossingRoadId: 'local-port-azure-container-terminal-loop',
    point: Object.freeze([-454.928, 3246.479]),
    halfSpanM: 400,
  }),
]);

function measurePolyline(points) {
  const segments = [];
  let length = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [ax, az] = points[index - 1], [bx, bz] = points[index];
    const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
    if (segmentLength < 1e-8) continue;
    segments.push({ ax, az, bx, bz, dx, dz, length: segmentLength, start: length });
    length += segmentLength;
  }
  return { points, segments, length };
}

function projectToPolyline(line, [x, z]) {
  let nearest = null;
  for (const segment of line.segments) {
    const t = Math.max(0, Math.min(1,
      ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / (segment.length * segment.length)));
    const px = segment.ax + segment.dx * t, pz = segment.az + segment.dz * t;
    const distance = Math.hypot(x - px, z - pz);
    if (!nearest || distance < nearest.distance) {
      nearest = {
        distance,
        station: segment.start + segment.length * t,
        tangent: [segment.dx / segment.length, segment.dz / segment.length],
        projected: [px, pz],
      };
    }
  }
  if (!nearest) throw new RangeError('Interchange roads need non-degenerate centerlines');
  return nearest;
}

function pointAtStation(line, station) {
  const s = Math.max(0, Math.min(line.length, station));
  for (const segment of line.segments) {
    if (s <= segment.start + segment.length + 1e-8) {
      const t = Math.max(0, Math.min(1, (s - segment.start) / segment.length));
      return [segment.ax + segment.dx * t, segment.az + segment.dz * t];
    }
  }
  return line.points.at(-1).slice(0, 2);
}

function tangentAtStation(line, station) {
  const s = Math.max(0, Math.min(line.length, station));
  const segment = line.segments.find(part => s <= part.start + part.length + 1e-8) ?? line.segments.at(-1);
  return [segment.dx / segment.length, segment.dz / segment.length];
}

function slicePolyline(line, start, end) {
  const points = [pointAtStation(line, start)];
  let station = 0;
  for (let index = 1; index < line.points.length; index += 1) {
    station += Math.hypot(line.points[index][0] - line.points[index - 1][0],
      line.points[index][1] - line.points[index - 1][1]);
    if (station > start + 1e-6 && station < end - 1e-6) points.push(line.points[index].slice(0, 2));
  }
  points.push(pointAtStation(line, end));
  return points.filter((point, index) => !index || Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) > 1e-6);
}

function cubicBezier(start, controlA, controlB, end, steps = 20) {
  const points = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps, u = 1 - t;
    points.push([
      u ** 3 * start[0] + 3 * u * u * t * controlA[0] + 3 * u * t * t * controlB[0] + t ** 3 * end[0],
      u ** 3 * start[1] + 3 * u * u * t * controlA[1] + 3 * u * t * t * controlB[1] + t ** 3 * end[1],
    ]);
  }
  return points;
}

function assertLandPolyline(points, isLand, id) {
  for (let index = 1; index < points.length; index += 1) {
    const [ax, az] = points[index - 1], [bx, bz] = points[index];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 20));
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      if (!isLand(ax + (bx - ax) * t, az + (bz - az) * t)) {
        throw new RangeError(`${id} leaves land at its authored ramp geometry`);
      }
    }
  }
}

function profiledThrough(edge, id, points) {
  const { bridge, deckOffsetM, rampLengthM, interchangeId, interchangeRole, ...base } = edge;
  return withRoadClass({ ...base, id, sourceRoadId: edge.sourceRoadId ?? edge.id, points: frozenPoints(points) }, edge.roadClass);
}

function profiledOverpass(edge, plan, points) {
  const { bridge, deckOffsetM, rampLengthM, interchangeId, interchangeRole, ...base } = edge;
  return withRoadClass({
    ...base,
    id: `${plan.id}-overpass`,
    sourceRoadId: edge.sourceRoadId ?? edge.id,
    points: frozenPoints(points),
    bridge: true,
    deckOffsetM: plan.deckOffsetM ?? 4.2,
    rampLengthM: plan.rampLengthM ?? 120,
    interchangeId: plan.id,
    interchangeRole: 'overpass',
  }, edge.roadClass);
}

function createRamp(edge, plan, id, start, end, controlA, controlB, side) {
  return withRoadClass({
    id,
    sourceRoadId: edge.sourceRoadId ?? edge.id,
    from: edge.from,
    to: edge.to,
    kind: 'ramp',
    points: frozenPoints(cubicBezier(start, controlA, controlB, end)),
    interchangeId: plan.id,
    interchangeRole: 'access-ramp',
    interchangeSide: side,
  }, 'ramp');
}

/** Split existing highways at real centerline crossings and connect both sides with ground-level access ramps. */
export function createHighwayInterchanges(roads, plans = HIGHWAY_INTERCHANGE_PLANS, { isLand = () => true } = {}) {
  if (!Array.isArray(roads) || !Array.isArray(plans) || typeof isLand !== 'function') {
    throw new TypeError('Interchanges need a road list, authored plans, and a land sampler');
  }
  const roadsById = new Map(roads.map(edge => [edge.id, edge]));
  const highwayPlans = new Map();
  const prepared = [];
  const seenIds = new Set();

  for (const plan of plans) {
    if (!plan?.id || seenIds.has(plan.id) || !Array.isArray(plan.point) || plan.point.length !== 2
        || !plan.point.every(Number.isFinite)) throw new TypeError('Interchange plans need unique IDs and finite crossing points');
    seenIds.add(plan.id);
    const highway = roadsById.get(plan.highwayId), crossingRoad = roadsById.get(plan.crossingRoadId);
    if (!highway || !crossingRoad || highway.roadClass !== 'highway' || highway.bridge) {
      throw new RangeError(`${plan.id} must reference a ground-level authored highway and a crossing road`);
    }
    const highwayLine = measurePolyline(highway.points), crossingLine = measurePolyline(crossingRoad.points);
    const highwayCrossing = projectToPolyline(highwayLine, plan.point);
    const roadCrossing = projectToPolyline(crossingLine, plan.point);
    if (highwayCrossing.distance > 2 || roadCrossing.distance > 2
        || Math.hypot(highwayCrossing.projected[0] - roadCrossing.projected[0],
          highwayCrossing.projected[1] - roadCrossing.projected[1]) > 2) {
      throw new RangeError(`${plan.id} does not match a real shared centerline crossing`);
    }
    const angle = Math.acos(Math.min(1, Math.abs(
      highwayCrossing.tangent[0] * roadCrossing.tangent[0] + highwayCrossing.tangent[1] * roadCrossing.tangent[1])));
    if (angle < Math.PI / 6) throw new RangeError(`${plan.id} needs a distinct crossing angle`);

    const halfSpan = plan.halfSpanM ?? 180;
    const joinDistance = plan.rampJoinDistanceM ?? 120;
    const start = highwayCrossing.station - halfSpan, end = highwayCrossing.station + halfSpan;
    const hasAccessRamps = plan.accessRamps !== false;
    if (!Number.isFinite(halfSpan) || !Number.isFinite(joinDistance) || halfSpan < 120 || joinDistance < 40
        || start <= 0 || end >= highwayLine.length
        || (hasAccessRamps && (roadCrossing.station - joinDistance <= 0
          || roadCrossing.station + joinDistance >= crossingLine.length))) {
      throw new RangeError(`${plan.id} lacks enough through-road and cross-road length for safe ramps`);
    }
    const interval = { plan, highway, highwayLine, crossingRoad, crossingLine, start, end,
      highwayCrossing, roadCrossing, halfSpan, joinDistance, hasAccessRamps };
    const list = highwayPlans.get(highway.id) ?? [];
    list.push(interval);
    highwayPlans.set(highway.id, list);
    prepared.push(interval);
  }

  for (const list of highwayPlans.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let index = 1; index < list.length; index += 1) {
      if (list[index].start < list[index - 1].end + 80) {
        throw new RangeError(`${list[index].plan.id} overlaps another interchange on the same highway`);
      }
    }
  }

  const output = [];
  for (const edge of roads) {
    const interchanges = highwayPlans.get(edge.id);
    if (!interchanges) {
      output.push(edge);
      continue;
    }
    const line = measurePolyline(edge.points);
    let cursor = 0, throughIndex = 0;
    const throughId = () => throughIndex++ === 0 ? edge.id : `${edge.id}-through-${throughIndex}`;
    for (const interchange of interchanges) {
      const approach = slicePolyline(line, cursor, interchange.start);
      if (approach.length >= 2) output.push(profiledThrough(edge, throughId(), approach));
      const overpass = profiledOverpass(edge, interchange.plan,
        slicePolyline(line, interchange.start, interchange.end));
      output.push(overpass);
      interchange.overpass = overpass;
      cursor = interchange.end;
    }
    const departure = slicePolyline(line, cursor, line.length);
    if (departure.length >= 2) output.push(profiledThrough(edge, throughId(), departure));
  }

  for (const interchange of prepared) {
    const { plan, highway, highwayLine, crossingRoad, crossingLine, start, end, halfSpan, joinDistance,
      highwayCrossing, roadCrossing } = interchange;
    if (!interchange.hasAccessRamps) continue;
    const hStart = pointAtStation(highwayLine, start), hEnd = pointAtStation(highwayLine, end);
    const hTangent = tangentAtStation(highwayLine, highwayCrossing.station);
    const roadBefore = pointAtStation(crossingLine, roadCrossing.station - joinDistance);
    const roadAfter = pointAtStation(crossingLine, roadCrossing.station + joinDistance);
    const cTangentBefore = tangentAtStation(crossingLine, roadCrossing.station - joinDistance);
    const cTangentAfter = tangentAtStation(crossingLine, roadCrossing.station + joinDistance);
    const bend = 0.62;
    const roadApproachControl = (start, end, tangent) => {
      if (plan.id !== 'west-cape-westbrook-expressway') {
        return [end[0] - tangent[0] * joinDistance * bend,
          end[1] - tangent[1] * joinDistance * bend];
      }
      const normal = [-tangent[1], tangent[0]];
      const side = Math.sign((start[0] - end[0]) * normal[0] + (start[1] - end[1]) * normal[1]) || 1;
      return [end[0] + normal[0] * side * joinDistance * bend,
        end[1] + normal[1] * side * joinDistance * bend];
    };
    const westRamp = createRamp(highway, plan, `${plan.id}-west-ramp`, hStart, roadBefore,
      [hStart[0] + hTangent[0] * halfSpan * bend, hStart[1] + hTangent[1] * halfSpan * bend],
      roadApproachControl(hStart, roadBefore, cTangentBefore), 'west');
    const eastRamp = createRamp(highway, plan, `${plan.id}-east-ramp`, hEnd, roadAfter,
      [hEnd[0] - hTangent[0] * halfSpan * bend, hEnd[1] - hTangent[1] * halfSpan * bend],
      roadApproachControl(hEnd, roadAfter, cTangentAfter), 'east');
    assertLandPolyline(westRamp.points, isLand, westRamp.id);
    assertLandPolyline(eastRamp.points, isLand, eastRamp.id);
    output.push(westRamp, eastRamp);
  }

  return Object.freeze(output);
}
