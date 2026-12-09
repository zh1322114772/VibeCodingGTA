import { BUILDING_PARCELS } from './buildings.mjs';
import { chunkAddress } from './grid.mjs';
import { REGIONS, ROAD_EDGES, WORLD_MANIFEST, isWorldLand, worldElevationOnLand, worldToLegacy } from './manifest.mjs';
import { createRoadCorridorIndex, isRoadCorridorClear, roadHalfWidth } from './road-surface.mjs';

export const SHRUB_ARCHETYPES = Object.freeze(['hedge', 'flowering-shrub', 'ornamental-grass', 'reeds', 'fern', 'cactus', 'succulent', 'vine']);
export const FLOWER_ARCHETYPES = Object.freeze(['daisies', 'red-blooms', 'purple-clusters', 'yellow-wildflowers', 'pink-ornamentals', 'white-blossoms', 'desert-blooms', 'mixed-meadow']);

function farmHedgerowPoint(random) {
  const cellX = -5 + Math.floor(random() * 10);
  const cellZ = -7 + Math.floor(random() * 12);
  const edge = Math.floor(random() * 4);
  const along = 0.04 + random() * 0.92;
  const x = -3000 + (cellX + (edge < 2 ? along : edge === 2 ? 0 : 1)) * 180;
  const z = -400 + (cellZ + (edge < 2 ? edge : along)) * 140;
  const warpX = 15 * Math.sin(z * 0.0023 + Math.sin(z * 0.006) * 0.42);
  const warpZ = 15 * Math.sin(x * 0.0021 + Math.sin(x * 0.006) * 0.38);
  return [x - warpX, z - warpZ];
}

const SHRUBS_BY_REGION = Object.freeze({
  pinewood: Object.freeze(['flowering-shrub', 'ornamental-grass', 'fern', 'vine']),
  'northern-range': Object.freeze(['ornamental-grass', 'reeds', 'fern', 'vine']),
  'golden-valley': Object.freeze(['hedge', 'ornamental-grass', 'flowering-shrub', 'vine']),
});
const FLOWERS_BY_REGION = Object.freeze({
  pinewood: Object.freeze(['daisies', 'purple-clusters', 'yellow-wildflowers', 'white-blossoms', 'mixed-meadow']),
  'northern-range': Object.freeze(['daisies', 'yellow-wildflowers', 'white-blossoms', 'mixed-meadow']),
  'golden-valley': Object.freeze(['daisies', 'red-blooms', 'yellow-wildflowers', 'white-blossoms', 'mixed-meadow']),
});

// Ground cover must stay out of the full paved and pedestrian corridor. The
// manifest's broad land/road mask only checks distance to each centerline, so
// widen sidewalk streets to their rendered outer sidewalk edge before building
// the spatial index. The caller's roadClearance then remains an extra planting
// margin around the authored pavement.
const GROUND_COVER_ROADS = Object.freeze(ROAD_EDGES.map(edge => Object.freeze({
  ...edge,
  pavedWidthM: roadHalfWidth(edge) * 2 + (edge.sidewalk ? 5 : 0),
})));
const GROUND_COVER_ROAD_INDEX = createRoadCorridorIndex(GROUND_COVER_ROADS);

function groundCoverRoadCorridorClear(x, z, margin) {
  return isRoadCorridorClear(GROUND_COVER_ROADS, x, z, margin, GROUND_COVER_ROAD_INDEX);
}

