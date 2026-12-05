import { buildingCollisionVolumes } from './building-collision.mjs';
import { residentialHouseLayout } from './residential-architecture.mjs';

/**
 * Build the shared legacy-scene bound used by regional building rendering,
 * minimap footprints, and atlas footprints.
 *
 * Coordinate and terrain functions are injected so this remains independent
 * of a particular world manifest and can be tested against its exact output.
 */
export function regionalBuildingMapBound(parcel, {
  worldToLegacy,
  worldYawToLegacy,
  terrainHeight,
  roofSilhouetteAllowance,
} = {}) {
  if (!parcel || !Array.isArray(parcel.center) || parcel.center.length !== 2
      || !parcel.center.every(Number.isFinite)
      || ![parcel.width, parcel.depth, parcel.height, parcel.rotation].every(Number.isFinite)
      || parcel.width <= 0 || parcel.depth <= 0 || parcel.height <= 0
      || typeof worldToLegacy !== 'function' || typeof worldYawToLegacy !== 'function'
      || typeof terrainHeight !== 'function' || typeof roofSilhouetteAllowance !== 'function') {
    throw new TypeError('Regional building map bounds need a valid parcel and world transform callbacks');
  }

  const center = worldToLegacy(...parcel.center);
  const rotation = worldYawToLegacy(parcel.rotation);
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const absCosine = Math.abs(cosine), absSine = Math.abs(sine);
  const entryDepth = parcel.id?.startsWith('parcel-v2-') ? 2.8 : 0;
  const houseLayout = residentialHouseLayout(parcel);
  const mapFootprints = houseLayout
    ? buildingCollisionVolumes({ ...parcel, x: center.x, z: center.z, rotation }).map(volume => ({
      x: volume.x,
      z: volume.z,
      width: volume.w,
      depth: volume.d,
      y: volume.y,
      h: volume.h,
      rotation: volume.rotation,
    }))
    : undefined;

  return {
    ...parcel,
    x: center.x,
    z: center.z,
    rotation,
    w: parcel.width * absCosine + (parcel.depth + entryDepth) * absSine,
    d: parcel.width * absSine + (parcel.depth + entryDepth) * absCosine,
    h: parcel.height + roofSilhouetteAllowance(parcel),
    y: terrainHeight(center.x, center.z),
    ...(mapFootprints ? { mapFootprints } : {}),
  };
}
