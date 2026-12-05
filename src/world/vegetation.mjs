import { BUILDING_PARCELS } from './buildings.mjs';
import { chunkAddress, WORLD_GRID } from './grid.mjs';
import { REGIONS, WORLD_MANIFEST, isWorldLand, isWorldRoad, worldElevationOnLand, worldToLegacy } from './manifest.mjs';

export const TREE_ARCHETYPES = Object.freeze([
  { id: 'tall-palm', shape: 'palm', height: 16, color: '#477b53' },
  { id: 'fan-palm', shape: 'palm', height: 11, color: '#5c8957' },
  { id: 'ornamental-palm', shape: 'palm', height: 8, color: '#60865a' },
  { id: 'broadleaf-shade', shape: 'round', height: 15, color: '#456e49' },
  { id: 'flowering-tree', shape: 'round', height: 10, color: '#b58b86' },
  { id: 'cypress', shape: 'conifer', height: 17, color: '#3c6548' },
  { id: 'pine', shape: 'conifer', height: 20, color: '#426d4e' },
  { id: 'fir', shape: 'conifer', height: 22, color: '#365e45' },
  { id: 'oak', shape: 'round', height: 18, color: '#507345' },
  { id: 'willow', shape: 'round', height: 14, color: '#69845a' },
  { id: 'orchard', shape: 'round', height: 7, color: '#688c4e' },
  { id: 'joshua-tree', shape: 'desert', height: 9, color: '#8d9366' },
].map(archetype => Object.freeze(archetype)));

const SPECIES_BY_REGION = Object.freeze({
  downtown: ['ornamental-palm', 'fan-palm', 'cypress', 'flowering-tree'],
  'neon-mile': ['ornamental-palm', 'fan-palm', 'cypress', 'flowering-tree'],
  'ocean-drive': ['tall-palm', 'fan-palm', 'ornamental-palm', 'willow'],
  'port-azure': ['tall-palm', 'cypress', 'broadleaf-shade', 'oak'],
  'palm-heights': ['fan-palm', 'ornamental-palm', 'oak', 'flowering-tree'],
  'starfish-key': ['tall-palm', 'fan-palm', 'willow', 'broadleaf-shade'],
  'san-amaro-airfield': ['cypress', 'broadleaf-shade', 'oak', 'flowering-tree'],
  westbrook: ['broadleaf-shade', 'flowering-tree', 'oak', 'ornamental-palm'],
  'golden-valley': ['orchard', 'oak', 'willow', 'broadleaf-shade'],
  redstone: ['joshua-tree', 'cypress', 'ornamental-palm', 'pine'],
  'northern-range': ['fir', 'pine', 'cypress', 'oak'],
  pinewood: ['pine', 'fir', 'oak', 'willow'],
  'silver-lake': ['willow', 'oak', 'broadleaf-shade', 'cypress'],
  'west-cape': ['tall-palm', 'cypress', 'oak', 'broadleaf-shade'],
});
export const SHRUB_ARCHETYPES = Object.freeze(['hedge', 'flowering-shrub', 'ornamental-grass', 'reeds', 'fern', 'cactus', 'succulent', 'vine']);
export const FLOWER_ARCHETYPES = Object.freeze(['daisies', 'red-blooms', 'purple-clusters', 'yellow-wildflowers', 'pink-ornamentals', 'white-blossoms', 'desert-blooms', 'mixed-meadow']);

