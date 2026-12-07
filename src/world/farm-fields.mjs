import { chunkAddress } from './grid.mjs';
import { BUILDING_PARCELS } from './buildings.mjs';
import { WORLD_MANIFEST, isWorldLand, isWorldRoad, worldElevationOnLand } from './manifest.mjs';

const FIELD_REGION = Object.freeze({ centerX: -3000, centerZ: -400, radiusX: 1520, radiusZ: 1160 });
const FIELD_GRID = Object.freeze({ width: 156, depth: 126, plotWidth: 118, plotDepth: 84 });
// Tile the gaps between the large field plots with useful, drive-by scale
// pasture and crop plots. The previous 31 x 29 m inset left 40–50 m green
// strips between the 78 x 63 m candidate cells, large enough to read as
// abandoned empty terrain. These larger irregular plots close those gaps;
// `fieldClear` and oriented field clearance still keep roads, parcels, and
// neighboring land-use meshes separated.
const INFILL_GRID = Object.freeze({ width: 78, depth: 63, plotWidth: 72, plotDepth: 58 });
const PASTURE_GRID = Object.freeze({ width: 42, depth: 34, plotWidth: 36, plotDepth: 28 });
const FIELD_GAP_M = 2.5;

function hashCell(seed, x, z, salt = 0) {
  let value = Math.imul((x + 0x4000) | 0, 0x45d9f3b)
    ^ Math.imul((z + 0x4000) | 0, 0x119de1f3)
    ^ Math.imul((seed + salt) | 0, 0x3449f5);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 0x1_0000_0000;
}

function rotatePoint(centerX, centerZ, localX, localZ, rotation) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [centerX + cosine * localX - sine * localZ, centerZ + sine * localX + cosine * localZ];
}

function fieldClear(centerX, centerZ, width, depth, rotation) {
  const samples = Math.max(2, Math.ceil(Math.max(width, depth) / 4.8));
  for (let row = 0; row <= samples; row += 1) {
    for (let column = 0; column <= samples; column += 1) {
      const u = column / samples * 2 - 1;
      const v = row / samples * 2 - 1;
      const [x, z] = rotatePoint(centerX, centerZ, u * width * 0.5, v * depth * 0.5, rotation);
      if (!isWorldLand(x, z) || isWorldRoad(x, z, 6.5)) return false;
    }
  }

  // Exclude a buffer around every authored lot so field overlays never cover
  // houses, yards, or their access paths.
  const exclusion = Math.hypot(width, depth) * 0.55 + 10;
  for (const parcel of BUILDING_PARCELS) {
    const dx = centerX - parcel.center[0], dz = centerZ - parcel.center[1];
    if (dx * dx + dz * dz < (exclusion + Math.hypot(parcel.width, parcel.depth) * 0.5) ** 2) return false;
  }
  return true;
}

function fieldsHaveClearance(first, second, gap = FIELD_GAP_M) {
  const firstCos = Math.cos(first.rotation), firstSin = Math.sin(first.rotation);
  const secondCos = Math.cos(second.rotation), secondSin = Math.sin(second.rotation);
  const offsetX = second.center[0] - first.center[0], offsetZ = second.center[1] - first.center[1];
  const axes = [
    [firstCos, firstSin], [-firstSin, firstCos],
    [secondCos, secondSin], [-secondSin, secondCos],
  ];
  return axes.some(([axisX, axisZ]) => {
    const firstRadius = Math.abs(firstCos * axisX + firstSin * axisZ) * first.width * 0.5
      + Math.abs(-firstSin * axisX + firstCos * axisZ) * first.depth * 0.5;
    const secondRadius = Math.abs(secondCos * axisX + secondSin * axisZ) * second.width * 0.5
      + Math.abs(-secondSin * axisX + secondCos * axisZ) * second.depth * 0.5;
    return Math.abs(offsetX * axisX + offsetZ * axisZ) >= firstRadius + secondRadius + gap;
  });
}

function hasFieldClearance(candidate, fields) {
  return fields.every(field => fieldsHaveClearance(candidate, field));
}

