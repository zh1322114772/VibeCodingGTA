import { roofSilhouetteAllowance } from './buildings.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from './urban-building-massing.mjs';

const CROWN_KITS = new Set(['art-deco', 'office-tower', 'midrise-commercial', 'apartment']);
const CROWN_COLORS = Object.freeze(['#d8c8ad', '#c4ad8a', '#9e7e62', '#aaa99b']);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministic stacked roof crowns that stay inside the building collision envelope. */
export function createUrbanRooftopCrown(parcel) {
  if (!parcel || !CROWN_KITS.has(parcel.kit)) return Object.freeze([]);
  const { id, width, depth, height, palette = 0 } = parcel;
  if (typeof id !== 'string' || !id || ![width, depth, height].every(Number.isFinite)
    || width <= 0 || depth <= 0 || height <= 0 || !Number.isInteger(palette)) {
    throw new RangeError('Urban roof crowns need a stable parcel and finite building dimensions');
  }

  const hash = stableHash(`${id}:${palette}:urban-crown`);
  if ((hash >>> 8) % 4 === 0 || height < 10) return Object.freeze([]);
  const allowance = roofSilhouetteAllowance(parcel);
  const profileCount = parcel.kit === 'art-deco' || parcel.kit === 'office-tower' ? 4 : 3;
  const profile = (hash >>> 2) % profileCount;
  const maximumHeight = Math.min(allowance - .34,
    parcel.kit === 'art-deco' ? [2.18, 2.42, 2.3, 2.34][profile]
      : parcel.kit === 'office-tower' ? [1.58, 1.7, 1.64, 1.66][profile] : .42);
  if (maximumHeight < .2) return Object.freeze([]);

  const variant = urbanBuildingVariantForParcel(parcel);
  const roofDimensions = urbanBuildingDimensionsAt(parcel.kit, .999, variant);
  const roofWidth = width * roofDimensions.width;
  const roofDepth = depth * roofDimensions.depth;
  const profiles = parcel.kit === 'art-deco'
    ? [[.86, .68, .48], [.92, .78, .62, .4], [.78, .57, .36], [.9, .67, .47, .29]]
    : parcel.kit === 'office-tower' ? [[.82, .58], [.88, .68, .45], [.72, .52], [.9, .62, .36]]
      : [[.78], [.78], [.78]];
  const ratios = profiles[profile];
  const tierHeight = maximumHeight / ratios.length;
  const offsetX = ((hash >>> 8) % 3 - 1) * width * .018;
  const offsetZ = ((hash >>> 11) % 3 - 1) * depth * .018;
  const startY = height + .3;
  return Object.freeze(ratios.map((ratio, index) => Object.freeze({
    localX: offsetX,
    localZ: offsetZ,
    baseY: startY + tierHeight * index,
    width: roofWidth * ratio,
    depth: roofDepth * (ratio * .82 + .12),
    height: tierHeight,
    color: CROWN_COLORS[(hash >>> (index * 3 + 13)) % CROWN_COLORS.length],
  })));
}
