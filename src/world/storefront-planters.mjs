import { parcelIntersectsRoads } from './buildings.mjs';
import { renderedLocalOffsetToWorld } from './map-geometry.mjs';

const PLANTER_STONES = Object.freeze(['#837665', '#9b8771', '#716d63', '#a08d70']);
const PLANTER_FOLIAGE = Object.freeze(['#496346', '#5f7148', '#466755', '#6d7143']);
const PLANTER_BLOOMS = Object.freeze(['#d38d75', '#c7a36b', '#e1c59e', '#c98192']);
const STOREFRONT_KITS = new Set(['art-deco', 'midrise-commercial']);
const CORE_FRONTAGE_KITS = new Set(['office-tower', 'apartment']);
const CORE_HUBS = new Set(['downtown', 'neon-mile']);
const NEON_MILE_PUBLIC_KITS = new Set(['office-tower', 'apartment', 'art-deco', 'midrise-commercial']);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createStorefrontPlanters(parcel) {
  if (!parcel || (!STOREFRONT_KITS.has(parcel.kit)
    && !(CORE_FRONTAGE_KITS.has(parcel.kit) && CORE_HUBS.has(parcel.hub)))) return [];
  const { id, width, depth } = parcel;
  if (typeof id !== 'string' || !id || !Number.isFinite(width) || !Number.isFinite(depth)
    || width < 12 || depth <= 0 || !Array.isArray(parcel.center) || parcel.center.length !== 2
    || ![...parcel.center, parcel.rotation].every(Number.isFinite)) {
    throw new RangeError('Storefront planters need a stable commercial parcel and usable frontage');
  }

  const hash = stableHash(`${id}:${parcel.palette ?? 0}`);
  const halfWidth = 2.3 / 2;
  const pathHalfWidth = .7;
  const localX = Math.min(4.7, width / 2 - halfWidth - .6);
  const localZ = depth / 2 + 1.55;
  const sidewalkEdge = depth / 2 + 3.2;
  if (localX - halfWidth < pathHalfWidth + .75 || localZ + .5 > sidewalkEdge - .6) return [];

  const entryBeds = [-1, 1].map(side => Object.freeze({
    role: `entry-${side < 0 ? 'left' : 'right'}`,
    localX: side * localX,
    localZ,
    width: 2.3,
    depth: 1,
    height: .42,
    stoneColor: PLANTER_STONES[hash % PLANTER_STONES.length],
    foliageColor: PLANTER_FOLIAGE[Math.floor(hash / 4) % PLANTER_FOLIAGE.length],
    bloomColor: PLANTER_BLOOMS[Math.floor(hash / 16) % PLANTER_BLOOMS.length],
  }));

  // A second, lower planting band breaks up the long turf strip between the
  // entry walks and sidewalk. It follows the lot edge and leaves the sidewalk
  // margin plus a wide, centered pedestrian path unobstructed.
  const edgeWidth = 2.8 + ((hash >>> 5) % 4) * .2;
  const edgeDepth = .5;
  const edgeZ = depth / 2 + 2.34;
  const edgeX = Math.min(width / 2 - edgeWidth / 2 - .45, localX + halfWidth + edgeWidth / 2 + .22);
  if (edgeX - edgeWidth / 2 < pathHalfWidth + .75 || edgeZ + edgeDepth / 2 > sidewalkEdge - .6) return [];
  const edgeBeds = [-1, 1].map(side => Object.freeze({
    role: `street-edge-${side < 0 ? 'left' : 'right'}`,
    localX: side * edgeX,
    localZ: edgeZ,
    width: edgeWidth,
    depth: edgeDepth,
    height: .34 + ((hash >>> 9) % 3) * .03,
    stoneColor: PLANTER_STONES[Math.floor(hash / 4) % PLANTER_STONES.length],
    foliageColor: PLANTER_FOLIAGE[Math.floor(hash / 8) % PLANTER_FOLIAGE.length],
    bloomColor: PLANTER_BLOOMS[Math.floor(hash / 16) % PLANTER_BLOOMS.length],
  }));

  return Object.freeze([...entryBeds, ...edgeBeds].filter(bed => {
    const offset = renderedLocalOffsetToWorld(parcel.rotation, bed.localX, bed.localZ);
    const center = [parcel.center[0] + offset.x, parcel.center[1] + offset.z];
    return !parcelIntersectsRoads({
      center,
      width: bed.width,
      depth: bed.depth,
      rotation: parcel.rotation,
    }, undefined, 0.5);
  }));
}

/** Select varied paved frontage courts while retaining planted lawns. */
export function createNeonMileForecourt(parcel) {
  if (!parcel || parcel.hub !== 'neon-mile' || !NEON_MILE_PUBLIC_KITS.has(parcel.kit)) return null;
  const { id, width, depth } = parcel;
  const frontageWidth = parcel.frontageWidth ?? width;
  if (typeof id !== 'string' || !id || ![width, depth, frontageWidth].every(Number.isFinite)
    || width < 12 || depth <= 0 || frontageWidth <= 0) {
    throw new RangeError('Neon Mile forecourts need a stable commercial frontage and usable lot');
  }

  const hash = stableHash(`${id}:${parcel.palette ?? 0}:stone-forecourt`);
  const selection = hash % 4;
  const towerOrApartment = ['office-tower', 'apartment'].includes(parcel.kit);
  if (!towerOrApartment && (selection === 2 || hash % 64 === 0)) return null;

  const pavingWidth = Math.min(width, frontageWidth) - 1.1;
  const startZ = depth / 2 + .08;
  const endZ = depth / 2 + 3;
  const treatment = ['limestone-ashlar', 'terracotta-running-bond', 'coral-shell-grid'][(hash >>> 4) % 3];
  const tileWidth = treatment === 'limestone-ashlar' ? 2.1 + ((hash >>> 5) % 3) * .25
    : treatment === 'terracotta-running-bond' ? 1.7 + ((hash >>> 5) % 3) * .2
      : 2.35 + ((hash >>> 5) % 3) * .22;
  const tileDepth = treatment === 'limestone-ashlar' ? .9 + ((hash >>> 8) % 3) * .15
    : treatment === 'terracotta-running-bond' ? .72 + ((hash >>> 8) % 3) * .12
      : .68 + ((hash >>> 8) % 3) * .1;
  const palettes = {
    'limestone-ashlar': ['#b9ad98', '#c2b59e', '#afa28d', '#c8bca5'],
    'terracotta-running-bond': ['#a87968', '#b28370', '#986f61', '#bb8a73'],
    'coral-shell-grid': ['#b6a492', '#c0ad9a', '#a89585', '#c7b49f'],
  };
  const colors = palettes[treatment];
  return Object.freeze({
    treatment,
    halfWidth: pavingWidth / 2,
    pathHalfWidth: .7,
    startZ,
    endZ,
    tileWidth,
    tileDepth,
    color: colors[(hash >>> 11) % colors.length],
    stagger: treatment !== 'limestone-ashlar',
    phaseX: ((hash >>> 11) % 2) * tileWidth / 2,
    phaseZ: ((hash >>> 12) % 2) * tileDepth / 2,
  });
}
