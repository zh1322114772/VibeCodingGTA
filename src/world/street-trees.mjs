const DEFAULT_SPACING = 19;
const DEFAULT_SIDEWALK_OFFSET = 3.7;
const MIN_SITE_DISTANCE = 9;
const URBAN_TREE_REGIONS = new Set(['downtown', 'neon-mile', 'port-azure']);
const URBAN_STREET_TREE_MAX_HEIGHT = 9.5;
const DEFAULT_BUILDING_INDEX_CELL_SIZE = 24;
const MAX_BUILDING_CLEARANCE = 2.5;
const MAX_BUILDING_INDEX_CELL_RANGE = 16;
const MAX_BUILDING_INDEX_CELLS = 256;

/** Keep street-tree trunks clear while making room for canopy in dense frontages. */
export function streetTreeBuildingClearance(regionId) {
  return URBAN_TREE_REGIONS.has(regionId) ? 1.25 : 2.5;
}

export function streetTreeHeight(archetypeHeight, regionId, variant) {
  if (!Number.isFinite(archetypeHeight) || archetypeHeight <= 0
      || !Number.isInteger(variant) || variant < 0 || variant > 3) {
    throw new RangeError('Street-tree height needs a valid archetype and variant');
  }
  const height = archetypeHeight * (0.78 + variant * 0.065);
  return URBAN_TREE_REGIONS.has(regionId) ? Math.min(height, URBAN_STREET_TREE_MAX_HEIGHT) : height;
}

function buildingIndexCellRange(building, cellSize) {
  if (!building || ![building.x, building.z, building.w, building.d].every(Number.isFinite)
      || building.w <= 0 || building.d <= 0) return null;
  const minCellX = Math.floor((building.x - building.w / 2 - MAX_BUILDING_CLEARANCE) / cellSize);
  const maxCellX = Math.floor((building.x + building.w / 2 + MAX_BUILDING_CLEARANCE) / cellSize);
  const minCellZ = Math.floor((building.z - building.d / 2 - MAX_BUILDING_CLEARANCE) / cellSize);
  const maxCellZ = Math.floor((building.z + building.d / 2 + MAX_BUILDING_CLEARANCE) / cellSize);
  if (![minCellX, maxCellX, minCellZ, maxCellZ].every(Number.isSafeInteger)) return null;
  const rangeX = maxCellX - minCellX + 1, rangeZ = maxCellZ - minCellZ + 1;
  if (rangeX <= 0 || rangeZ <= 0 || rangeX > MAX_BUILDING_INDEX_CELL_RANGE
      || rangeZ > MAX_BUILDING_INDEX_CELL_RANGE || rangeX * rangeZ > MAX_BUILDING_INDEX_CELLS) return null;
  return { minCellX, maxCellX, minCellZ, maxCellZ };
}

/** Build a reusable 24 m grid index for axis-aligned building bounds. */
export function createStreetTreeBuildingIndex(buildingBounds, { cellSize = DEFAULT_BUILDING_INDEX_CELL_SIZE } = {}) {
  if (!Array.isArray(buildingBounds)) throw new TypeError('Street-tree building index needs an array of bounds');
  if (!Number.isFinite(cellSize) || cellSize <= 0) throw new RangeError('Street-tree building index cell size must be positive and finite');

  const cells = new Map(), fallbackBounds = [];
  for (const building of buildingBounds) {
    const range = buildingIndexCellRange(building, cellSize);
    if (!range) {
      fallbackBounds.push(building);
      continue;
    }
    for (let cellZ = range.minCellZ; cellZ <= range.maxCellZ; cellZ += 1) {
      for (let cellX = range.minCellX; cellX <= range.maxCellX; cellX += 1) {
        const key = `${cellX}:${cellZ}`;
        const bucket = cells.get(key) ?? [];
        bucket.push(building);
        cells.set(key, bucket);
      }
    }
  }

  return Object.freeze({
    buildingBounds,
    cellSize,
    fallbackBounds,
    candidatesAt(x, z) {
      const cellX = Math.floor(x / cellSize), cellZ = Math.floor(z / cellSize);
      if (!Number.isSafeInteger(cellX) || !Number.isSafeInteger(cellZ)) return buildingBounds;
      const nearby = cells.get(`${cellX}:${cellZ}`) ?? [];
      if (!fallbackBounds.length) return nearby;
      return [...nearby, ...fallbackBounds];
    },
  });
}