/** Stable, road-safe agricultural plots for Golden Valley's streamed chunks. */
export function generateFarmFields(seed = WORLD_MANIFEST.seed) {
  if (!Number.isSafeInteger(seed)) throw new RangeError('Farm field generation needs an integer seed');
  const fields = [];
  const halfWidth = FIELD_GRID.width * 0.5, halfDepth = FIELD_GRID.depth * 0.5;
  const minX = Math.ceil((FIELD_REGION.centerX - FIELD_REGION.radiusX - halfWidth) / FIELD_GRID.width);
  const maxX = Math.floor((FIELD_REGION.centerX + FIELD_REGION.radiusX + halfWidth) / FIELD_GRID.width);
  const minZ = Math.ceil((FIELD_REGION.centerZ - FIELD_REGION.radiusZ - halfDepth) / FIELD_GRID.depth);
  const maxZ = Math.floor((FIELD_REGION.centerZ + FIELD_REGION.radiusZ + halfDepth) / FIELD_GRID.depth);
  const minInfillX = Math.ceil((FIELD_REGION.centerX - FIELD_REGION.radiusX - INFILL_GRID.width * 0.5) / INFILL_GRID.width);
  const maxInfillX = Math.floor((FIELD_REGION.centerX + FIELD_REGION.radiusX + INFILL_GRID.width * 0.5) / INFILL_GRID.width);
  const minInfillZ = Math.ceil((FIELD_REGION.centerZ - FIELD_REGION.radiusZ - INFILL_GRID.depth * 0.5) / INFILL_GRID.depth);
  const maxInfillZ = Math.floor((FIELD_REGION.centerZ + FIELD_REGION.radiusZ + INFILL_GRID.depth * 0.5) / INFILL_GRID.depth);

  for (let cellZ = minZ; cellZ <= maxZ; cellZ += 1) {
    for (let cellX = minX; cellX <= maxX; cellX += 1) {
      const jitterX = (hashCell(seed, cellX, cellZ, 1) - 0.5) * 18;
      const jitterZ = (hashCell(seed, cellX, cellZ, 2) - 0.5) * 16;
      const centerX = cellX * FIELD_GRID.width + jitterX;
      const centerZ = cellZ * FIELD_GRID.depth + jitterZ;
      const radius = Math.hypot((centerX - FIELD_REGION.centerX) / FIELD_REGION.radiusX,
        (centerZ - FIELD_REGION.centerZ) / FIELD_REGION.radiusZ);
      if (radius > 1.05 || hashCell(seed, cellX, cellZ, 3) < 0.14) continue;

      const width = FIELD_GRID.plotWidth * (0.86 + hashCell(seed, cellX, cellZ, 4) * 0.14);
      const depth = FIELD_GRID.plotDepth * (0.86 + hashCell(seed, cellX, cellZ, 5) * 0.14);
      const rotation = (hashCell(seed, cellX, cellZ, 6) - 0.5) * 0.72;
      if (!fieldClear(centerX, centerZ, width, depth, rotation)) continue;

      const primary = { center: [centerX, centerZ], width, depth, rotation };
      if (!hasFieldClearance(primary, fields)) continue;

      const address = chunkAddress(centerX, centerZ);
      if (!address) continue;
      const cropRoll = hashCell(seed, cellX, cellZ, 7);
      const kind = cropRoll < 0.52 ? 'crop' : cropRoll < 0.88 ? 'pasture' : 'orchard';
      fields.push(Object.freeze({
        id: `golden-field-v1-${cellX}-${cellZ}`,
        kind,
        center: Object.freeze([centerX, centerZ]),
        width,
        depth,
        rotation,
        variant: Math.floor(hashCell(seed, cellX, cellZ, 8) * 6),
        chunk: `${address.column}:${address.row}`,
      }));
    }
  }

  // Small, irregular plots occupy the broad gaps between the main fields.
  // They reuse the same streamed surface/row/hedge meshes, and are rejected
  // wherever roads, parcels, coast, or neighboring field footprints leave no
  // safe room.
  for (let cellZ = minInfillZ; cellZ < maxInfillZ; cellZ += 1) {
    for (let cellX = minInfillX; cellX < maxInfillX; cellX += 1) {
      const jitterX = (hashCell(seed, cellX, cellZ, 31) - 0.5) * 10;
      const jitterZ = (hashCell(seed, cellX, cellZ, 32) - 0.5) * 8;
      const centerX = (cellX + 0.5) * INFILL_GRID.width + jitterX;
      const centerZ = (cellZ + 0.5) * INFILL_GRID.depth + jitterZ;
      const radius = Math.hypot((centerX - FIELD_REGION.centerX) / FIELD_REGION.radiusX,
        (centerZ - FIELD_REGION.centerZ) / FIELD_REGION.radiusZ);
      if (radius > 1.05 || hashCell(seed, cellX, cellZ, 33) < 0.38) continue;

      const width = INFILL_GRID.plotWidth * (0.9 + hashCell(seed, cellX, cellZ, 34) * 0.1);
      const depth = INFILL_GRID.plotDepth * (0.9 + hashCell(seed, cellX, cellZ, 35) * 0.1);
      const rotation = (hashCell(seed, cellX, cellZ, 36) - 0.5) * 0.28;
      if (!fieldClear(centerX, centerZ, width, depth, rotation)) continue;
      const infill = { center: [centerX, centerZ], width, depth, rotation };
      if (!hasFieldClearance(infill, fields)) continue;

      const address = chunkAddress(centerX, centerZ);
      if (!address) continue;
      const kind = hashCell(seed, cellX, cellZ, 37) < 0.58 ? 'crop' : 'pasture';
      fields.push(Object.freeze({
        id: `golden-field-v1-gap-${cellX}-${cellZ}`,
        kind,
        center: Object.freeze([centerX, centerZ]),
        width,
        depth,
        rotation,
        variant: Math.floor(hashCell(seed, cellX, cellZ, 38) * 6),
        chunk: `${address.column}:${address.row}`,
      }));
    }
  }

  // Small grazing paddocks, hay plots, and crop strips give the open ground
  // between larger fields a visible rural use. Keep both pasture and crop
  // plots in the mix: pasture adds grass detail, while crop plots add readable
  // furrows from the road. Their 6 x 6 m nominal margins stay below the area
  // of a featureless 100 m² patch, with the normal land, road, parcel, and
  // rotated-footprint checks keeping them out of built lots.
  const minPastureX = Math.ceil((FIELD_REGION.centerX - FIELD_REGION.radiusX - PASTURE_GRID.width * 0.5) / PASTURE_GRID.width);
  const maxPastureX = Math.floor((FIELD_REGION.centerX + FIELD_REGION.radiusX + PASTURE_GRID.width * 0.5) / PASTURE_GRID.width);
  const minPastureZ = Math.ceil((FIELD_REGION.centerZ - FIELD_REGION.radiusZ - PASTURE_GRID.depth * 0.5) / PASTURE_GRID.depth);
  const maxPastureZ = Math.floor((FIELD_REGION.centerZ + FIELD_REGION.radiusZ + PASTURE_GRID.depth * 0.5) / PASTURE_GRID.depth);
  for (let cellZ = minPastureZ; cellZ < maxPastureZ; cellZ += 1) {
    for (let cellX = minPastureX; cellX < maxPastureX; cellX += 1) {
      const jitterX = (hashCell(seed, cellX, cellZ, 41) - 0.5) * 4;
      const jitterZ = (hashCell(seed, cellX, cellZ, 42) - 0.5) * 3;
      const centerX = (cellX + 0.5) * PASTURE_GRID.width + jitterX;
      const centerZ = (cellZ + 0.5) * PASTURE_GRID.depth + jitterZ;
      const radius = Math.hypot((centerX - FIELD_REGION.centerX) / FIELD_REGION.radiusX,
        (centerZ - FIELD_REGION.centerZ) / FIELD_REGION.radiusZ);
      if (radius > 1.05) continue;

      const width = PASTURE_GRID.plotWidth * (0.92 + hashCell(seed, cellX, cellZ, 43) * 0.08);
      const depth = PASTURE_GRID.plotDepth * (0.92 + hashCell(seed, cellX, cellZ, 44) * 0.08);
      const rotation = (hashCell(seed, cellX, cellZ, 45) - 0.5) * 0.2;
      if (!fieldClear(centerX, centerZ, width, depth, rotation)) continue;
      const paddock = { center: [centerX, centerZ], width, depth, rotation };
      if (!hasFieldClearance(paddock, fields)) continue;

      const address = chunkAddress(centerX, centerZ);
      if (!address) continue;
      const use = hashCell(seed, cellX, cellZ, 46);
      fields.push(Object.freeze({
        id: `golden-field-v1-pasture-${cellX}-${cellZ}`,
        // An even crop/pasture balance makes the small infill plots legible
        // as a working agricultural mosaic instead of uninterrupted turf.
        kind: use < 0.44 ? 'pasture' : 'crop',
        center: Object.freeze([centerX, centerZ]),
        width,
        depth,
        rotation,
        variant: Math.floor(hashCell(seed, cellX, cellZ, 47) * 6),
        chunk: `${address.column}:${address.row}`,
      }));
    }
  }
  return Object.freeze(fields);
}

