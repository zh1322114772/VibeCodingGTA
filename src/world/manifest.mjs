import { WORLD_GRID } from './grid.mjs';
import { WESTBROOK_STREETS } from './westbrook-roads.mjs';
import { DISTRICT_ROADS } from './district-roads.mjs';
import { withRoadClass } from './road-classes.mjs';
import { createHighwayInterchanges, HIGHWAY_INTERCHANGE_PLANS } from './highway-interchanges.mjs';

export const WORLD_MANIFEST = Object.freeze({
  id: 'neon-coast-expanded',
  version: 2,
  seed: WORLD_GRID.seed,
  envelope: Object.freeze({ minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 }),
  seaLevel: 0,
  chunkSize: WORLD_GRID.chunkSize,
  legacyOrigin: Object.freeze({ localX: 0, localZ: 0, worldX: 1000, worldZ: 1300, reflectZ: true }),
});

const { minX: worldMinX, maxX: worldMaxX, minZ: worldMinZ, maxZ: worldMaxZ } = WORLD_MANIFEST.envelope;
const origin = WORLD_MANIFEST.legacyOrigin;
export const LEGACY_WORLD_BOUNDS = Object.freeze({
  minX: origin.localX + worldMinX - origin.worldX,
  maxX: origin.localX + worldMaxX - origin.worldX,
  minZ: origin.localZ + (origin.reflectZ ? origin.worldZ - worldMaxZ : worldMinZ - origin.worldZ),
  maxZ: origin.localZ + (origin.reflectZ ? origin.worldZ - worldMinZ : worldMaxZ - origin.worldZ),
});

const region = (id, name, x, z, biome, entry = [x, z]) => Object.freeze({ id, name, center: Object.freeze([x, z]), entry: Object.freeze(entry), biome });

export const REGIONS = Object.freeze([
  region('downtown', 'Downtown', 1000, 1300, 'urban'),
  region('neon-mile', 'Neon Mile', 2000, 2000, 'art-deco'),
  region('ocean-drive', 'Ocean Drive / Pier Lights', 3100, 2700, 'coast', [2900, 2700]),
  region('port-azure', 'Port Azure', 0, 3300, 'harbor'),
  region('palm-heights', 'Palm Heights', 1300, 200, 'suburban'),
  region('starfish-key', 'Starfish Key', 4000, 3800, 'island'),
  region('san-amaro-airfield', 'San Amaro Airfield', 2400, -900, 'airfield'),
  region('westbrook', 'Westbrook Suburbs', -1600, 1000, 'suburban'),
  region('golden-valley', 'Golden Valley Farmland', -3000, -400, 'farmland'),
  region('redstone', 'Redstone Desert', -3400, -2600, 'desert'),
  region('northern-range', 'Northern Range', 100, -3400, 'mountain'),
  region('pinewood', 'Pinewood Forest', 2000, -2800, 'forest'),
  region('silver-lake', 'Silver Lake', -1400, -2000, 'lake', [-2200, -2050]),
  region('west-cape', 'West Cape', -3300, 2800, 'coast'),
]);