function randomSource(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

// Vegetation cell coordinates stay within the signed 16-bit range for this
// 10 km world. Packing both integer coordinates avoids allocating a key string
// for every neighbor lookup during seeded placement.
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

export function generateTrees(seed = WORLD_MANIFEST.seed, count = 35_000) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError('Tree count must be a non-negative integer');
  const random = randomSource(seed);
  const parcels = makeParcelIndex();
  const trees = [];
  const treeCells = new Map();
  const archetypes = new Map(TREE_ARCHETYPES.map(archetype => [archetype.id, archetype]));
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  let attempts = 0;
  const maxAttempts = count * 20;

  while (trees.length < count && attempts < maxAttempts) {
    attempts += 1;
    const x = minX + random() * (maxX - minX);
    const z = minZ + random() * (maxZ - minZ);
    if (!isWorldLand(x, z) || legacyCore(x, z) || isWorldRoad(x, z, 12)) continue;
    const [cellX, cellZ] = [Math.floor(x / 50), Math.floor(z / 50)];
    let insideLot = false;
    for (let dz = -1; dz <= 1 && !insideLot; dz += 1) {
      for (let dx = -1; dx <= 1 && !insideLot; dx += 1) {
        const nearby = parcels.get(spatialCellKey(cellX + dx, cellZ + dz)) ?? [];
        insideLot = nearby.some(parcel => Math.abs(x - parcel.center[0]) < Math.max(parcel.width, parcel.depth) / 2 + 7 && Math.abs(z - parcel.center[1]) < Math.max(parcel.width, parcel.depth) / 2 + 7);
      }
    }
    if (insideLot) continue;
    const spacingCellX = Math.floor(x / 20);
    const spacingCellZ = Math.floor(z / 20);
    let tooClose = false;
    for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
      for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
        const nearby = treeCells.get(spatialCellKey(spacingCellX + dx, spacingCellZ + dz)) ?? [];
        tooClose = nearby.some(tree => Math.hypot(x - tree.x, z - tree.z) < 12);
      }
    }
    if (tooClose) continue;
    const region = nearestRegion(x, z);
    const speciesOptions = SPECIES_BY_REGION[region.id];
    const species = speciesOptions[Math.floor(random() * speciesOptions.length)];
    const archetype = archetypes.get(species);
    const variant = Math.floor(random() * 4);
    const heightScale = [0.84, 0.94, 1.07, 1.2][variant] * (0.9 + random() * 0.2);
    const height = archetype.height * heightScale;
    const crownRatio = { palm: 0.64, round: 0.56, conifer: 0.42, desert: 0.55 }[archetype.shape];
    const address = chunkAddress(x, z);
    if (!address) continue;
    const index = trees.length;
    trees.push(Object.freeze({
      id: `tree-v1-${(seed >>> 0).toString(36)}-${index.toString(36)}`,
      species,
      variant,
      shape: archetype.shape,
      color: archetype.color,
      center: Object.freeze([x, z]),
      height,
      radius: height * crownRatio * (0.88 + random() * 0.24),
      rotation: random() * Math.PI * 2,
      elevation: worldElevationOnLand(x, z),
      chunk: `${address.column}:${address.row}`,
    }));
    const spacingCell = spatialCellKey(spacingCellX, spacingCellZ);
    const existingTrees = treeCells.get(spacingCell) ?? [];
    existingTrees.push({ x, z });
    treeCells.set(spacingCell, existingTrees);
  }

  if (trees.length !== count) throw new Error(`Could place only ${trees.length} of ${count} trees after ${attempts} attempts`);
  return Object.freeze(trees);
}

export const TREES = generateTrees();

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
      const x = minX + random() * (maxX - minX);
      const z = minZ + random() * (maxZ - minZ);
      if (!isWorldLand(x, z) || legacyCore(x, z) || isWorldRoad(x, z, roadClearance)) continue;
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
      const spacingCellX = Math.floor(x / minSpacing);
      const spacingCellZ = Math.floor(z / minSpacing);
      let overlap = false;
      for (let dz = -1; dz <= 1 && !overlap; dz += 1) {
        for (let dx = -1; dx <= 1 && !overlap; dx += 1) {
          const nearby = occupied.get(spatialCellKey(spacingCellX + dx, spacingCellZ + dz)) ?? [];
          overlap = nearby.some(point => Math.hypot(x - point.x, z - point.z) < minSpacing * 0.6);
        }
      }
      if (overlap) continue;
      const region = nearestRegion(x, z);
      const address = chunkAddress(x, z);
      if (!address) continue;
      const cellKey = spatialCellKey(spacingCellX, spacingCellZ);
      const cell = occupied.get(cellKey) ?? [];
      cell.push({ x, z });
      occupied.set(cellKey, cell);
      const variant = Math.floor(random() * 8);
      const archetype = type === 'shrub' ? SHRUB_ARCHETYPES[variant] : FLOWER_ARCHETYPES[variant];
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