/** Assign each plot to every chunk touched by its rotated footprint. */
export function groupFarmFieldsByChunk(fields, chunkSize = WORLD_MANIFEST.chunkSize) {
  if (!Array.isArray(fields) || !Number.isFinite(chunkSize) || chunkSize <= 0) {
    throw new TypeError('Farm fields and a positive chunk size are required');
  }
  const grouped = new Map();
  for (const field of fields) {
    const radiusX = (Math.abs(Math.cos(field.rotation)) * field.width + Math.abs(Math.sin(field.rotation)) * field.depth) * 0.5;
    const radiusZ = (Math.abs(Math.sin(field.rotation)) * field.width + Math.abs(Math.cos(field.rotation)) * field.depth) * 0.5;
    const [x, z] = field.center;
    const minX = Math.floor((x - radiusX - WORLD_MANIFEST.envelope.minX) / chunkSize);
    const maxX = Math.floor((x + radiusX - WORLD_MANIFEST.envelope.minX) / chunkSize);
    const minZ = Math.floor((z - radiusZ - WORLD_MANIFEST.envelope.minZ) / chunkSize);
    const maxZ = Math.floor((z + radiusZ - WORLD_MANIFEST.envelope.minZ) / chunkSize);
    for (let row = minZ; row <= maxZ; row += 1) {
      for (let column = minX; column <= maxX; column += 1) {
        const key = `${column}:${row}`;
        const bucket = grouped.get(key) ?? [];
        bucket.push(field);
        grouped.set(key, bucket);
      }
    }
  }
  return grouped;
}