export function isStreetTreeClearOfBuildings(x, z, buildingBounds, regionId, buildingIndex = null) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Array.isArray(buildingBounds)) {
    throw new TypeError('Street-tree building clearance needs a position and building bounds');
  }
  const clearance = streetTreeBuildingClearance(regionId);
  const indexedBounds = buildingIndex?.buildingBounds === buildingBounds
    && typeof buildingIndex.candidatesAt === 'function'
    ? buildingIndex.candidatesAt(x, z)
    : buildingBounds;
  return !indexedBounds.some(building => Math.abs(x - building.x) < building.w / 2 + clearance
    && Math.abs(z - building.z) < building.d / 2 + clearance);
}

function hashUnit(value, salt = 0) {
  let hash = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619) >>> 0;
  }
  hash ^= hash >>> 16;
  return (hash >>> 0) / 0x1_0000_0000;
}

/** Place jittered street trees on the furnishing strip outside urban sidewalks. */
export function generateSidewalkStreetTreeSites(roads, {
  spacing = DEFAULT_SPACING,
  sidewalkOffset = DEFAULT_SIDEWALK_OFFSET,
  minSiteDistance = MIN_SITE_DISTANCE,
  roadHalfWidth,
  isLand = () => true,
  nearJunction = () => false,
  isClear = () => true,
} = {}) {
  if (!Number.isFinite(spacing) || spacing <= 0) throw new RangeError('Street-tree spacing must be positive');
  if (!Number.isFinite(sidewalkOffset) || sidewalkOffset < 2.15) throw new RangeError('Street trees must clear the sidewalk');
  if (!Number.isFinite(minSiteDistance) || minSiteDistance <= 0) throw new RangeError('Minimum tree spacing must be positive');
  if (typeof roadHalfWidth !== 'function') throw new TypeError('Road half-width function is required');

  const sites = [];
  const occupied = new Map();
  const cellSize = minSiteDistance;
  const isSiteClear = (x, z) => {
    const cellX = Math.floor(x / cellSize), cellZ = Math.floor(z / cellSize);
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const nearby = occupied.get(`${cellX + dx},${cellZ + dz}`) ?? [];
        if (nearby.some(site => Math.hypot(x - site.x, z - site.z) < minSiteDistance)) return false;
      }
    }
    return true;
  };

  for (const edge of roads) {
    if (edge.bridge || !(edge.sidewalk || edge.id?.startsWith('local-westbrook-'))) continue;
    const segments = [];
    let length = 0;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
      if (segmentLength < 1e-6) continue;
      segments.push({ ax, az, dx, dz, length: segmentLength, start: length });
      length += segmentLength;
    }
    if (length < spacing) continue;

    const offset = roadHalfWidth(edge) + sidewalkOffset;
    const phase = (hashUnit(edge.id, 19) - 0.5) * spacing * 0.16;
    let station = spacing * 0.5 + phase;
    let stationIndex = 0;
    let segmentIndex = 0;
    while (station <= length - spacing * 0.25) {
      while (segmentIndex < segments.length - 1
          && station > segments[segmentIndex].start + segments[segmentIndex].length) {
        segmentIndex += 1;
      }
      const segment = segments[segmentIndex];
      if (segment) {
        const t = Math.max(0, Math.min(1, (station - segment.start) / segment.length));
        const x = segment.ax + segment.dx * t, z = segment.az + segment.dz * t;
        if (!nearJunction(edge, x, z)) {
          const nx = -segment.dz / segment.length, nz = segment.dx / segment.length;
          for (const side of [-1, 1]) {
            const siteX = x + nx * offset * side, siteZ = z + nz * offset * side;
            if (!isLand(siteX, siteZ) || !isClear(siteX, siteZ, edge, station, side) || !isSiteClear(siteX, siteZ)) continue;
            const site = {
              id: `${edge.id}-street-tree-${Math.round(station)}-${side}`,
              edgeId: edge.id,
              regionId: edge.from,
              station,
              side,
              x: siteX,
              z: siteZ,
            };
            sites.push(site);
            const cellX = Math.floor(siteX / cellSize), cellZ = Math.floor(siteZ / cellSize);
            const key = `${cellX},${cellZ}`;
            const cell = occupied.get(key) ?? [];
            cell.push(site);
            occupied.set(key, cell);
          }
        }
      }
      stationIndex += 1;
      station += spacing * (0.9 + hashUnit(edge.id, stationIndex + 31) * 0.2);
    }
  }

  return sites;
}
