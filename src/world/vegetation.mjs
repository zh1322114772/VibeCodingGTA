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
    const forestCandidate = random() < 0.55;
    const x = forestCandidate ? 1300 + random() * 1500 : minX + random() * (maxX - minX);
    const z = forestCandidate ? -3500 + random() * 1500 : minZ + random() * (maxZ - minZ);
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
    const region = nearestRegion(x, z);
    const spacingCellX = Math.floor(x / 20);
    const spacingCellZ = Math.floor(z / 20);
    const minimumTreeSpacing = region.id === 'pinewood' ? 7.5
      : region.id === 'northern-range' ? 8.5 : 12;
    let tooClose = false;
    for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
      for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
        const nearby = treeCells.get(spatialCellKey(spacingCellX + dx, spacingCellZ + dz)) ?? [];
        tooClose = nearby.some(tree => Math.hypot(x - tree.x, z - tree.z) < minimumTreeSpacing);
      }
    }
    if (tooClose) continue;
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
      regionId: region.id,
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

/** Add a few authored orchard blocks so Golden Valley has visible planting rows. */
export function generateGoldenValleyOrchardTrees(seed = WORLD_MANIFEST.seed, existingTrees = []) {
  if (!Number.isInteger(seed) || !Array.isArray(existingTrees)) {
    throw new TypeError('Orchard rows need an integer seed and an existing tree array');
  }
  const random = randomSource((seed ^ 0x5f3759df) >>> 0);
  const parcels = makeParcelIndex();
  const occupied = new Map();
  const spacingCellSize = 10;
  const addOccupied = (x, z) => {
    const cellX = Math.floor(x / spacingCellSize), cellZ = Math.floor(z / spacingCellSize);
    const key = spatialCellKey(cellX, cellZ), cell = occupied.get(key) ?? [];
    cell.push({ x, z });
    occupied.set(key, cell);
  };
  for (const tree of existingTrees) addOccupied(tree.center[0], tree.center[1]);

  const plots = [
    { center: [-3500, -700], width: 180, depth: 140, rotation: -0.22 },
    { center: [-2700, -1100], width: 190, depth: 140, rotation: 0.32 },
    { center: [-3300, 0], width: 180, depth: 120, rotation: -0.18 },
    { center: [-3750, -350], width: 150, depth: 120, rotation: 0.24 },
    { center: [-3650, -1050], width: 160, depth: 120, rotation: -0.2 },
    { center: [-2220, -600], width: 150, depth: 120, rotation: 0.4 },
  ];
  const archetype = TREE_ARCHETYPES.find(item => item.id === 'orchard');
  const trees = [];
  const spacing = 12;
  for (let plotIndex = 0; plotIndex < plots.length; plotIndex += 1) {
    const plot = plots[plotIndex], cosine = Math.cos(plot.rotation), sine = Math.sin(plot.rotation);
    const rows = Math.floor(plot.depth / spacing), columns = Math.floor(plot.width / spacing);
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const localX = (column - (columns - 1) / 2) * spacing + (random() - 0.5) * 1.4;
        const localZ = (row - (rows - 1) / 2) * spacing + (random() - 0.5) * 1.4;
        const x = plot.center[0] + cosine * localX + sine * localZ;
        const z = plot.center[1] - sine * localX + cosine * localZ;
        if (!isWorldLand(x, z) || isWorldRoad(x, z, 15) || nearestRegion(x, z).id !== 'golden-valley') continue;

        const cellX = Math.floor(x / 50), cellZ = Math.floor(z / 50);
        let insideLot = false;
        for (let dz = -1; dz <= 1 && !insideLot; dz += 1) {
          for (let dx = -1; dx <= 1 && !insideLot; dx += 1) {
            const nearby = parcels.get(spatialCellKey(cellX + dx, cellZ + dz)) ?? [];
            insideLot = nearby.some(parcel => Math.abs(x - parcel.center[0]) < Math.max(parcel.width, parcel.depth) / 2 + 7
              && Math.abs(z - parcel.center[1]) < Math.max(parcel.width, parcel.depth) / 2 + 7);
          }
        }
        if (insideLot) continue;
        const spacingX = Math.floor(x / spacingCellSize), spacingZ = Math.floor(z / spacingCellSize);
        let tooClose = false;
        for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
          for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
            const nearby = occupied.get(spatialCellKey(spacingX + dx, spacingZ + dz)) ?? [];
            tooClose = nearby.some(tree => Math.hypot(x - tree.x, z - tree.z) < 8.5);
          }
        }
        if (tooClose) continue;
        const address = chunkAddress(x, z);
        if (!address) continue;
        const variant = Math.floor(random() * 4), height = archetype.height * [0.84, 0.94, 1.07, 1.2][variant];
        const tree = Object.freeze({
          id: `orchard-row-v1-${plotIndex}-${trees.length.toString(36)}`,
          species: archetype.id,
          regionId: 'golden-valley',
          variant,
          shape: archetype.shape,
          color: archetype.color,
          center: Object.freeze([x, z]),
          height,
          radius: height * 0.56,
          rotation: random() * Math.PI * 2,
          elevation: worldElevationOnLand(x, z),
          chunk: `${address.column}:${address.row}`,
        });
        trees.push(tree);
        addOccupied(x, z);
      }
    }
  }
  return Object.freeze(trees);
}