/** Small authored pasture paddocks use timber perimeter fences instead of hedges. */
export function isFencedPasturePaddock(field) {
  return field?.kind === 'pasture' && typeof field.id === 'string' && field.id.includes('-pasture-')
    && field.width <= 40 && field.depth <= 32;
}

function clipSegmentToBounds(start, end, bounds) {
  const dx = end[0] - start[0], dz = end[1] - start[1];
  let enter = 0, leave = 1;
  const planes = [
    [-dx, start[0] - bounds.minX], [dx, bounds.maxX - start[0]],
    [-dz, start[1] - bounds.minZ], [dz, bounds.maxZ - start[1]],
  ];
  for (const [denominator, distance] of planes) {
    if (Math.abs(denominator) < 1e-10) {
      if (distance < 0) return null;
      continue;
    }
    const amount = distance / denominator;
    if (denominator < 0) enter = Math.max(enter, amount);
    else leave = Math.min(leave, amount);
    if (enter > leave) return null;
  }
  const clippedStart = [start[0] + dx * enter, start[1] + dz * enter];
  const clippedEnd = [start[0] + dx * leave, start[1] + dz * leave];
  return Math.hypot(clippedEnd[0] - clippedStart[0], clippedEnd[1] - clippedStart[1]) > 0.35
    ? [clippedStart, clippedEnd] : null;
}

/** Build chunk-clipped fence bays for small pasture paddocks only. */
export function* buildPastureFenceSections(fields, {
  bounds,
  spacing = 4.2,
  sectionsPerBatch = 64,
} = {}) {
  if (!Array.isArray(fields) || !bounds) {
    throw new TypeError('Pasture fence sections need field plans and world bounds');
  }
  for (const value of [bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ, spacing]) {
    if (!Number.isFinite(value)) throw new TypeError('Pasture fence section settings must be finite');
  }
  if (bounds.minX >= bounds.maxX || bounds.minZ >= bounds.maxZ || spacing <= 0
      || !Number.isSafeInteger(sectionsPerBatch) || sectionsPerBatch < 1) {
    throw new RangeError('Pasture fence section bounds and spacing must be positive');
  }

  const sections = [];
  let completed = 0;
  for (const field of fields) {
    if (!isFencedPasturePaddock(field)) continue;
    const sides = [
      [[-field.width / 2, -field.depth / 2], [field.width / 2, -field.depth / 2]],
      [[field.width / 2, -field.depth / 2], [field.width / 2, field.depth / 2]],
      [[field.width / 2, field.depth / 2], [-field.width / 2, field.depth / 2]],
      [[-field.width / 2, field.depth / 2], [-field.width / 2, -field.depth / 2]],
    ];
    for (let side = 0; side < sides.length; side += 1) {
      const [localStart, localEnd] = sides[side];
      const fullStart = rotatePoint(field.center[0], field.center[1], ...localStart, field.rotation);
      const fullEnd = rotatePoint(field.center[0], field.center[1], ...localEnd, field.rotation);
      const length = Math.hypot(fullEnd[0] - fullStart[0], fullEnd[1] - fullStart[1]);
      const count = Math.max(1, Math.ceil(length / spacing));
      for (let index = 0; index < count; index += 1) {
        const startRatio = index / count, endRatio = (index + 1) / count;
        const start = [fullStart[0] + (fullEnd[0] - fullStart[0]) * startRatio,
          fullStart[1] + (fullEnd[1] - fullStart[1]) * startRatio];
        const end = [fullStart[0] + (fullEnd[0] - fullStart[0]) * endRatio,
          fullStart[1] + (fullEnd[1] - fullStart[1]) * endRatio];
        const clipped = clipSegmentToBounds(start, end, bounds);
        if (clipped) {
          const [a, b] = clipped;
          const center = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
          // Use half-open chunk bounds so a fence exactly on a seam belongs
          // to one chunk only. The neighboring bay is clipped to that seam.
          const inChunk = center[0] >= bounds.minX && (center[0] < bounds.maxX || center[0] === WORLD_MANIFEST.envelope.maxX)
            && center[1] >= bounds.minZ && (center[1] < bounds.maxZ || center[1] === WORLD_MANIFEST.envelope.maxZ);
          if (inChunk) {
            sections.push(Object.freeze({
              center: Object.freeze(center),
              yaw: Math.atan2(b[1] - a[1], b[0] - a[0]),
              length: Math.hypot(b[0] - a[0], b[1] - a[1]),
              fieldId: field.id,
              side,
            }));
            completed += 1;
            if (completed % sectionsPerBatch === 0) {
              yield { phase: 'pasture-fence-sections', completedSections: completed };
            }
          }
        }
      }
    }
  }
  return Object.freeze(sections);
}

