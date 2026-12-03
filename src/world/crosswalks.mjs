// Place crossings on approaches to same-grade road intersections. Distances
// are measured along the polyline, so a bend does not break an approach.
export function createCrosswalks(roads, prefix = 'local-westbrook-') {
  const segments = [], lengths = new Map();
  for (const road of roads) {
    let distance = 0;
    for (let i = 1; i < road.points.length; i++) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length) segments.push({ road, ax, az, dx, dz, length, start: distance });
      distance += length;
    }
    lengths.set(road.id, distance);
  }
  const candidates = [];
  function approach(segment, fraction) {
    const along = segment.start + fraction * segment.length;
    for (const sign of [-1, 1]) {
      const target = along + sign * 14;
      if (target < 2 || target > lengths.get(segment.road.id) - 2) continue;
      const part = segments.find(s => s.road === segment.road && target >= s.start && target <= s.start + s.length);
      if (!part) continue;
      const t = (target - part.start) / part.length;
      candidates.push({ roadId: part.road.id, x: part.ax + t * part.dx, z: part.az + t * part.dz,
        dx: part.dx / part.length, dz: part.dz / part.length });
    }
  }
  for (let i = 0; i < segments.length; i++) for (let j = i + 1; j < segments.length; j++) {
    const a = segments[i], b = segments[j];
    if (a.road === b.road || a.road.bridge || b.road.bridge ||
      (!a.road.id.startsWith(prefix) && !b.road.id.startsWith(prefix))) continue;
    const cross = a.dx * b.dz - a.dz * b.dx;
    if (Math.abs(cross) < a.length * b.length * .35) continue;
    const ox = b.ax - a.ax, oz = b.az - a.az;
    const t = (ox * b.dz - oz * b.dx) / cross, u = (ox * a.dz - oz * a.dx) / cross;
    if (t < -1e-8 || t > 1 + 1e-8 || u < -1e-8 || u > 1 + 1e-8) continue;
    if (a.road.id.startsWith(prefix)) approach(a, t);
    if (b.road.id.startsWith(prefix)) approach(b, u);
  }
  const result = [];
  for (const candidate of candidates) {
    if (result.some(other => Math.hypot(other.x - candidate.x, other.z - candidate.z) < 8)) continue;
    // Avoid laying zebra stripes across another carriageway at skewed junctions.
    const blocked = segments.some(s => {
      if (s.road.id === candidate.roadId || s.road.bridge) return false;
      const t = Math.max(0, Math.min(1, ((candidate.x - s.ax) * s.dx + (candidate.z - s.az) * s.dz) / (s.length * s.length)));
      return Math.hypot(candidate.x - s.ax - t * s.dx, candidate.z - s.az - t * s.dz) < 9;
    });
    if (!blocked) result.push(candidate);
  }
  return result;
}
