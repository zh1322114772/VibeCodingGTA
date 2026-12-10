const URBAN_ROOF_KITS = new Set(['office-tower', 'art-deco', 'midrise-commercial', 'apartment']);
const CAP_OVERHANG_TOTAL = 0.12;
const CAP_THICKNESS = 0.2;
const CROWN_PROFILES = Object.freeze({
  'office-tower': Object.freeze([
    Object.freeze({ widthScale: 0.94, depthScale: 0.94, height: 0.58, colorRole: 'roof' }),
    Object.freeze({ widthScale: 0.68, depthScale: 0.68, height: 0.46, colorRole: 'facade' }),
  ]),
  'art-deco': Object.freeze([
    Object.freeze({ widthScale: 0.94, depthScale: 0.94, height: 0.58, colorRole: 'roof' }),
    Object.freeze({ widthScale: 0.68, depthScale: 0.68, height: 0.46, colorRole: 'facade' }),
    Object.freeze({ widthScale: 0.46, depthScale: 0.46, height: 0.34, colorRole: 'roof' }),
  ]),
});

/** Size a roof cap to the building's final tier, with only a fine coping edge. */
export function urbanRoofCapDimensions(parcel, topTier) {
  if (!parcel || typeof parcel !== 'object' || !topTier || typeof topTier !== 'object') {
    throw new TypeError('Urban roof caps need a parcel and its final building tier');
  }
  if (![parcel.width, parcel.depth, topTier.width, topTier.depth].every(Number.isFinite)
    || parcel.width <= 0 || parcel.depth <= 0 || topTier.width <= 0 || topTier.depth <= 0) {
    throw new RangeError('Urban roof cap dimensions need positive finite footprints');
  }
  if (!URBAN_ROOF_KITS.has(parcel.kit)) return null;
  if (topTier.width > parcel.width || topTier.depth > parcel.depth) {
    throw new RangeError('Urban roof cap tier must fit within its parcel');
  }

  return Object.freeze({
    width: topTier.width + CAP_OVERHANG_TOTAL,
    depth: topTier.depth + CAP_OVERHANG_TOTAL,
    thickness: CAP_THICKNESS,
    centerYOffset: CAP_THICKNESS / 2,
  });
}

/** Stack a compact authored crown flush above the cap and inside its top tier. */
export function urbanRoofCrownTiers(parcel, topTier) {
  const cap = urbanRoofCapDimensions(parcel, topTier);
  const profile = CROWN_PROFILES[parcel.kit];
  if (!profile) return Object.freeze([]);

  let bottomYOffset = cap.thickness;
  return Object.freeze(profile.map(tier => {
    const result = Object.freeze({
      width: topTier.width * tier.widthScale,
      depth: topTier.depth * tier.depthScale,
      height: tier.height,
      centerYOffset: bottomYOffset + tier.height / 2,
      colorRole: tier.colorRole,
    });
    bottomYOffset += tier.height;
    return result;
  }));
}