/** Densify the authored Pinewood and Northern Range stands without filling roads or clearings. */
export function generateRegionalForestTrees(seed = WORLD_MANIFEST.seed, existingTrees = []) {
  if (!Number.isInteger(seed) || !Array.isArray(existingTrees)) {
    throw new TypeError('Forest stands need an integer seed and an existing tree array');
  }
  const random = randomSource((seed ^ 0x6d2b79f5) >>> 0);
  const parcels = makeParcelIndex();
  const occupied = new Map();
  const cellSize = 10;
  const addOccupied = (x, z) => {
    const key = spatialCellKey(Math.floor(x / cellSize), Math.floor(z / cellSize));
    const cell = occupied.get(key) ?? [];
    cell.push({ x, z });
    occupied.set(key, cell);
  };
  for (const tree of existingTrees) addOccupied(tree.center[0], tree.center[1]);

  const stands = [
    { regionId: 'pinewood', minX: 1325, maxX: 2785, minZ: -3475, maxZ: -2030, spacing: 11.4, limit: 7200 },
    { regionId: 'northern-range', minX: -420, maxX: 620, minZ: -4050, maxZ: -3120, spacing: 12.2, limit: 2700 },
    { regionId: 'northern-range', minX: 560, maxX: 1070, minZ: -3870, maxZ: -3430, spacing: 13.4, limit: 1100 },
  ];
  const clearings = [
    { x: 2000, z: -2800, rx: 155, rz: 115 },
    { x: 100, z: -3400, rx: 115, rz: 90 },
    { x: 2200, z: -2450, rx: 65, rz: 70 },
  ];
  const archetypes = new Map(TREE_ARCHETYPES.map(archetype => [archetype.id, archetype]));
  const trees = [];
  for (const stand of stands) {
    const rowSpacing = stand.spacing * Math.sqrt(3) / 2;
    const columns = Math.ceil((stand.maxX - stand.minX) / stand.spacing) + 1;
    const rows = Math.ceil((stand.maxZ - stand.minZ) / rowSpacing) + 1;
    let standCount = 0;
    for (let row = 0; row < rows && standCount < stand.limit; row += 1) {
      for (let column = 0; column < columns && standCount < stand.limit; column += 1) {
        const x = stand.minX + (column + (row % 2) * 0.5) * stand.spacing + (random() - 0.5) * 3.2;
        const z = stand.minZ + row * rowSpacing + (random() - 0.5) * 3.2;
        if (x > stand.maxX || z > stand.maxZ || !isWorldLand(x, z)
            || nearestRegion(x, z).id !== stand.regionId || isWorldRoad(x, z, 18)
            || clearings.some(clear => ((x - clear.x) / clear.rx) ** 2 + ((z - clear.z) / clear.rz) ** 2 < 1)) continue;

        const parcelCellX = Math.floor(x / 50), parcelCellZ = Math.floor(z / 50);
        let insideLot = false;
        for (let dz = -1; dz <= 1 && !insideLot; dz += 1) {
          for (let dx = -1; dx <= 1 && !insideLot; dx += 1) {
            const nearby = parcels.get(spatialCellKey(parcelCellX + dx, parcelCellZ + dz)) ?? [];
            insideLot = nearby.some(parcel => Math.abs(x - parcel.center[0]) < Math.max(parcel.width, parcel.depth) / 2 + 8
              && Math.abs(z - parcel.center[1]) < Math.max(parcel.width, parcel.depth) / 2 + 8);
          }
        }
        if (insideLot) continue;

        const spacingX = Math.floor(x / cellSize), spacingZ = Math.floor(z / cellSize);
        const minimumSpacing = stand.regionId === 'pinewood' ? 7.5 : 8.5;
        let tooClose = false;
        for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
          for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
            const nearby = occupied.get(spatialCellKey(spacingX + dx, spacingZ + dz)) ?? [];
            tooClose = nearby.some(tree => Math.hypot(x - tree.x, z - tree.z) < minimumSpacing);
          }
        }
        if (tooClose) continue;

        const speciesOptions = SPECIES_BY_REGION[stand.regionId];
        const species = speciesOptions[Math.floor(random() * speciesOptions.length)];
        const archetype = archetypes.get(species), variant = Math.floor(random() * 4);
        const height = archetype.height * [0.84, 0.94, 1.07, 1.2][variant] * (0.9 + random() * 0.2);
        const crownRatio = { palm: 0.64, round: 0.56, conifer: 0.42, desert: 0.55 }[archetype.shape];
        const address = chunkAddress(x, z);
        if (!address) continue;
        trees.push(Object.freeze({
          id: `forest-stand-v1-${(seed >>> 0).toString(36)}-${trees.length.toString(36)}`,
          species, regionId: stand.regionId, variant, shape: archetype.shape, color: archetype.color,
          center: Object.freeze([x, z]), height, radius: height * crownRatio * (0.88 + random() * 0.24),
          rotation: random() * Math.PI * 2, elevation: worldElevationOnLand(x, z),
          chunk: `${address.column}:${address.row}`,
        }));
        addOccupied(x, z);
        standCount += 1;
      }
    }
  }
  return Object.freeze(trees);
}

