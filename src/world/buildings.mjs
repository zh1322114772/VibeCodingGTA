import { WORLD_MANIFEST, isWorldLand, isWorldRoad, worldToLegacy } from './manifest.mjs';
import { WESTBROOK_STREETS } from './westbrook-roads.mjs';

export const BUILDING_HUBS = Object.freeze([
  Object.freeze({ id: 'westbrook', center: [-1600, 1000], style: 'suburban', kits: ['detached-house', 'apartment'] }),
  Object.freeze({ id: 'palm-heights', center: [1300, 200], style: 'suburban', kits: ['resort', 'midrise-commercial'] }),
  Object.freeze({ id: 'golden-valley', center: [-3000, -400], style: 'farm', kits: ['rural', 'midrise-commercial'] }),
  Object.freeze({ id: 'redstone', center: [-3400, -2600], style: 'desert', kits: ['art-deco', 'resort'] }),
  Object.freeze({ id: 'san-amaro-airfield', center: [2400, -900], style: 'industrial', kits: ['industrial', 'office-tower'] }),
]);

const BUILDING_KIT_HEIGHTS = Object.freeze({
  'office-tower': [28, 46],
  'midrise-commercial': [12, 22],
  'art-deco': [14, 27],
  'detached-house': [5, 9],
  apartment: [12, 25],
  industrial: [8, 21],
  rural: [4, 10],
  resort: [8, 18],
});

function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function stableSeed(seed, text) {
  let hash = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function inLegacyCore(x, z) {
  const local = worldToLegacy(x, z);
  return local.x >= -850 && local.x <= 850 && local.z >= -1100 && local.z <= 1100;
}

function westbrookLots() {
  const lots = [];
  for (const road of WESTBROOK_STREETS) {
    for (let segment = 1; segment < road.points.length; segment += 1) {
      const [ax, az] = road.points[segment - 1], [bx, bz] = road.points[segment];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      const count = Math.floor(length / 42);
      for (let slot = 0; slot < count; slot += 1) {
        const t = (slot + .5) / count, nx = -dz / length, nz = dx / length;
        for (const side of [-1, 1]) {
          const setback = 24;
          const x = ax + dx * t + nx * setback * side;
          const z = az + dz * t + nz * setback * side;
          // The rendered parcel's local +Z facade faces the street; world Z
          // is reflected when converted to the legacy renderer coordinates.
          const rotation = Math.atan2(-nx * side, nz * side);
          lots.push({ x, z, rotation, source: `${road.id}-${segment}-${slot}-${side}` });
        }
      }
    }
  }
  return lots;
}

export function generateBuildingParcels(seed = WORLD_MANIFEST.seed) {
  const parcels = [];
  const occupiedCells = new Map();
  const spacing = 50;
  const cellSize = spacing;
  const extent = 975;

  for (const hub of BUILDING_HUBS) {
    const random = seededRandom(stableSeed(seed, hub.id));
    let lotIndex = 0;
    const candidates = hub.id === 'westbrook' ? westbrookLots() : Array.from({ length: 1600 }, (_, index) => ({ ix: index % 40, iz: Math.floor(index / 40) }));
    for (const candidate of candidates) {
        if (hub.id !== 'westbrook' && random() > 0.72) continue;
        const x = candidate.x ?? hub.center[0] - extent + candidate.ix * spacing + (random() - 0.5) * 8;
        const z = candidate.z ?? hub.center[1] - extent + candidate.iz * spacing + (random() - 0.5) * 8;
        const width = (candidate.source ? 14 : 17) + random() * (candidate.source ? 7 : 9);
        const depth = (candidate.source ? 14 : 17) + random() * (candidate.source ? 7 : 9);
        const exclusionRadius = Math.max(width, depth) / 2 + 8;
        if (!isWorldLand(x, z) || isWorldRoad(x, z, exclusionRadius) || inLegacyCore(x, z)) continue;
        const cellX = Math.floor(x / cellSize);
        const cellZ = Math.floor(z / cellSize);
        const radius = Math.hypot(width, depth) / 2;
        let overlapsParcel = false;
        for (let dz = -1; dz <= 1 && !overlapsParcel; dz += 1) {
          for (let dx = -1; dx <= 1 && !overlapsParcel; dx += 1) {
            const neighbors = occupiedCells.get(`${cellX + dx},${cellZ + dz}`) ?? [];
            overlapsParcel = neighbors.some(other => Math.hypot(x - other.x, z - other.z) < radius + other.radius);
          }
        }
        if (overlapsParcel) continue;
        const palette = Math.floor(random() * 5);
        const localIndex = lotIndex++;
        const kit = hub.kits[(localIndex + palette) % hub.kits.length];
        const [heightMin, heightMax] = BUILDING_KIT_HEIGHTS[kit];
        const roofShape = (localIndex + palette) % 2 === 0 ? 'parapet' : 'service';
        const facadeVariant = `${hub.style}-${palette + 1}`;
        parcels.push(Object.freeze({
          id: candidate.source ? `parcel-v2-${candidate.source}` : `parcel-v1-${hub.id}-${localIndex}`,
          hub: hub.id,
          style: hub.style,
          kit,
          center: Object.freeze([x, z]),
          width,
          depth,
          height: heightMin + random() * (heightMax - heightMin),
          rotation: candidate.rotation ?? (random() - 0.5) * 0.12,
          palette,
          facadeVariant,
          roofVariant: `${facadeVariant}-${roofShape}`,
        }));
        const key = `${cellX},${cellZ}`;
        const cell = occupiedCells.get(key) ?? [];
        cell.push({ x, z, radius });
        occupiedCells.set(key, cell);
    }
  }
  return Object.freeze(parcels);
}

export function sampleDevelopedAreaKm2(step = 25) {
  if (!Number.isFinite(step) || step <= 0) throw new RangeError('Sampling step must be positive');
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  let developedLandSamples = 0;
  let conservativeRoadSamples = 0;
  for (let z = minZ + step / 2; z < maxZ; z += step) {
    for (let x = minX + step / 2; x < maxX; x += step) {
      const zoned = BUILDING_HUBS.some(hub => Math.abs(x - hub.center[0]) < 975 && Math.abs(z - hub.center[1]) < 975);
      if (!zoned || !isWorldLand(x, z)) continue;
      developedLandSamples += 1;
      if (isWorldRoad(x, z, 4.5)) conservativeRoadSamples += 1;
    }
  }
  const cellAreaKm2 = step * step / 1_000_000;
  const developedLandKm2 = developedLandSamples * cellAreaKm2;
  const routableRoadKm2 = conservativeRoadSamples * cellAreaKm2;
  return Object.freeze({
    samplingStepMeters: step,
    developedLandKm2,
    routableRoadKm2,
    nonRoadLandKm2: developedLandKm2 - routableRoadKm2,
  });
}

export const BUILDING_PARCELS = generateBuildingParcels();
export const DEVELOPED_AREA = sampleDevelopedAreaKm2(25);
