import { rotatedFootprintCorners } from '../world/map-geometry.mjs';

/** Index rendered building bounds in source-world coordinates for the moving local radar. */
export function createMinimapBuildingIndex(buildings, {
  localToWorld = (x, z) => ({ x, z }),
  cellSize = 64,
} = {}) {
  if (!Array.isArray(buildings) || typeof localToWorld !== 'function'
      || !Number.isFinite(cellSize) || cellSize <= 0) {
    throw new TypeError('Minimap building index needs bounds, a coordinate transform, and a positive cell size');
  }

  const cells = new Map();
  const entries = [];
  const cellKey = (column, row) => `${column}:${row}`;

  for (const building of buildings) {
    if (!building || ![building.x, building.z].every(Number.isFinite)) continue;
    const width = building.w ?? building.width;
    const depth = building.d ?? building.depth;
    if (![width, depth].every(Number.isFinite) || width < 0 || depth < 0) continue;

    const footprints = Array.isArray(building.mapFootprints) && building.mapFootprints.length
      ? building.mapFootprints
      : [{
        x: building.x,
        z: building.z,
        width: Number.isFinite(building.width) ? building.width : building.w,
        depth: Number.isFinite(building.depth) ? building.depth : building.d,
        rotation: Number.isFinite(building.width) && Number.isFinite(building.depth)
          ? building.rotation ?? 0 : 0,
      }];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const footprint of footprints) {
      const x = footprint?.x ?? building.x, z = footprint?.z ?? building.z;
      const footprintWidth = footprint?.width, footprintDepth = footprint?.depth;
      if (![x, z, footprintWidth, footprintDepth].every(Number.isFinite)
          || footprintWidth <= 0 || footprintDepth <= 0) continue;
      const corners = rotatedFootprintCorners(x, z, footprintWidth, footprintDepth,
        Number.isFinite(footprint.rotation) ? footprint.rotation : building.rotation ?? 0);
      for (const corner of corners) {
        const world = localToWorld(corner.x, corner.z);
        if (![world?.x, world?.z].every(Number.isFinite)) continue;
        minX = Math.min(minX, world.x); maxX = Math.max(maxX, world.x);
        minZ = Math.min(minZ, world.z); maxZ = Math.max(maxZ, world.z);
      }
    }
    if (![minX, maxX, minZ, maxZ].every(Number.isFinite)) continue;

    const entry = {
      building,
      order: entries.length,
      minX,
      maxX,
      minZ,
      maxZ,
    };
    entries.push(entry);

    const minColumn = Math.floor(entry.minX / cellSize);
    const maxColumn = Math.floor(entry.maxX / cellSize);
    const minRow = Math.floor(entry.minZ / cellSize);
    const maxRow = Math.floor(entry.maxZ / cellSize);
    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        const key = cellKey(column, row);
        const bucket = cells.get(key) ?? [];
        bucket.push(entry);
        cells.set(key, bucket);
      }
    }
  }

  const visited = new Set();
  const candidates = [];
  return Object.freeze({
    size: entries.length,
    query(worldX, worldZ, halfExtent, output = []) {
      if (![worldX, worldZ, halfExtent].every(Number.isFinite) || halfExtent < 0
          || !Array.isArray(output)) {
        throw new RangeError('Minimap building query needs a finite center and non-negative extent');
      }

      output.length = 0;
      visited.clear();
      candidates.length = 0;
      const minX = worldX - halfExtent, maxX = worldX + halfExtent;
      const minZ = worldZ - halfExtent, maxZ = worldZ + halfExtent;
      const minColumn = Math.floor(minX / cellSize), maxColumn = Math.floor(maxX / cellSize);
      const minRow = Math.floor(minZ / cellSize), maxRow = Math.floor(maxZ / cellSize);

      for (let row = minRow; row <= maxRow; row += 1) {
        for (let column = minColumn; column <= maxColumn; column += 1) {
          for (const entry of cells.get(cellKey(column, row)) ?? []) {
            if (visited.has(entry)) continue;
            visited.add(entry);
            if (entry.maxX < minX || entry.minX > maxX || entry.maxZ < minZ || entry.minZ > maxZ) continue;
            candidates.push(entry);
          }
        }
      }

      candidates.sort((a, b) => a.order - b.order);
      for (const entry of candidates) output.push(entry.building);
      return output;
    },
  });
}
