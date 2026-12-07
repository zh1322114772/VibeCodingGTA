const DEFAULT_SIDEWALK_WIDTH = 2;
const DEFAULT_CURB_INSET = 0.15;
const MIN_CORNER_ANGLE = 35 * Math.PI / 180;
const MAX_CORNER_ANGLE = 150 * Math.PI / 180;

function pointKey(x, z) {
  return `${Math.round(x * 10) / 10}:${Math.round(z * 10) / 10}`;
}

function angleDistance(a, b) {
  const delta = Math.abs(a - b) % (Math.PI * 2);
  return Math.min(delta, Math.PI * 2 - delta);
}

function intersectSidewalkOffsets(node, first, firstOffset, second, secondOffset) {
  const firstNormal = [-first.uz, first.ux];
  const secondNormal = [second.uz, -second.ux];
  const firstPoint = [node.x + firstNormal[0] * firstOffset, node.z + firstNormal[1] * firstOffset];
  const secondPoint = [node.x + secondNormal[0] * secondOffset, node.z + secondNormal[1] * secondOffset];
  const dx = secondPoint[0] - firstPoint[0], dz = secondPoint[1] - firstPoint[1];
  const determinant = first.ux * second.uz - first.uz * second.ux;
  const alongFirst = (dx * second.uz - dz * second.ux) / determinant;
  return [firstPoint[0] + first.ux * alongFirst, firstPoint[1] + first.uz * alongFirst];
}

