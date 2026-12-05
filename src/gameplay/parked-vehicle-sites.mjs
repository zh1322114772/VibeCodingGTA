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

const DEFAULT_ROAD_INDEX_CELL_SIZE = 250;
const DEFAULT_ROAD_INDEX_HALF_WIDTH = 8;
const MAX_ROAD_INDEX_CELL_RANGE = 16;
const MAX_ROAD_INDEX_CELLS_PER_SEGMENT = 256;

function segmentCellRange(segment, cellSize, halfWidth) {
  if (![segment.ax, segment.az, segment.bx, segment.bz].every(Number.isFinite)) return null;
  const minCellX = Math.floor((Math.min(segment.ax, segment.bx) - halfWidth) / cellSize);
  const maxCellX = Math.floor((Math.max(segment.ax, segment.bx) + halfWidth) / cellSize);
  const minCellZ = Math.floor((Math.min(segment.az, segment.bz) - halfWidth) / cellSize);
  const maxCellZ = Math.floor((Math.max(segment.az, segment.bz) + halfWidth) / cellSize);
  if (![minCellX, maxCellX, minCellZ, maxCellZ].every(Number.isSafeInteger)) return null;
  const rangeX = maxCellX - minCellX + 1, rangeZ = maxCellZ - minCellZ + 1;
  if (rangeX <= 0 || rangeZ <= 0 || rangeX > MAX_ROAD_INDEX_CELL_RANGE
      || rangeZ > MAX_ROAD_INDEX_CELL_RANGE || rangeX * rangeZ > MAX_ROAD_INDEX_CELLS_PER_SEGMENT) return null;
  return { minCellX, maxCellX, minCellZ, maxCellZ };
}

/** Index road segments for the same 8 m corridor query used by isWorldRoad. */
export function createParkedVehicleRoadIndex(roads, {
  cellSize = DEFAULT_ROAD_INDEX_CELL_SIZE,
  halfWidth = DEFAULT_ROAD_INDEX_HALF_WIDTH,
} = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Parked-vehicle road index needs a road array');
  if (!Number.isFinite(cellSize) || cellSize <= 0 || !Number.isFinite(halfWidth) || halfWidth < 0) {
    throw new RangeError('Parked-vehicle road index dimensions must be finite and nonnegative');
  }

  const segments = [], cells = new Map(), fallbackSegments = [];
  for (const road of roads) {
    for (let index = 1; index < road.points.length; index += 1) {
      const [ax, az] = road.points[index - 1], [bx, bz] = road.points[index];
      const segment = { ax, az, bx, bz };
      segments.push(segment);
      const range = segmentCellRange(segment, cellSize, halfWidth);
      if (!range) {
        fallbackSegments.push(segment);
        continue;
      }
      for (let cellZ = range.minCellZ; cellZ <= range.maxCellZ; cellZ += 1) {
        for (let cellX = range.minCellX; cellX <= range.maxCellX; cellX += 1) {
          const key = `${cellX}:${cellZ}`;
          const bucket = cells.get(key) ?? [];
          bucket.push(segment);
          cells.set(key, bucket);
        }
      }
    }
  }

  return Object.freeze({
    roads,
    cellSize,
    halfWidth,
    fallbackSegments,
    isRoad(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
      const cellX = Math.floor(x / cellSize), cellZ = Math.floor(z / cellSize);
      const candidates = Number.isSafeInteger(cellX) && Number.isSafeInteger(cellZ)
        ? [...(cells.get(`${cellX}:${cellZ}`) ?? []), ...fallbackSegments]
        : segments;
      for (const segment of candidates) {
        const dx = segment.bx - segment.ax, dz = segment.bz - segment.az;
        const lengthSquared = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((x - segment.ax) * dx + (z - segment.az) * dz) / lengthSquared));
        if (Math.hypot(x - (segment.ax + dx * t), z - (segment.az + dz * t)) <= halfWidth) return true;
      }
      return false;
    },
  });
}

export function generateParkedVehicleSites({ regions, roads, worldToLocal, isLand, isRoad, roadIndex = null, isBlocked = () => false, count = 150, spacing = 24, roadOffset = 21, sampleStep = 80 }) {
  if (!Array.isArray(regions) || !regions.length || !Array.isArray(roads) || typeof worldToLocal !== 'function'
    || typeof isLand !== 'function' || typeof isRoad !== 'function') return [];
  const isRoadAt = roadIndex?.roads === roads && typeof roadIndex.isRoad === 'function'
    ? roadIndex.isRoad
    : isRoad;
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
          if (!isLand(worldX, worldZ) || isRoadAt(worldX, worldZ)) continue;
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
