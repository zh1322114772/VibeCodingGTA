import { chunkAddress } from './grid.mjs';
import { FOREST_STANDS, forestStandAt } from './forest-biomes.mjs';
import { WORLD_MANIFEST, isWorldLand, isWorldRoad, worldElevationOnLand } from './manifest.mjs';

function cellRandom(seed, x, z, salt = 0) {
  let value = Math.imul((x + 0x4000) | 0, 0x45d9f3b)
    ^ Math.imul((z + 0x4000) | 0, 0x119de1f3)
    ^ Math.imul((seed + salt) | 0, 0x3449f5);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 0x1_0000_0000;
}

/** Stable fallen timber sites for forest chunks; roads and authored clearings stay open. */
export function generateForestFloorLogs(seed = WORLD_MANIFEST.seed, cellSize = 24) {
  if (!Number.isInteger(seed) || !Number.isFinite(cellSize) || cellSize < 24) {
    throw new RangeError('Forest log generation needs an integer seed and a cell size of at least 24 m');
  }

  const sites = [];
  for (const stand of FOREST_STANDS) {
    const startX = Math.floor(stand.minX / cellSize), endX = Math.ceil(stand.maxX / cellSize);
    const startZ = Math.floor(stand.minZ / cellSize), endZ = Math.ceil(stand.maxZ / cellSize);
    for (let cellZ = startZ; cellZ <= endZ; cellZ += 1) {
      for (let cellX = startX; cellX <= endX; cellX += 1) {
        const roll = cellRandom(seed, cellX, cellZ);
        if (roll > 0.52) continue;

        const x = (cellX + 0.18 + cellRandom(seed, cellX, cellZ, 1) * 0.64) * cellSize;
        const z = (cellZ + 0.18 + cellRandom(seed, cellX, cellZ, 2) * 0.64) * cellSize;
        if (forestStandAt(x, z)?.id !== stand.id || !isWorldLand(x, z) || isWorldRoad(x, z, 7)) continue;
        const address = chunkAddress(x, z);
        if (!address) continue;

        const length = 2.1 + cellRandom(seed, cellX, cellZ, 3) * 2.2;
        sites.push(Object.freeze({
          id: `forest-log-v1-${stand.id}-${cellX}-${cellZ}`,
          center: Object.freeze([x, z]),
          length,
          yaw: cellRandom(seed, cellX, cellZ, 4) * Math.PI * 2,
          radius: 0.13 + cellRandom(seed, cellX, cellZ, 5) * 0.09,
          barkTone: Math.floor(cellRandom(seed, cellX, cellZ, 6) * 4),
          elevation: worldElevationOnLand(x, z),
          chunk: `${address.column}:${address.row}`,
          regionId: stand.regionId,
        }));
      }
    }
  }
  return Object.freeze(sites);
}
