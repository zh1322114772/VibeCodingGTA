import { residentialHouseLayout } from './residential-architecture.mjs';

// Match generated parcel collision volumes to the building footprints shown by the renderer.
export function buildingCollisionVolumes(building) {
  if (!(building.id?.startsWith('parcel-v2-')))
    return [{ x: building.x, z: building.z, w: building.w, d: building.d,
      y: building.y, h: building.h, rotation: 0 }];
  if (building.kit !== 'detached-house')
    return [{ x: building.x, z: building.z, w: building.width, d: building.depth,
      y: building.y, h: building.h, rotation: building.rotation }];
  const layout = residentialHouseLayout(building);
  const cos = Math.cos(building.rotation), sin = Math.sin(building.rotation);
  const volume = (x, z, width, depth, height) => ({
    x: building.x + cos * x + sin * z, z: building.z - sin * x + cos * z,
    w: width, d: depth, y: building.y, h: height, rotation: building.rotation,
  });
  const { main, wings } = layout;
  const volumes = [volume(main.x, main.z, main.width, main.depth, main.height),
    ...wings.map(wing => volume(wing.x, wing.z, wing.width, wing.depth, wing.height)),
    volume(0, building.depth / 2 + .7, layout.porchWidth, layout.porchDepth, 2.6)];
  if (layout.bayWindow) {
    const bayX = (building.palette % 2 ? 1 : -1) * building.width * .16;
    volumes.push(volume(bayX, building.depth / 2 + .28, 2.8, .56, 2.8));
  }
  return volumes;
}

export function blocksWalking(building, x, z, radius = 0) {
  return buildingCollisionVolumes(building).some(volume => {
    const cos = Math.cos(volume.rotation), sin = Math.sin(volume.rotation);
    const dx = x - volume.x, dz = z - volume.z;
    return Math.abs(cos * dx - sin * dz) < volume.w / 2 + radius &&
      Math.abs(sin * dx + cos * dz) < volume.d / 2 + radius;
  });
}
