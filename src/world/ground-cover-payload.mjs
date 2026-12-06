import { forestStandAt } from './forest-biomes.mjs';
import { FLOWER_ARCHETYPES, SHRUB_ARCHETYPES } from './ground-cover-generation.mjs';

export const GROUND_COVER_ENTRY_STRIDE = 4;

export function forestUnderstoryScaleAt(x, z, kind) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !['shrub', 'flower'].includes(kind)) {
    throw new RangeError('Forest understory scale needs finite coordinates and a shrub or flower kind');
  }
  if (!forestStandAt(x, z)) return 1;
  return kind === 'shrub' ? 1.5 : 2.2;
}

/** Compact seeded plants by their existing chunk IDs for transfer to the renderer. */
export function packGroundCoverByChunk(entries, entryPathMask = () => false, clearance = 0) {
  if (!Array.isArray(entries) || typeof entryPathMask !== 'function'
      || !Number.isFinite(clearance) || clearance < 0) {
    throw new TypeError('Ground cover packing needs entries, an entry-path mask, and a non-negative clearance');
  }
  const pending = new Map();
  let count = 0;
  let filteredCount = 0;
  for (const entry of entries) {
    const x = entry?.center?.[0], z = entry?.center?.[1], variant = entry?.variant;
    if (typeof entry.chunk !== 'string' || !entry.chunk
        || ![x, z, variant].every(Number.isFinite) || !Number.isInteger(variant)) {
      throw new TypeError('Ground cover entries must have a chunk, finite center, and integer variant');
    }
    const archetypes = entry.type === 'flower' ? FLOWER_ARCHETYPES : SHRUB_ARCHETYPES;
    const archetypeIndex = typeof entry.archetype === 'string'
      ? archetypes.indexOf(entry.archetype)
      : variant;
    if (!Number.isInteger(archetypeIndex) || archetypeIndex < 0 || archetypeIndex >= archetypes.length) {
      throw new TypeError('Ground cover entries must use a known plant archetype');
    }
    if (entryPathMask(x, z, clearance)) {
      filteredCount += 1;
      continue;
    }
    const values = pending.get(entry.chunk) ?? [];
    values.push(x, z, archetypeIndex, variant);
    pending.set(entry.chunk, values);
    count += 1;
  }
  const buckets = new Map([...pending].map(([chunk, values]) => [chunk, new Float32Array(values)]));
  return Object.freeze({ buckets, count, filteredCount });
}

export function groundCoverPlantCount(data) {
  if (data instanceof Float32Array) {
    if (data.length % GROUND_COVER_ENTRY_STRIDE !== 0) throw new TypeError('Packed ground cover has a partial entry');
    return data.length / GROUND_COVER_ENTRY_STRIDE;
  }
  return Array.isArray(data) ? data.length : 0;
}

export function groundCoverPlantAt(data, index) {
  const count = groundCoverPlantCount(data);
  if (!Number.isInteger(index) || index < 0 || index >= count) throw new RangeError('Ground cover index is out of range');
  if (Array.isArray(data)) {
    const plant = data[index];
    const archetypes = plant.type === 'flower' ? FLOWER_ARCHETYPES : SHRUB_ARCHETYPES;
    return { ...plant, archetypeIndex: plant.archetype ? archetypes.indexOf(plant.archetype) : plant.variant };
  }
  const offset = index * GROUND_COVER_ENTRY_STRIDE;
  return {
    center: [data[offset], data[offset + 1]],
    archetypeIndex: data[offset + 2],
    variant: data[offset + 3],
  };
}