// Each polyline is a unique drivable centerline. The east channel crossing is a causeway.
const ARTERIAL_ROADS = Object.freeze([
  Object.freeze({ id: 'ring-westbrook-golden-valley', from: 'westbrook', to: 'golden-valley', points: [[-1600, 1000], [-2250, 600], [-2850, 50], [-3000, -400]] }),
  Object.freeze({ id: 'ring-golden-valley-redstone', from: 'golden-valley', to: 'redstone', points: [[-3000, -400], [-3320, -1100], [-3470, -1850], [-3400, -2600]] }),
  Object.freeze({ id: 'ring-redstone-silver-lake', from: 'redstone', to: 'silver-lake', points: [[-3400, -2600], [-2950, -2500], [-2580, -2240], [-2200, -2050]] }),
  Object.freeze({ id: 'ring-silver-lake-range', from: 'silver-lake', to: 'northern-range', points: [[-2200, -2050], [-1750, -2550], [-950, -3060], [100, -3400]] }),
  Object.freeze({ id: 'range-pinewood-scenic', from: 'northern-range', to: 'pinewood', points: [[100, -3400], [700, -3600], [1450, -3370], [2000, -2800]] }),
  Object.freeze({ id: 'pinewood-airfield', from: 'pinewood', to: 'san-amaro-airfield', points: [[2000, -2800], [2320, -2250], [2520, -1550], [2400, -900]] }),
  Object.freeze({ id: 'pinewood-east-collector', from: 'pinewood', to: 'san-amaro-airfield', points: [[2320, -2370], [2700, -2500], [3150, -2400], [3400, -2100], [3200, -1800], [2850, -1550], [2510, -1496], [2200, -1450]] }),
  Object.freeze({ id: 'airfield-palm-heights', from: 'san-amaro-airfield', to: 'palm-heights', points: [[2400, -900], [2050, -530], [1660, -130], [1300, 200]] }),
  Object.freeze({ id: 'palm-heights-downtown', from: 'palm-heights', to: 'downtown', points: [[1300, 200], [1050, 560], [960, 920], [1000, 1300]] }),
  Object.freeze({ id: 'downtown-neon-mile', from: 'downtown', to: 'neon-mile', sidewalk: true, points: [[1000, 1300], [1200, 1240], [1380, 1310], [1500, 1430], [1660, 1540], [1810, 1700], [2000, 2000]] }),
  Object.freeze({ id: 'neon-mile-ocean-drive', from: 'neon-mile', to: 'ocean-drive', sidewalk: true, points: [[2000, 2000], [2110, 2140], [2300, 2260], [2650, 2500], [2900, 2700]] }),
  Object.freeze({ id: 'ocean-drive-starfish-causeway', from: 'ocean-drive', to: 'starfish-key', points: [[2900, 2700], [3150, 3000], [3450, 3330], [3750, 3600], [4000, 3800]], bridge: true }),
  Object.freeze({ id: 'ocean-drive-port-coast-road', from: 'ocean-drive', to: 'port-azure', points: [[2900, 2700], [2250, 3050], [1450, 3320], [750, 3400], [0, 3300]] }),
  Object.freeze({ id: 'port-azure-west-cape', from: 'port-azure', to: 'west-cape', points: [[0, 3300], [-850, 3200], [-1900, 3020], [-2700, 2870], [-3300, 2800]] }),
  Object.freeze({ id: 'west-cape-westbrook', from: 'west-cape', to: 'westbrook', points: [[-3300, 2800], [-3200, 2100], [-2700, 1510], [-2150, 1180], [-1600, 1000]] }),
  Object.freeze({ id: 'downtown-port-truck-route', from: 'downtown', to: 'port-azure', points: [[1000, 1300], [-800, 1200], [-1200, 1800], [0, 3300]] }),
  Object.freeze({ id: 'westbrook-downtown-arterial', from: 'westbrook', to: 'downtown', points: [[-1600, 1000], [-900, 1080], [-250, 1170], [400, 1250], [1000, 1300]] }),
  Object.freeze({ id: 'golden-valley-silver-lake-farm-road', from: 'golden-valley', to: 'silver-lake', points: [[-3000, -400], [-2720, -920], [-2450, -1450], [-2200, -2050]] }),
]);

// Classification is authored per route. It does not depend on naming patterns.
const ARTERIAL_ROAD_CLASSES = Object.freeze({
  'ring-westbrook-golden-valley': 'highway',
  'ring-golden-valley-redstone': 'highway',
  'ring-redstone-silver-lake': 'highway',
  'ring-silver-lake-range': 'highway',
  'range-pinewood-scenic': 'mountain',
  'pinewood-airfield': 'highway',
  'pinewood-east-collector': 'collector',
  'airfield-palm-heights': 'arterial',
  'palm-heights-downtown': 'arterial',
  'downtown-neon-mile': 'main-street',
  'neon-mile-ocean-drive': 'scenic',
  'ocean-drive-starfish-causeway': 'causeway',
  'ocean-drive-port-coast-road': 'scenic',
  'port-azure-west-cape': 'arterial',
  'west-cape-westbrook': 'arterial',
  'downtown-port-truck-route': 'industrial',
  'westbrook-downtown-arterial': 'arterial',
  'golden-valley-silver-lake-farm-road': 'rural',
});

const PROFILED_ARTERIAL_ROADS = Object.freeze(ARTERIAL_ROADS.map(edge => {
  const roadClass = ARTERIAL_ROAD_CLASSES[edge.id];
  if (!roadClass) throw new Error(`Missing authored road class for ${edge.id}`);
  return withRoadClass(edge, roadClass);
}));

const STARFISH = Object.freeze({ x: 4000, z: 3800, radiusX: 760, radiusZ: 620 });
const SILVER_LAKE = Object.freeze({ x: -1400, z: -2000, radiusX: 650, radiusZ: 430 });

export function legacyToWorld(x, z) {
  const { worldX, worldZ, localX, localZ, reflectZ } = WORLD_MANIFEST.legacyOrigin;
  return { x: worldX + (x - localX), z: worldZ + (reflectZ ? -(z - localZ) : z - localZ) };
}

export function worldToLegacy(x, z) {
  const { worldX, worldZ, localX, localZ, reflectZ } = WORLD_MANIFEST.legacyOrigin;
  return { x: localX + (x - worldX), z: localZ + (reflectZ ? -(z - worldZ) : z - worldZ) };
}

export function isLegacyGroundWorldArea(x, z) {
  const local = worldToLegacy(x, z);
  return local.x >= -810 && local.x <= 810 && local.z >= -260 && local.z <= 1030;
}

export function isLegacyBay(x, z) {
  return x >= -660 && x <= 660 && z >= -985 && z < -260;
}