const baseTrees = generateTrees();
export const GOLDEN_VALLEY_ORCHARD_TREES = generateGoldenValleyOrchardTrees(WORLD_MANIFEST.seed, baseTrees);
export const REGIONAL_FOREST_TREES = generateRegionalForestTrees(
  WORLD_MANIFEST.seed,
  [...baseTrees, ...GOLDEN_VALLEY_ORCHARD_TREES],
);
export const TREES = Object.freeze([...baseTrees, ...GOLDEN_VALLEY_ORCHARD_TREES, ...REGIONAL_FOREST_TREES]);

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
      if (type === 'shrub' && landUseRoll < 0.18) {
        targetRegion = 'pinewood';
        x = 1350 + random() * 1400;
        z = -3450 + random() * 1450;
      } else if (type === 'shrub' && landUseRoll < 0.26) {
        targetRegion = 'golden-valley';
        x = -3900 + random() * 1800;
        z = -1250 + random() * 1600;
      } else if (type === 'flower' && landUseRoll < 0.14) {
        targetRegion = 'pinewood';
        x = 1350 + random() * 1400;
        z = -3450 + random() * 1450;
      } else if (type === 'flower' && landUseRoll < 0.28) {
        targetRegion = 'golden-valley';
        x = -3900 + random() * 1800;
        z = -1250 + random() * 1600;
      } else {
        x = minX + random() * (maxX - minX);
        z = minZ + random() * (maxZ - minZ);
      }
      if (!isWorldLand(x, z) || legacyCore(x, z) || isWorldRoad(x, z, roadClearance)) continue;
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
      const address = chunkAddress(x, z);
      if (!address) continue;
      const cellKey = spatialCellKey(spacingCellX, spacingCellZ);
      const cell = occupied.get(cellKey) ?? [];
      cell.push({ x, z });
      occupied.set(cellKey, cell);
      const variant = Math.floor(random() * 8);
      const regionalArchetypes = type === 'shrub' ? SHRUBS_BY_REGION[region.id] : FLOWERS_BY_REGION[region.id];
      const archetypes = regionalArchetypes ?? (type === 'shrub' ? SHRUB_ARCHETYPES : FLOWER_ARCHETYPES);
      const archetype = archetypes[Math.floor(random() * archetypes.length)];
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