/** Real collision-aware orchard rows, included in the regular tree streaming/LOD system. */
export function generateFarmOrchardTrees(seed = WORLD_MANIFEST.seed, fields = [], existingTrees = []) {
  if (!Number.isSafeInteger(seed) || !Array.isArray(fields) || !Array.isArray(existingTrees)) {
    throw new TypeError('Orchard generation needs an integer seed and field/tree arrays');
  }
  const cellSize = 8;
  const occupied = new Map();
  const addOccupied = (x, z) => {
    const key = `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
    const bucket = occupied.get(key) ?? [];
    bucket.push([x, z]);
    occupied.set(key, bucket);
  };
  for (const tree of existingTrees) addOccupied(tree.center[0], tree.center[1]);

  const orchardTrees = [];
  for (const field of fields) {
    if (field.kind !== 'orchard') continue;
    const [centerX, centerZ] = field.center;
    const columns = Math.floor((field.width - 16) / 8.8);
    const rows = Math.floor((field.depth - 16) / 9.6);
    const startX = -((columns - 1) * 8.8) / 2;
    const startZ = -((rows - 1) * 9.6) / 2;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const slot = row * Math.max(columns, 1) + column;
        const localX = startX + column * 8.8 + (hashCell(seed, slot, row, 21) - 0.5) * 1.1;
        const localZ = startZ + row * 9.6 + (hashCell(seed, column, slot, 22) - 0.5) * 1.1;
        const [x, z] = rotatePoint(centerX, centerZ, localX, localZ, field.rotation);
        if (!isWorldLand(x, z) || isWorldRoad(x, z, 3.5)) continue;
        const cellX = Math.floor(x / cellSize), cellZ = Math.floor(z / cellSize);
        let tooClose = false;
        for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
          for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
            for (const [otherX, otherZ] of occupied.get(`${cellX + dx}:${cellZ + dz}`) ?? []) {
              if (Math.hypot(x - otherX, z - otherZ) < 5.6) { tooClose = true; break; }
            }
          }
        }
        if (tooClose) continue;
        const address = chunkAddress(x, z);
        if (!address) continue;
        const variant = Math.floor(hashCell(seed, column, row, 23) * 4);
        const height = 4.1 * [0.87, 0.96, 1.05, 1.13][variant] * (0.94 + hashCell(seed, column, row, 24) * 0.12);
        orchardTrees.push(Object.freeze({
          id: `golden-orchard-v1-${field.id}-${row}-${column}`,
          species: 'orchard', regionId: 'golden-valley', variant, shape: 'round',
          color: ['#587548', '#68864e', '#718951', '#536f47'][variant],
          center: Object.freeze([x, z]), height, radius: height * 0.27,
          rotation: hashCell(seed, column, row, 25) * Math.PI * 2,
          elevation: worldElevationOnLand(x, z), chunk: `${address.column}:${address.row}`,
        }));
        addOccupied(x, z);
      }
    }
  }
  return Object.freeze(orchardTrees);
}
