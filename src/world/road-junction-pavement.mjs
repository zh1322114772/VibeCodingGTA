function pointKey(x, z) {
  return `${Math.round(x * 10) / 10}:${Math.round(z * 10) / 10}`;
}

function cross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function convexHull(points) {
  const sorted = [...new Map(points.map(point => [pointKey(point[0], point[1]), point]))
    .values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return [];

  const lower = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), point) <= 1e-6) lower.pop();
    lower.push(point);
  }

  const upper = [];
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const point = sorted[index];
    while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), point) <= 1e-6) upper.pop();
    upper.push(point);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

/** Fill the small asphalt gaps where same-grade authored carriageways meet. */
export function createRoadJunctionPavementPatches(roads, { roadHalfWidth } = {}) {
  if (!Array.isArray(roads) || typeof roadHalfWidth !== 'function') {
    throw new TypeError('Road junction pavement needs roads and a width sampler');
  }

  const junctions = new Map();
  const getJunction = point => {
    const key = pointKey(point[0], point[1]);
    let junction = junctions.get(key);
    if (!junction) {
      junction = { x: point[0], z: point[1], arms: [] };
      junctions.set(key, junction);
    }
    return junction;
  };

  for (const road of roads) {
    if (road.bridge || road.roadClass === 'ramp' || !Array.isArray(road.points) || road.points.length < 2) continue;
    const halfWidth = roadHalfWidth(road);
    if (!Number.isFinite(halfWidth) || halfWidth <= 0) continue;

    for (let index = 0; index < road.points.length; index += 1) {
      const point = road.points[index];
      const junction = getJunction(point);
      for (const neighborIndex of [index - 1, index + 1]) {
        if (neighborIndex < 0 || neighborIndex >= road.points.length) continue;
        const neighbor = road.points[neighborIndex];
        const dx = neighbor[0] - point[0], dz = neighbor[1] - point[1];
        const length = Math.hypot(dx, dz);
        if (length < 1e-6) continue;
        junction.arms.push({ x: dx / length, z: dz / length, halfWidth, roadId: road.id });
      }
    }
  }

  const patches = [];
  for (const junction of junctions.values()) {
    const arms = [];
    for (const arm of junction.arms) {
      const duplicate = arms.find(other => arm.x * other.x + arm.z * other.z > 0.999);
      if (duplicate) {
        duplicate.halfWidth = Math.max(duplicate.halfWidth, arm.halfWidth);
        duplicate.roadIds.add(arm.roadId);
      } else {
        arms.push({ ...arm, roadIds: new Set([arm.roadId]) });
      }
    }
    if (arms.length < 3) continue;

    const edgePoints = [];
    for (const arm of arms) {
      const normalX = -arm.z, normalZ = arm.x;
      edgePoints.push(
        [junction.x + normalX * arm.halfWidth, junction.z + normalZ * arm.halfWidth],
        [junction.x - normalX * arm.halfWidth, junction.z - normalZ * arm.halfWidth],
      );
    }
    const corners = convexHull(edgePoints);
    if (corners.length < 3) continue;
    let twiceArea = 0;
    for (let index = 0; index < corners.length; index += 1) {
      const a = corners[index], b = corners[(index + 1) % corners.length];
      twiceArea += a[0] * b[1] - b[0] * a[1];
    }
    if (Math.abs(twiceArea) < 1) continue;

    patches.push(Object.freeze({
      center: Object.freeze([junction.x, junction.z]),
      corners: Object.freeze(corners.map(point => Object.freeze(point))),
      roadIds: Object.freeze([...new Set(arms.flatMap(arm => [...arm.roadIds]))].sort()),
    }));
  }

  return Object.freeze(patches);
}
