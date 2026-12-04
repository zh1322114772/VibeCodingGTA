const URBAN_REGIONS = new Set(['downtown', 'neon-mile', 'port-azure']);

function lineQuad(centerA, centerB, normalA, normalB, offset, halfWidth) {
  return [
    [centerA[0] + normalA[0] * (offset - halfWidth), centerA[1] + normalA[1] * (offset - halfWidth)],
    [centerB[0] + normalB[0] * (offset - halfWidth), centerB[1] + normalB[1] * (offset - halfWidth)],
    [centerB[0] + normalB[0] * (offset + halfWidth), centerB[1] + normalB[1] * (offset + halfWidth)],
    [centerA[0] + normalA[0] * (offset + halfWidth), centerA[1] + normalA[1] * (offset + halfWidth)],
  ];
}

/** Build road-width-aware urban lane lines in shared world coordinates. */
export function createUrbanLaneMarkings(roads, {
  roadHalfWidth,
  nearJunction = () => false,
  junctionClearance = 14,
} = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Roads must be an array');
  if (typeof roadHalfWidth !== 'function') throw new TypeError('Road half-width function is required');
  if (typeof nearJunction !== 'function') throw new TypeError('Junction test must be a function');
  if (!Number.isFinite(junctionClearance) || junctionClearance < 0) throw new RangeError('Junction clearance must be non-negative');

  const markings = [];
  const addSegment = (road, kind, offset, width, from, to, pointAt) => {
    const divisions = Math.max(1, Math.ceil((to - from) / 4));
    for (let index = 0; index < divisions; index += 1) {
      const start = from + (to - from) * index / divisions;
      const end = from + (to - from) * (index + 1) / divisions;
      const a = pointAt(start), middle = pointAt((start + end) / 2), b = pointAt(end);
      if (nearJunction(road, middle.x, middle.z)) continue;
      markings.push(Object.freeze({
        roadId: road.id,
        kind,
        points: Object.freeze(lineQuad([a.x, a.z], [b.x, b.z], [a.nx, a.nz], [b.nx, b.nz], offset, width / 2)
          .map(point => Object.freeze(point))),
      }));
    }
  };

  for (const road of roads) {
    if (road.bridge || !(road.markingPattern || road.sidewalk || road.id?.startsWith('local-westbrook-'))) continue;
    const halfWidth = roadHalfWidth(road);
    if (!Number.isFinite(halfWidth) || halfWidth <= 1) throw new RangeError(`Road ${road.id ?? '(unknown)'} has an invalid half-width`);
    const segments = [];
    let length = 0;
    for (let index = 1; index < road.points.length; index += 1) {
      const [ax, az] = road.points[index - 1], [bx, bz] = road.points[index];
      const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
      if (segmentLength < 1e-6) continue;
      segments.push({ ax, az, dx, dz, length: segmentLength, start: length });
      length += segmentLength;
    }
    if (length < junctionClearance * 2 + 8) continue;

    let segmentIndex = 0;
    const pointAt = distance => {
      while (segmentIndex < segments.length - 1 && distance > segments[segmentIndex].start + segments[segmentIndex].length) segmentIndex += 1;
      const segment = segments[segmentIndex];
      const t = Math.max(0, Math.min(1, (distance - segment.start) / segment.length));
      const nx = -segment.dz / segment.length, nz = segment.dx / segment.length;
      return { x: segment.ax + segment.dx * t, z: segment.az + segment.dz * t, nx, nz };
    };

    const start = junctionClearance, end = length - junctionClearance;
    const pattern = road.markingPattern ?? road.roadClass ?? 'local';
    const laneCount = Number.isInteger(road.laneCount) && road.laneCount >= 2
      ? road.laneCount : pattern === 'boulevard' ? 4 : 2;
    const shoulderWidth = Number.isFinite(road.shoulderWidthM) ? road.shoulderWidthM : 0.25;
    const solidCenter = ['highway', 'ramp', 'arterial', 'boulevard', 'collector', 'industrial', 'mountain'].includes(pattern);
    const edgeOffset = Math.max(1, halfWidth - Math.max(shoulderWidth, 0.25));

    if (solidCenter) {
      addSegment(road, 'yellow', -.12, .12, start, end, pointAt);
      addSegment(road, 'yellow', .12, .12, start, end, pointAt);
    } else {
      const dashLength = 4.2, period = 11.2;
      for (let station = start; station + dashLength <= end; station += period) {
        addSegment(road, 'yellow', 0, .12, station, station + dashLength, pointAt);
      }
    }

    if (!['local', 'street'].includes(pattern)) {
      addSegment(road, 'white', -edgeOffset, .11, start, end, pointAt);
      addSegment(road, 'white', edgeOffset, .11, start, end, pointAt);
    }

    if (laneCount >= 4) {
      const usableHalfWidth = Math.max(0, halfWidth - shoulderWidth);
      const dividerOffset = usableHalfWidth * 2 / laneCount;
      const dashLength = 3.4, period = 9.2;
      for (const offset of [-dividerOffset, dividerOffset]) {
        for (let station = start; station + dashLength <= end; station += period) {
          addSegment(road, 'white', offset, .105, station, station + dashLength, pointAt);
        }
      }
    }
  }

  return Object.freeze(markings);
}
