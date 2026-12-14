import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from './urban-building-massing.mjs';

const DECK_COLORS = Object.freeze(['#8b765f', '#9c8a70', '#726e64', '#a38b6f']);
const RAIL_COLORS = Object.freeze(['#5a5c55', '#555e60', '#6b5345', '#62675c']);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createCommercialBalconies(parcel) {
  if (!parcel || !['art-deco', 'midrise-commercial'].includes(parcel.kit)) return [];
  const { id, width, depth, height, palette = 0 } = parcel;
  if (typeof id !== 'string' || !id || ![width, depth, height].every(Number.isFinite)
    || width <= 0 || depth <= 0 || height <= 0) {
    throw new RangeError('Commercial balconies need a stable parcel and finite building dimensions');
  }

  const hash = stableHash(`${id}:${palette}`);
  const variant = urbanBuildingVariantForParcel(parcel);
  if ((hash >>> 8) % 4 === 0 || height < 10) return Object.freeze([]);
  const usableFloors = Math.max(1, Math.min(3, Math.floor((height - 6.2) / 3.15) + 1));
  const balconyCount = Math.min(1 + ((hash >>> 6) % 2), usableFloors);
  const frontageSlots = [-.24, .24, 0];
  const deckColor = DECK_COLORS[(hash >>> 12) % DECK_COLORS.length];
  const railColor = RAIL_COLORS[(hash >>> 16) % RAIL_COLORS.length];
  return Object.freeze(Array.from({ length: balconyCount }, (_, index) => {
    const slot = (hash >>> (index * 3 + 2)) % frontageSlots.length;
    const floor = (hash + index * 5) % usableFloors;
    const localY = 4.6 + floor * 3.15;
    const wall = urbanBuildingDimensionsAt(parcel.kit, localY / height, variant);
    return Object.freeze({
      localX: frontageSlots[slot] * width * wall.width,
      localY,
      frontFaceOffset: depth * wall.depth / 2,
      width: 2.35 + ((hash >>> (index + 8)) % 3) * .28,
      depth: .95 + ((hash >>> (index + 10)) % 2) * .18,
      railHeight: .78,
      doorWidth: Math.min(1.8, (2.35 + ((hash >>> (index + 8)) % 3) * .28) * .72),
      doorHeight: 2.2,
      deckColor,
      railColor,
    });
  }));
}

/** Anchor each pair to its own floor, including slim tower setbacks. */
export function apartmentBalconyLevel(parcel, level) {
  const y = level * 3.2;
  const variant = urbanBuildingVariantForParcel(parcel);
  const wall = urbanBuildingDimensionsAt('apartment', y / parcel.height, variant);
  const width = parcel.width * wall.width;
  const deckWidth = Math.min(3, width * .4);
  return { y, front: parcel.depth * wall.depth / 2, center: width * .27, deckWidth };
}
