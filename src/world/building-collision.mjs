import { residentialHouseLayout } from './residential-architecture.mjs';

// Match generated parcel collision volumes to the building footprints shown by the renderer.
export function buildingCollisionVolumes(building) {
  if (building.kit === 'detached-house' && building.id?.startsWith('parcel-v2-')) {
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

  // Rendered storefront planters and regional parcels carry their real local
  // width/depth/yaw. Preserve those values instead of treating their expanded
  // axis-aligned broadphase bounds as the player's collision shape.
  if (Number.isFinite(building.width) && Number.isFinite(building.depth))
    return [{ x: building.x, z: building.z, w: building.width, d: building.depth,
      y: building.y, h: building.h, rotation: Number.isFinite(building.rotation) ? building.rotation : 0 }];

  if (!(building.id?.startsWith('parcel-v2-')))
    return [{ x: building.x, z: building.z, w: building.w, d: building.d,
      y: building.y, h: building.h, rotation: 0 }];
  return [{ x: building.x, z: building.z, w: building.width, d: building.depth,
    y: building.y, h: building.h, rotation: building.rotation }];
}

function overlapsActorHeight(volume, actor) {
  if (!actor || !Number.isFinite(actor.y) || !Number.isFinite(actor.height) || actor.height <= 0) return true;
  const volumeY = Number.isFinite(volume.y) ? volume.y : 0;
  const volumeHeight = Number.isFinite(volume.h) && volume.h >= 0 ? volume.h : Infinity;
  return actor.y < volumeY + volumeHeight && actor.y + actor.height > volumeY;
}

export function blocksWalking(building, x, z, radius = 0, actor = null) {
  return buildingCollisionVolumes(building).some(volume => {
    if (!overlapsActorHeight(volume, actor)) return false;
    const cos = Math.cos(volume.rotation), sin = Math.sin(volume.rotation);
    const dx = x - volume.x, dz = z - volume.z;
    return Math.abs(cos * dx - sin * dz) < volume.w / 2 + radius &&
      Math.abs(sin * dx + cos * dz) < volume.d / 2 + radius;
  });
}

// Test a rotated vehicle footprint against a building footprint using the
// separating-axis theorem. Parcel width/depth remain local dimensions; `w/d`
// are only used for legacy axis-aligned bounds that have no raw dimensions.
export function blocksVehicle(building, x, z, vehicle, yaw = 0, padding = .2, actor = null) {
  const buildingWidth = Number.isFinite(building.width) ? building.width : building.w;
  const buildingDepth = Number.isFinite(building.depth) ? building.depth : building.d;
  const buildingYaw = Number.isFinite(building.rotation) && Number.isFinite(building.width)
    ? building.rotation : 0;
  if (![x, z, yaw, buildingWidth, buildingDepth].every(Number.isFinite)) return false;
  if (!overlapsActorHeight({ y: building.y, h: building.h }, actor)) return false;

  const vehicleHalfWidth = 1.025 * (vehicle?.widthScale ?? 1) + padding;
  const vehicleHalfLength = 2.05 * (vehicle?.lengthScale ?? 1) + padding;
  const buildingHalfWidth = buildingWidth / 2, buildingHalfDepth = buildingDepth / 2;
  const vehicleCos = Math.cos(yaw), vehicleSin = Math.sin(yaw);
  const buildingCos = Math.cos(buildingYaw), buildingSin = Math.sin(buildingYaw);
  const dx = x - building.x, dz = z - building.z;
  const axes = [
    [vehicleCos, -vehicleSin], [vehicleSin, vehicleCos],
    [buildingCos, -buildingSin], [buildingSin, buildingCos],
  ];
  const vehicleAxes = [[vehicleCos, -vehicleSin], [vehicleSin, vehicleCos]];
  const buildingAxes = [[buildingCos, -buildingSin], [buildingSin, buildingCos]];
  for (const [ax, az] of axes) {
    const centerDistance = Math.abs(dx * ax + dz * az);
    const vehicleRadius = vehicleHalfWidth * Math.abs(vehicleAxes[0][0] * ax + vehicleAxes[0][1] * az)
      + vehicleHalfLength * Math.abs(vehicleAxes[1][0] * ax + vehicleAxes[1][1] * az);
    const buildingRadius = buildingHalfWidth * Math.abs(buildingAxes[0][0] * ax + buildingAxes[0][1] * az)
      + buildingHalfDepth * Math.abs(buildingAxes[1][0] * ax + buildingAxes[1][1] * az);
    if (centerDistance >= vehicleRadius + buildingRadius) return false;
  }
  return true;
}