function legacyBayLand(x, z) {
  const island = ((x - 180) / 244) ** 2 + ((z + 645) / 184) ** 2 <= 1;
  const pier = z >= -278 && z <= -143 && x >= 170 && x <= 190;
  const causeway = z >= -485 && z <= -270 && x >= 165 && x <= 195;
  const wheelBranch = z >= -226 && z <= -184 && x >= 174 && x <= 226;
  const boatDock = z >= -494 && z <= -438 && x >= 191 && x <= 201;
  const bayPier = z >= -300 && z <= -256 && x >= -126 && x <= -114;
  return island || pier || causeway || wheelBranch || boatDock || bayPier;
}

export function isWorldLand(x, z) {
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  if (!Number.isFinite(x) || !Number.isFinite(z) || x < minX || x > maxX || z < minZ || z > maxZ) return false;

  const local = worldToLegacy(x, z);
  if (isLegacyBay(local.x, local.z)) return legacyBayLand(local.x, local.z);

  const westCoast = -4520 + 170 * Math.sin(z * 0.0013) + 95 * Math.sin(z * 0.0031 + 1.4);
  const eastBay = 1680 * Math.exp(-(((z - 3400) / 1250) ** 2));
  const eastCoast = 4450 + 110 * Math.sin(z * 0.0011 + 0.6) - eastBay;
  const starfishKey = ((x - STARFISH.x) / STARFISH.radiusX) ** 2 + ((z - STARFISH.z) / STARFISH.radiusZ) ** 2 <= 1;
  const lake = ((x - SILVER_LAKE.x) / SILVER_LAKE.radiusX) ** 2 + ((z - SILVER_LAKE.z) / SILVER_LAKE.radiusZ) ** 2 < 1;
  return (x >= westCoast && x <= eastCoast || starfishKey) && !lake;
}

export function hasRenderableWorldTerrain(x, z) {
  return isWorldLand(x, z) && !isLegacyGroundWorldArea(x, z);
}

function roadLineIsLand(points) {
  for (let segment = 1; segment < points.length; segment += 1) {
    const [ax, az] = points[segment - 1];
    const [bx, bz] = points[segment];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 25);
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      if (!isWorldLand(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
  }
  return true;
}

const BASE_ROAD_EDGES = Object.freeze([
  ...PROFILED_ARTERIAL_ROADS,
  ...WESTBROOK_STREETS,
  ...DISTRICT_ROADS.filter(edge => roadLineIsLand(edge.points)),
]);

export const ROAD_EDGES = createHighwayInterchanges(BASE_ROAD_EDGES, HIGHWAY_INTERCHANGE_PLANS, { isLand: isWorldLand });

const ROAD_BOUNDS = Object.freeze(ROAD_EDGES.map(edge => Object.freeze({
  edge,
  minX: Math.min(...edge.points.map(([x]) => x)),
  maxX: Math.max(...edge.points.map(([x]) => x)),
  minZ: Math.min(...edge.points.map(([, z]) => z)),
  maxZ: Math.max(...edge.points.map(([, z]) => z)),
})));

export function isWorldRoad(x, z, halfWidth = 8) {
  for (const { edge, minX, maxX, minZ, maxZ } of ROAD_BOUNDS) {
    if (x < minX - halfWidth || x > maxX + halfWidth || z < minZ - halfWidth || z > maxZ + halfWidth) continue;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1];
      const [bx, bz] = edge.points[i];
      const dx = bx - ax;
      const dz = bz - az;
      const lengthSquared = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared));
      if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) <= halfWidth) return true;
    }
  }
  return false;
}

export function worldElevation(x, z) {
  if (!isWorldLand(x, z)) return 0;
  const local = worldToLegacy(x, z);
  if (isLegacyBay(local.x, local.z) || local.x >= -810 && local.x <= 810 && local.z >= -270 && local.z <= 1010) return 0;
  const mainPeak = 775 * Math.exp(-(((x - 120) / 1750) ** 2 + ((z + 3500) / 1900) ** 2));
  const westRidge = 390 * Math.exp(-(((x + 1500) / 1250) ** 2 + ((z + 3200) / 1050) ** 2));
  const rolling = 11 + 12 * Math.sin(x * 0.0017 + z * 0.0008) * Math.cos(z * 0.00135 - x * 0.0005);
  const coastalFade = Math.min(1, Math.max(0.2, (x + 4600) / 750), Math.max(0.2, (4450 - x) / 800));
  return Math.max(0, rolling * coastalFade + mainPeak + westRidge);
}

export function sampledLandAreaKm2(step = 100) {
  if (!Number.isFinite(step) || step <= 0) throw new RangeError('Sampling step must be positive');
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  let samples = 0;
  for (let z = minZ + step / 2; z < maxZ; z += step) {
    for (let x = minX + step / 2; x < maxX; x += step) if (isWorldLand(x, z)) samples += 1;
  }
  return samples * step * step / 1_000_000;
}
