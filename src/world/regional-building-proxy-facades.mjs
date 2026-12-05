import { facadeWindowGrid } from './facade-window-grid.mjs';
import { urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from './urban-building-massing.mjs';

const WINDOWED_KITS = new Set(['office-tower', 'midrise-commercial', 'apartment']);
const COARSE_WINDOWED_KITS = new Set([...WINDOWED_KITS, 'art-deco']);
const FACES = Object.freeze([
  Object.freeze({ yaw: 0, alongX: true, side: 1 }),
  Object.freeze({ yaw: Math.PI, alongX: true, side: -1 }),
  Object.freeze({ yaw: Math.PI / 2, alongX: false, side: 1 }),
  Object.freeze({ yaw: -Math.PI / 2, alongX: false, side: -1 }),
]);

/** Keep mid-distance urban building proxies readable without full-tier trim. */
export function createRegionalBuildingProxyFacades(parcel, { coarse = false } = {}) {
  if (!parcel || typeof parcel !== 'object' || Array.isArray(parcel)) {
    throw new TypeError('A regional building parcel is required');
  }
  if (!(coarse ? COARSE_WINDOWED_KITS : WINDOWED_KITS).has(parcel.kit) || (parcel.style === 'artdeco' && !coarse)
      || (parcel.id?.startsWith('parcel-v2-') && parcel.kit === 'detached-house')) return [];
  if (![parcel.x, parcel.z, parcel.y, parcel.width, parcel.depth, parcel.height, parcel.rotation]
    .every(Number.isFinite) || parcel.width <= 0 || parcel.depth <= 0 || parcel.height <= 0) {
    throw new RangeError('Proxy facade parcels need finite positions and positive dimensions');
  }

  const palette = Number.isInteger(parcel.palette) ? parcel.palette : 0;
  const { columns, depthColumns, floors } = facadeWindowGrid(parcel);
  const variant = urbanBuildingVariantForParcel(parcel);
  const cosine = Math.cos(parcel.rotation);
  const sine = Math.sin(parcel.rotation);
  const floorStride = coarse ? 2 : 1;
  const details = [];

  for (const face of FACES) {
    const normalX = Math.sin(face.yaw);
    const normalZ = Math.cos(face.yaw);
    for (let floor = 0; floor < floors; floor += floorStride) {
      const localY = 1.75 + floor * 3.15;
      if (localY + 1.1 > parcel.height - .22) continue;
      const dimensions = urbanBuildingDimensionsAt(parcel.kit, localY / parcel.height, variant);
      const length = face.alongX ? parcel.width * dimensions.width : parcel.depth * dimensions.depth;
      const offsetX = face.alongX ? 0 : face.side * (parcel.width * dimensions.width / 2 + .065);
      const offsetZ = face.alongX ? face.side * (parcel.depth * dimensions.depth / 2 + .065) : 0;
      const fullCount = face.alongX ? columns : depthColumns;
      const count = coarse ? Math.max(1, Math.floor(length / 6)) : fullCount;
      const spacing = length / (count + 1);
      const windowWidth = Math.min(1.55, spacing * (.48 + (palette % 3) * .035));

      for (let window = 0; window < count; window++) {
        const along = (window - (count - 1) / 2) * spacing;
        const localX = offsetX + (face.alongX ? along : 0);
        const localZ = offsetZ + (face.alongX ? 0 : along);
        const x = parcel.x + cosine * localX + sine * localZ;
        const z = parcel.z - sine * localX + cosine * localZ;
        details.push(Object.freeze({
          position: Object.freeze([x + normalX * .03, parcel.y + localY, z + normalZ * .03]),
          yaw: parcel.rotation + face.yaw,
          scale: Object.freeze([windowWidth, 1.4, .15]),
          color: '#ffffff',
        }));
      }
    }
  }

  return Object.freeze(details);
}
