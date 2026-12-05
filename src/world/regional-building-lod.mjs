import { residentialHouseLayout } from './residential-architecture.mjs';

const URBAN_SHELL_KITS = new Set([
  'office-tower',
  'art-deco',
  'midrise-commercial',
  'apartment',
]);
const REGIONAL_SHELL_KEY = 'regional-shell';

function validateLod(lod) {
  if (lod !== 'simplified' && lod !== 'coarse') {
    throw new RangeError("lod must be 'simplified' or 'coarse'");
  }
}

function validateParcel(parcel, index, ids) {
  if (!parcel || typeof parcel !== 'object' || Array.isArray(parcel)) {
    throw new TypeError(`parcels[${index}] must be an object`);
  }
  if (typeof parcel.id !== 'string' || parcel.id.length === 0 || ids.has(parcel.id)) {
    throw new TypeError(`parcels[${index}].id must be a unique non-empty string`);
  }
  if (typeof parcel.kit !== 'string' || parcel.kit.length === 0) {
    throw new TypeError(`parcels[${index}].kit must be a non-empty string`);
  }
  const numeric = ['x', 'z', 'y', 'width', 'depth', 'height', 'rotation'];
  if (!numeric.every(key => Number.isFinite(parcel[key]))) {
    throw new TypeError(`parcels[${index}] needs finite x, z, y, width, depth, height, and rotation`);
  }
  if (parcel.width <= 0 || parcel.depth <= 0 || parcel.height <= 0) {
    throw new RangeError(`parcels[${index}] dimensions must be positive`);
  }
  if (typeof parcel.color !== 'string' || parcel.color.length === 0) {
    throw new TypeError(`parcels[${index}].color must be a non-empty string`);
  }
  ids.add(parcel.id);
}

function shellGeometryKey(parcel, lod) {
  if (lod === 'coarse') return 'box';
  return URBAN_SHELL_KITS.has(parcel.kit) ? `${parcel.kit}:0` : REGIONAL_SHELL_KEY;
}

function bodyTransform(parcel) {
  const house = residentialHouseLayout(parcel);
  const body = house?.main;
  const width = body?.width ?? parcel.width;
  const depth = body?.depth ?? parcel.depth;
  const height = body?.height ?? parcel.height;
  const offsetX = body?.x ?? 0;
  const offsetZ = body?.z ?? 0;
  const cosine = Math.cos(parcel.rotation);
  const sine = Math.sin(parcel.rotation);
  return {
    position: Object.freeze([
      parcel.x + cosine * offsetX + sine * offsetZ,
      parcel.y + height / 2,
      parcel.z - sine * offsetX + cosine * offsetZ,
    ]),
    scale: Object.freeze([width, height, depth]),
  };
}

/**
 * Plan one non-full regional building render tier directly from render-space
 * parcel descriptors. Each parcel has x/z center, base y, width/depth/height,
 * render yaw, kit, id, and its instance color. The result is grouped by shell
 * geometry key and sorted so mesh instance order is stable across input order.
 */
export function planRegionalBuildingLodInstances(parcels, lod) {
  validateLod(lod);
  if (!Array.isArray(parcels)) throw new TypeError('parcels must be an array');

  const ids = new Set();
  parcels.forEach((parcel, index) => validateParcel(parcel, index, ids));

  const grouped = new Map();
  for (const parcel of parcels) {
    const geometryKey = shellGeometryKey(parcel, lod);
    const transform = bodyTransform(parcel);
    const instances = grouped.get(geometryKey) ?? [];
    instances.push(Object.freeze({
      id: parcel.id,
      kit: parcel.kit,
      geometryKey,
      position: transform.position,
      yaw: parcel.rotation,
      scale: transform.scale,
      color: parcel.color,
    }));
    grouped.set(geometryKey, instances);
  }

  return Object.freeze([...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([geometryKey, instances]) => Object.freeze({
      geometryKey,
      instances: Object.freeze(instances.sort((a, b) => a.id.localeCompare(b.id))),
    })));
}
