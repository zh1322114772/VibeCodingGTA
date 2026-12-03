const SHRUB_VARIANTS = 8;

/**
 * Return a deterministic planting plan in house-local coordinates. These
 * repeated side-yard shrubs make residential plots read as tended lots while
 * leaving the central entry walk clear.
 */
export function residentialYardPlanting(parcel) {
  if (!parcel || parcel.kit !== 'detached-house') return Object.freeze([]);

  const sites = [];
  const sideX = parcel.width / 2 + 1.35;
  const sideStart = -parcel.depth * 0.38;
  const sideStep = parcel.depth * 0.12;

  for (const side of [-1, 1]) {
    for (let index = 0; index < 7; index += 1) {
      const scale = 0.68 + ((parcel.palette + index + (side > 0 ? 2 : 0)) % 4) * 0.05;
      sites.push(Object.freeze({
        kind: 'shrub',
        role: 'side-hedge',
        localX: side * sideX,
        localZ: sideStart + index * sideStep,
        scale: Object.freeze([scale, scale * (0.88 + (index % 3) * 0.06), scale]),
        variant: (parcel.palette + index * 2 + (side > 0 ? 3 : 0)) % SHRUB_VARIANTS,
      }));
    }
  }

  const frontageWidth = parcel.frontageWidth ?? parcel.width + 4;
  const frontageEnd = frontageWidth / 2 - 0.7;
  const frontageZ = Math.min(parcel.depth / 2 + 6, (parcel.frontageSetback ?? 28) - 9);
  for (const side of [-1, 1]) {
    for (let localX = 1.65, index = 0; localX <= frontageEnd; localX += 1.35, index += 1) {
      const scale = 0.74 + ((parcel.palette + index + (side > 0 ? 2 : 0)) % 4) * 0.045;
      sites.push(Object.freeze({
        kind: 'shrub',
        role: 'street-hedge',
        localX: side * localX,
        localZ: frontageZ,
        scale: Object.freeze([scale, scale * (0.56 + (index % 2) * 0.06), scale]),
        variant: (parcel.palette + index * 3 + (side > 0 ? 1 : 0)) % SHRUB_VARIANTS,
      }));
    }
  }

  return Object.freeze(sites);
}
