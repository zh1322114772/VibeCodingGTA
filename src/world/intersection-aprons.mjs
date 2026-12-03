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

/** Build sidewalk corner panels from shared endpoints in the authored road graph. */
export function createIntersectionAprons(roads, {
  includeRoad = edge => Boolean(edge.sidewalk),
  roadHalfWidth,
  sidewalkWidth = DEFAULT_SIDEWALK_WIDTH,
  curbInset = DEFAULT_CURB_INSET,
  isLand = () => true,
} = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Intersection aprons need a road list');
  if (typeof includeRoad !== 'function' || typeof roadHalfWidth !== 'function' || typeof isLand !== 'function') {
    throw new TypeError('Intersection aprons need road, width, and land functions');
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
    node.arms.push({ edge, angle: Math.atan2(uz, ux), ux, uz, halfWidth });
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
        const ux = segment.dx / segment.length, uz = segment.dz / segment.length;
        if (t > 1e-6) addArm(node, segment.edge, -ux, -uz);
        if (t < 1 - 1e-6) addArm(node, segment.edge, ux, uz);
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
        if (arm.halfWidth > existing.halfWidth) Object.assign(existing, arm);
        continue;
      }
      arms.push(arm);
    }
    if (arms.length < 3) continue;
    arms.sort((a, b) => a.angle - b.angle);

    for (let index = 0; index < arms.length; index += 1) {
      const first = arms[index], second = arms[(index + 1) % arms.length];
      let angle = (second.angle - first.angle + Math.PI * 2) % (Math.PI * 2);
      if (angle < MIN_CORNER_ANGLE || angle > MAX_CORNER_ANGLE) continue;
      const sine = Math.sin(angle);
      if (sine < .5) continue;

      // Offset along each road ray far enough to clear the other road's curb.
      const firstInner = (second.halfWidth + curbInset) / sine;
      const secondInner = (first.halfWidth + curbInset) / sine;
      const apronDepth = sidewalkWidth / sine;
      const firstOuter = firstInner + apronDepth;
      const secondOuter = secondInner + apronDepth;
      const corner = (firstDistance, secondDistance) => [
        node.x + first.ux * firstDistance + second.ux * secondDistance,
        node.z + first.uz * firstDistance + second.uz * secondDistance,
      ];
      const corners = [
        corner(firstInner, secondInner),
        corner(firstOuter, secondInner),
        corner(firstOuter, secondOuter),
        corner(firstInner, secondOuter),
      ];
      if (!corners.every(([x, z]) => isLand(x, z))) continue;
      aprons.push(Object.freeze({
        id: `apron-${pointKey(node.x, node.z)}-${index}`,
        center: Object.freeze([node.x, node.z]),
        roadIds: Object.freeze([first.edge.id, second.edge.id]),
        corners: Object.freeze(corners.map(point => Object.freeze(point))),
      }));
    }
  }

  return Object.freeze(aprons);
}