function randomSource(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function spatialCellKey(cellX, cellZ) {
  return (cellX + 0x8000) * 0x1_0000 + (cellZ + 0x8000);
}

function legacyCore(x, z) {
  const local = worldToLegacy(x, z);
  return local.x >= -810 && local.x <= 810 && local.z >= -1000 && local.z <= 1030;
}

function nearestRegion(x, z) {
  let closest = REGIONS[0];
  let closestDistance = Infinity;
  for (const region of REGIONS) {
    const [rx, rz] = region.entry;
    const distance = (x - rx) ** 2 + (z - rz) ** 2;
    if (distance < closestDistance) {
      closest = region;
      closestDistance = distance;
    }
  }
  return closest;
}

function makeParcelIndex() {
  const cells = new Map();
  const cellSize = 50;
  for (const parcel of BUILDING_PARCELS) {
    const [x, z] = parcel.center;
    const key = spatialCellKey(Math.floor(x / cellSize), Math.floor(z / cellSize));
    const cell = cells.get(key) ?? [];
    cell.push(parcel);
    cells.set(key, cell);
  }
  return cells;
}

function createGroundCoverGenerator(seed, count, type, roadClearance, minSpacing) {
  const random = randomSource(seed);
  const parcels = makeParcelIndex();
  const cover = [];
  const occupied = new Map();
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  let attempts = 0;
  const maxAttempts = count * 12;
  let result = null;

  function advance(attemptBudget = Infinity) {
    const sliceEnd = Math.min(maxAttempts, attempts + attemptBudget);
    while (cover.length < count && attempts < sliceEnd) {
      attempts += 1;
      const landUseRoll = random();
      let x, z, targetRegion = null;
      if (type === 'shrub' && landUseRoll < 0.3) {
        targetRegion = 'pinewood';
        x = 1350 + random() * 1400;
        z = -3450 + random() * 1450;
      } else if (type === 'shrub' && landUseRoll < 0.52) {
        targetRegion = 'golden-valley';
        x = -3900 + random() * 1800;
        z = -1250 + random() * 1600;
      } else if (type === 'flower' && landUseRoll < 0.18) {
        targetRegion = 'pinewood';
        x = 1350 + random() * 1400;
        z = -3450 + random() * 1450;
      } else if (type === 'flower' && landUseRoll < 0.34) {
        targetRegion = 'golden-valley';
        x = -3900 + random() * 1800;
        z = -1250 + random() * 1600;
      } else {
        x = minX + random() * (maxX - minX);
        z = minZ + random() * (maxZ - minZ);
      }
      const hedgerow = type === 'shrub' && targetRegion === 'golden-valley' && random() < 0.68;
      if (hedgerow) [x, z] = farmHedgerowPoint(random);
      if (!isWorldLand(x, z) || legacyCore(x, z) || !groundCoverRoadCorridorClear(x, z, roadClearance)) continue;
      const region = nearestRegion(x, z);
      if (targetRegion && region.id !== targetRegion) continue;
      const cellX = Math.floor(x / 50);
      const cellZ = Math.floor(z / 50);
      let insideLot = false;
      for (let dz = -1; dz <= 1 && !insideLot; dz += 1) {
        for (let dx = -1; dx <= 1 && !insideLot; dx += 1) {
          const nearby = parcels.get(spatialCellKey(cellX + dx, cellZ + dz)) ?? [];
          insideLot = nearby.some(parcel => Math.abs(x - parcel.center[0]) < Math.max(parcel.width, parcel.depth) / 2 + 4 && Math.abs(z - parcel.center[1]) < Math.max(parcel.width, parcel.depth) / 2 + 4);
        }
      }
      if (insideLot) continue;
      const placementSpacing = hedgerow ? Math.min(minSpacing, 2.2) : minSpacing;
      const spacingCellX = Math.floor(x / minSpacing);
      const spacingCellZ = Math.floor(z / minSpacing);
      let overlap = false;
      for (let dz = -1; dz <= 1 && !overlap; dz += 1) {
        for (let dx = -1; dx <= 1 && !overlap; dx += 1) {
          const nearby = occupied.get(spatialCellKey(spacingCellX + dx, spacingCellZ + dz)) ?? [];
          overlap = nearby.some(point => Math.hypot(x - point.x, z - point.z)
            < Math.min(placementSpacing, point.spacing) * 0.6);
        }
      }
      if (overlap) continue;
      const address = chunkAddress(x, z);
      if (!address) continue;
      const cellKey = spatialCellKey(spacingCellX, spacingCellZ);
      const cell = occupied.get(cellKey) ?? [];
      cell.push({ x, z, spacing: placementSpacing });
      occupied.set(cellKey, cell);
      const variant = Math.floor(random() * 8);
      const regionalArchetypes = type === 'shrub' ? SHRUBS_BY_REGION[region.id] : FLOWERS_BY_REGION[region.id];
      const archetypes = regionalArchetypes ?? (type === 'shrub' ? SHRUB_ARCHETYPES : FLOWER_ARCHETYPES);
      const archetype = hedgerow ? 'hedge' : archetypes[Math.floor(random() * archetypes.length)];
      cover.push(Object.freeze({
        id: `${type}-v1-${(seed >>> 0).toString(36)}-${cover.length.toString(36)}`,
        type,
        archetype,
        regionId: region.id,
        variant,
        center: Object.freeze([x, z]),
        elevation: worldElevationOnLand(x, z),
        chunk: `${address.column}:${address.row}`,
      }));
    }

    if (cover.length === count) result = Object.freeze(cover);
    else if (attempts >= maxAttempts) throw new Error(`Could place only ${cover.length} of ${count} ${type} clusters after ${attempts} attempts`);
    return result !== null;
  }

  return { advance, get done() { return result !== null; }, get value() { return result; } };
}

export function generateGroundCover(seed, count, type, roadClearance, minSpacing) {
  const generator = createGroundCoverGenerator(seed, count, type, roadClearance, minSpacing);
  generator.advance();
  return generator.value;
}

export async function generateGroundCoverAsync(seed, count, type, roadClearance, minSpacing, {
  attemptsPerSlice = 1024,
  yieldControl = () => new Promise(resolve => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(resolve, { timeout: 50 });
    else setTimeout(resolve, 0);
  }),
} = {}) {
  if (!Number.isInteger(attemptsPerSlice) || attemptsPerSlice < 1) throw new RangeError('Ground-cover slice must be a positive integer');
  const generator = createGroundCoverGenerator(seed, count, type, roadClearance, minSpacing);
  while (!generator.done) {
    generator.advance(attemptsPerSlice);
    if (!generator.done) await yieldControl();
  }
  return generator.value;
}

export function generateFlowerClusters(seed = WORLD_MANIFEST.seed ^ 0xa613, count = 180_000) {
  return generateGroundCover(seed, count, 'flower', 7, 2);
}

export function generateFlowerClustersAsync(options = {}) {
  const { seed = WORLD_MANIFEST.seed ^ 0xa613, count = 180_000, ...scheduler } = options;
  return generateGroundCoverAsync(seed, count, 'flower', 7, 2, scheduler);
}
