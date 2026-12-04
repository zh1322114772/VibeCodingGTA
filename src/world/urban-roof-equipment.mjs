import { roofSilhouetteAllowance } from './buildings.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from './urban-building-massing.mjs';

const ROOF_KITS = new Set(['art-deco', 'office-tower']);
const CORE_DISTRICTS = new Set(['downtown', 'neon-mile']);
const EQUIPMENT_COLORS = Object.freeze(['#596563', '#a48e69', '#895f4c', '#768f91']);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic rooftop machinery and access structures for the metropolitan skyline. */
export function createUrbanRoofEquipment(parcel) {
  if (!parcel || !CORE_DISTRICTS.has(parcel.hub) || !ROOF_KITS.has(parcel.kit)) return Object.freeze([]);
  const { id, width, depth, height, palette = 0 } = parcel;
  if (typeof id !== 'string' || !id || ![width, depth, height].every(Number.isFinite)
    || width < 12 || depth < 12 || height <= 0 || !Number.isInteger(palette)) {
    throw new RangeError('Urban rooftop equipment needs a stable tall-building parcel');
  }
  if (height < 18) return Object.freeze([]);

  const hash = stableHash(`${id}:${palette}:urban-roof-equipment-v1`);
  if (hash % 5 === 0) return Object.freeze([]);

  const allowance = roofSilhouetteAllowance(parcel);
  const topLimit = allowance - .06;
  if (topLimit < 1.5) return Object.freeze([]);
  const variant = urbanBuildingVariantForParcel(parcel);
  const roofDimensions = urbanBuildingDimensionsAt(parcel.kit, .999, variant);
  const roofWidth = width * roofDimensions.width;
  const roofDepth = depth * roofDimensions.depth;
  const signX = hash & 1 ? 1 : -1;
  const signZ = hash & 2 ? 1 : -1;
  const anchorX = signX * (roofWidth / 2 - 1.42);
  const anchorZ = signZ * (roofDepth / 2 - 1.42);
  const colors = [0, 1, 2, 3].map(offset => EQUIPMENT_COLORS[(hash >>> (5 + offset * 3)) % EQUIPMENT_COLORS.length]);
  const parts = [];

  const add = (role, localX, localZ, baseY, partWidth, partHeight, partDepth, color, shape = 'box') => {
    if (Math.abs(localX) + partWidth / 2 > roofWidth / 2 - .12
      || Math.abs(localZ) + partDepth / 2 > roofDepth / 2 - .12
      || baseY < .28 || baseY + partHeight > topLimit + 1e-6
      || !['box', 'cylinder'].includes(shape)) {
      throw new RangeError(`Urban roof part ${role} exceeds its roof footprint or clearance`);
    }
    parts.push(Object.freeze({
      role, localX, localZ, baseY,
      width: partWidth, height: partHeight, depth: partDepth, color, shape,
    }));
  };

  const profile = (hash >>> 8) % (parcel.kit === 'art-deco' ? 4 : 2);
  if (profile === 0) {
    add('antenna-foot', anchorX, anchorZ, .3, 1.02, .16, 1.02, colors[1]);
    const mastHeight = Math.min(1.48, topLimit - .62);
    add('antenna-mast', anchorX, anchorZ, .46, .16, mastHeight, .16, colors[0], 'cylinder');
    add('antenna-crossbar', anchorX, anchorZ, .46 + mastHeight * .68, 1.52, .12, .12, colors[2]);
    add('antenna-tip', anchorX, anchorZ, .46 + mastHeight, .14, .12, .14, colors[0], 'cylinder');
  } else if (profile === 1) {
    add('mechanical-plinth', anchorX, anchorZ, .3, 1.18, .16, 1.18, colors[2]);
    add('mechanical-housing', anchorX, anchorZ, .46, 1, Math.min(1.15, topLimit - .57), 1, colors[1]);
    for (let vent = -1; vent <= 1; vent += 1) {
      add('mechanical-vent', anchorX + vent * .27, anchorZ, .56, .14, .54, .14, colors[0], 'cylinder');
    }
    add('mechanical-louver', anchorX, anchorZ - signZ * .62, .54, .82, .22, .12, colors[3]);
  } else if (profile === 2) {
    add('tank-platform', anchorX, anchorZ, .3, 1.28, .16, 1.28, colors[2]);
    for (const dx of [-.29, .29]) for (const dz of [-.29, .29]) {
      add('tank-support', anchorX + dx, anchorZ + dz, .46, .12, .72, .12, colors[0], 'cylinder');
    }
    add('water-tank', anchorX, anchorZ, 1.18, .98, Math.min(1.05, topLimit - 1.32), .98, colors[1], 'cylinder');
    add('tank-cap', anchorX, anchorZ, 2.23, 1.08, .14, 1.08, colors[0]);
  } else {
    const pergolaWidth = 1.3, pergolaDepth = 1.2, postHeight = Math.min(1.55, topLimit - .62);
    for (const dx of [-.45, .45]) for (const dz of [-.4, .4]) {
      add('terrace-post', anchorX + dx, anchorZ + dz, .32, .12, postHeight, .12, colors[0]);
    }
    add('terrace-beam-front', anchorX, anchorZ + .4, .32 + postHeight, pergolaWidth, .16, .16, colors[2]);
    add('terrace-beam-back', anchorX, anchorZ - .4, .32 + postHeight, pergolaWidth, .16, .16, colors[2]);
    for (const dx of [-.42, -.14, .14, .42]) {
      add('terrace-slat', anchorX + dx, anchorZ, .32 + postHeight, .12, .16, pergolaDepth, colors[1]);
    }
  }

  return Object.freeze(parts);
}
