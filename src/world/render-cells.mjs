import { WORLD_GRID } from './grid.mjs';

export const WORLD_RENDER_CELL_SIZE_METERS = WORLD_GRID.chunkSize / 2;

/** Stable world-space cells for tight object frustum bounds within streamed chunks. */
export function worldRenderCellKey(x, z, cellSize = WORLD_RENDER_CELL_SIZE_METERS) {
  if (![x, z, cellSize].every(Number.isFinite) || cellSize <= 0) {
    throw new RangeError('Render cells need finite world coordinates and a positive size');
  }
  return `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
}