function pointInPolygon(x, z, corners) {
  let inside = false;
  for (let index = 0, previous = corners.length - 1; index < corners.length; previous = index, index += 1) {
    const [xi, zi] = corners[index], [xj, zj] = corners[previous];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function apronIsOnLand(corners, isLand) {
  if (!corners.every(([x, z]) => isLand(x, z))) return false;
  for (let edge = 0; edge < corners.length; edge += 1) {
    const [ax, az] = corners[edge], [bx, bz] = corners[(edge + 1) % corners.length];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az));
    for (let step = 1; step < steps; step += 1) {
      const t = step / steps;
      if (!isLand(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
  }
  const minX = Math.min(...corners.map(([x]) => x)), maxX = Math.max(...corners.map(([x]) => x));
  const minZ = Math.min(...corners.map(([, z]) => z)), maxZ = Math.max(...corners.map(([, z]) => z));
  for (let x = minX + .5; x < maxX; x += 1) for (let z = minZ + .5; z < maxZ; z += 1) {
    if (pointInPolygon(x, z, corners) && !isLand(x, z)) return false;
  }
  return true;
}

/** Build sidewalk corner panels from shared endpoints in the authored road graph. */
export function createIntersectionAprons(roads, {
  includeRoad = edge => Boolean(edge.sidewalk),
  includeCorner = () => true,
  roadHalfWidth,
  sidewalkWidth = DEFAULT_SIDEWALK_WIDTH,
  curbInset = DEFAULT_CURB_INSET,
  isLand = () => true,
} = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Intersection aprons need a road list');
  if (typeof includeRoad !== 'function' || typeof includeCorner !== 'function'
      || typeof roadHalfWidth !== 'function' || typeof isLand !== 'function') {
    throw new TypeError('Intersection aprons need road, corner, width, and land functions');
  }
  if (!Number.isFinite(sidewalkWidth) || sidewalkWidth <= 0 || !Number.isFinite(curbInset) || curbInset < 0) {
    throw new RangeError('Intersection apron dimensions must be positive and finite');
  }

  const junctions = new Map();
  const segments = [];
  const nodeAt = (x, z) => {
    const key = pointKey(x, z);
    let node = junctions.get(key);
    if (!node) {
      node = { x, z, arms: [] };
      junctions.set(key, node);
    }
    return node;
  };
  const addArm = (node, edge, ux, uz) => {
    const halfWidth = roadHalfWidth(edge);
    if (!Number.isFinite(halfWidth) || halfWidth <= 0) throw new RangeError(`Invalid road width for ${edge.id}`);
    node.arms.push({ edge, edgeIds: [edge.id], angle: Math.atan2(uz, ux), ux, uz, halfWidth,
      hasSidewalk: Boolean(edge.sidewalk) });
  };

  for (const edge of roads) {
    if (edge.bridge || !includeRoad(edge) || !Array.isArray(edge.points) || edge.points.length < 2) continue;
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length < 1e-6) continue;
      segments.push({ edge, ax, az, bx, bz, dx, dz, length, minX: Math.min(ax, bx), maxX: Math.max(ax, bx), minZ: Math.min(az, bz), maxZ: Math.max(az, bz) });
    }
  }

  for (let firstIndex = 0; firstIndex < segments.length; firstIndex += 1) {
    const first = segments[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < segments.length; secondIndex += 1) {
      const second = segments[secondIndex];
      if (first.edge === second.edge || first.maxX < second.minX - .01 || second.maxX < first.minX - .01
        || first.maxZ < second.minZ - .01 || second.maxZ < first.minZ - .01) continue;
      const cross = first.dx * second.dz - first.dz * second.dx;
      if (Math.abs(cross) < first.length * second.length * .35) continue;
      const ox = second.ax - first.ax, oz = second.az - first.az;
      const firstT = (ox * second.dz - oz * second.dx) / cross;
      const secondT = (ox * first.dz - oz * first.dx) / cross;
      if (firstT < -1e-7 || firstT > 1 + 1e-7 || secondT < -1e-7 || secondT > 1 + 1e-7) continue;

      const x = first.ax + first.dx * firstT, z = first.az + first.dz * firstT;
      const node = nodeAt(x, z);
      const addSegmentDirections = (segment, t) => {
        const endpointTolerance = 1e-6;
        if (t > endpointTolerance && t < 1 - endpointTolerance) {
          const ux = segment.dx / segment.length, uz = segment.dz / segment.length;
          addArm(node, segment.edge, -ux, -uz);
          addArm(node, segment.edge, ux, uz);
          return;
        }

        // A polyline vertex is a junction arm even though the two adjoining
        // segments belong to the same road edge. Pairwise intersection
        // discovery skips same-edge segments, so collect every segment that
        // terminates at this node when another road meets the vertex.
        for (const incident of segments) {
          if (incident.edge !== segment.edge) continue;
          const startsAtNode = Math.hypot(incident.ax - node.x, incident.az - node.z) < .11;
          const endsAtNode = Math.hypot(incident.bx - node.x, incident.bz - node.z) < .11;
          if (!startsAtNode && !endsAtNode) continue;
          const ux = incident.dx / incident.length, uz = incident.dz / incident.length;
          if (startsAtNode) addArm(node, incident.edge, ux, uz);
          if (endsAtNode) addArm(node, incident.edge, -ux, -uz);
        }
      };
      addSegmentDirections(first, firstT);
      addSegmentDirections(second, secondT);
    }
  }

  const aprons = [];
  for (const node of junctions.values()) {
    const arms = [];
    for (const arm of node.arms) {
      const existing = arms.find(other => angleDistance(other.angle, arm.angle) < 12 * Math.PI / 180);
      if (existing) {
        const hasSidewalk = existing.hasSidewalk || arm.hasSidewalk;
        const edgeIds = [...new Set([...existing.edgeIds, ...arm.edgeIds])];
        if (arm.halfWidth > existing.halfWidth) Object.assign(existing, arm);
        existing.hasSidewalk = hasSidewalk;
        existing.edgeIds = edgeIds;
        continue;
      }
      arms.push(arm);
    }
    if (arms.length < 3) continue;
    arms.sort((a, b) => a.angle - b.angle);

    for (let index = 0; index < arms.length; index += 1) {
      const first = arms[index], second = arms[(index + 1) % arms.length];
      if (!includeCorner(first, second, node)) continue;
      let angle = (second.angle - first.angle + Math.PI * 2) % (Math.PI * 2);
      if (angle < MIN_CORNER_ANGLE || angle > MAX_CORNER_ANGLE) continue;
      // A bent polyline can meet another street at one of its vertices. Its
      // two same-edge arms still need a return on the inside of the bend;
      // straight through arms remain excluded by the corner-angle limits.
      const sine = Math.sin(angle);
      if (sine < .5) continue;

      // Match the rendered sidewalk strips: each boundary is perpendicular to
      // its road centerline at half-width + curb inset, then one walk-width out.
      const firstInner = first.halfWidth + curbInset;
      const secondInner = second.halfWidth + curbInset;
      const firstOuter = firstInner + sidewalkWidth;
      const secondOuter = secondInner + sidewalkWidth;
      const corner = (firstOffset, secondOffset) =>
        intersectSidewalkOffsets(node, first, firstOffset, second, secondOffset);
      const corners = [
        corner(firstInner, secondInner),
        corner(firstOuter, secondInner),
        corner(firstOuter, secondOuter),
        corner(firstInner, secondOuter),
      ];
      if (!apronIsOnLand(corners, isLand)) continue;
      aprons.push(Object.freeze({
        id: `apron-${pointKey(node.x, node.z)}-${index}`,
        center: Object.freeze([node.x, node.z]),
        roadIds: Object.freeze([...new Set([...first.edgeIds, ...second.edgeIds])]),
        corners: Object.freeze(corners.map(point => Object.freeze(point))),
      }));
    }
  }

  return Object.freeze(aprons);
}
