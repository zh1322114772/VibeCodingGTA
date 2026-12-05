import { VEHICLE_CLASSES } from './vehicle-classes.mjs';

function spaceCandidatesExhaustively(candidates, spacing) {
  const spaced = [];
  for (const candidate of candidates) {
    if (spaced.some(site => Math.hypot(candidate.x - site.x, candidate.z - site.z) < spacing)) continue;
    spaced.push(candidate);
  }
  return spaced;
}

function spaceCandidates(candidates, spacing) {
  if (!Number.isFinite(spacing) || spacing <= 0) return spaceCandidatesExhaustively(candidates, spacing);

  const spaced = [], cells = new Map();
  for (const candidate of candidates) {
    // Non-finite local coordinates never satisfy the original strict distance
    // comparison, so they are retained without entering the spatial index.
    if (!Number.isFinite(candidate.x) || !Number.isFinite(candidate.z)) {
      spaced.push(candidate);
      continue;
    }

    const cellX = Math.floor(candidate.x / spacing), cellZ = Math.floor(candidate.z / spacing);
    if (!Number.isSafeInteger(cellX) || !Number.isSafeInteger(cellZ)) return spaceCandidatesExhaustively(candidates, spacing);
    let tooClose = false;
    for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
      for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
        const nearby = cells.get(`${cellX + dx}:${cellZ + dz}`);
        if (nearby?.some(site => Math.hypot(candidate.x - site.x, candidate.z - site.z) < spacing)) tooClose = true;
      }
    }
    if (tooClose) continue;

    spaced.push(candidate);
    const key = `${cellX}:${cellZ}`, bucket = cells.get(key) ?? [];
    bucket.push(candidate);
    cells.set(key, bucket);
  }
  return spaced;
}

export function generateParkedVehicleSites({ regions, roads, worldToLocal, isLand, isRoad, isBlocked = () => false, count = 150, spacing = 24, roadOffset = 21, sampleStep = 80 }) {
  if (!Array.isArray(regions) || !regions.length || !Array.isArray(roads) || typeof worldToLocal !== 'function'
    || typeof isLand !== 'function' || typeof isRoad !== 'function') return [];
  const candidates = [];
  for (const road of [...roads].sort((a, b) => a.id.localeCompare(b.id))) {
    if (road.bridge) continue;
    for (let i = 1; i < road.points.length; i++) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length < 1) continue;
      const nx = -dz / length, nz = dx / length, steps = Math.max(1, Math.floor(length / sampleStep));
      for (let sample = 0; sample <= steps; sample++) {
        const t = (sample + .5) / (steps + 1), cx = ax + dx * t, cz = az + dz * t;
        for (const side of [-1, 1]) {
          const worldX = cx + nx * roadOffset * side, worldZ = cz + nz * roadOffset * side;
          if (!isLand(worldX, worldZ) || isRoad(worldX, worldZ)) continue;
          const local = worldToLocal(worldX, worldZ);
          if (isBlocked(local.x, local.z)) continue;
          candidates.push({ ...local, worldX, worldZ, yaw: Math.atan2(-dx, dz), roadId: road.id });
        }
      }
    }
  }
  candidates.sort((a, b) => a.roadId.localeCompare(b.roadId) || a.worldX - b.worldX || a.worldZ - b.worldZ);
  const spaced = spaceCandidates(candidates, spacing);
  if (!spaced.length) return [];
  const selected = [spaced[0]], minDistance = new Float64Array(spaced.length).fill(Infinity);
  const used = new Uint8Array(spaced.length); used[0] = 1;
  while (selected.length < Math.min(count, spaced.length)) {
    const last = selected[selected.length - 1]; let farthestIndex = -1, farthestDistance = -1;
    for (let i = 0; i < spaced.length; i++) {
      if (used[i]) continue;
      const candidate = spaced[i], d = Math.hypot(candidate.worldX - last.worldX, candidate.worldZ - last.worldZ);
      minDistance[i] = Math.min(minDistance[i], d);
      if (minDistance[i] > farthestDistance) { farthestDistance = minDistance[i]; farthestIndex = i; }
    }
    if (farthestIndex < 0) break;
    used[farthestIndex] = 1; selected.push(spaced[farthestIndex]);
  }
  return selected.map((site, index) => {
    const region = regions.reduce((nearest, candidate) => {
      const d = Math.hypot(site.worldX - candidate.center[0], site.worldZ - candidate.center[1]);
      return d < nearest.distance ? { id: candidate.id, distance: d } : nearest;
    }, { id: regions[0].id, distance: Infinity });
    return { id: `parked-${String(index + 1).padStart(3, '0')}`, regionId: region.id, x: site.x, z: site.z, yaw: site.yaw, classId: VEHICLE_CLASSES[index % VEHICLE_CLASSES.length].id };
  });
}
