// The two volumes of the Westbrook detached-house renderer fit within the
// original parcel. Keep the porch and bay inside the walkable collision shape.
export function buildingCollisionVolumes(building) {
  if (!(building.id?.startsWith('parcel-v2-') && building.kit === 'detached-house'))
    return [{ x: building.x, z: building.z, w: building.w, d: building.d,
      y: building.y, h: building.h, rotation: 0 }];
  const cos = Math.cos(building.rotation), sin = Math.sin(building.rotation);
  const w = building.width, d = building.depth;
  const bayX = (building.palette % 2 ? 1 : -1) * w * .16;
  const volume = (x, z, width, depth, height) => ({
    x: building.x + cos * x + sin * z, z: building.z - sin * x + cos * z,
    w: width, d: depth, y: building.y, h: height, rotation: building.rotation,
  });
  return [volume(0, -d * .16, w, d * .68, building.h),
    volume(0, d * .34, w * .6, d * .32, Math.min(building.h, 3.8)),
    volume(0, d / 2 + .7, 3.35, 1.5, 2.6),
    volume(bayX, d / 2 + .28, 2.8, .56, 2.8)];
}

export function blocksWalking(building, x, z, radius = 0) {
  return buildingCollisionVolumes(building).some(volume => {
    const cos = Math.cos(volume.rotation), sin = Math.sin(volume.rotation);
    const dx = x - volume.x, dz = z - volume.z;
    return Math.abs(cos * dx - sin * dz) < volume.w / 2 + radius &&
      Math.abs(sin * dx + cos * dz) < volume.d / 2 + radius;
  });
}
