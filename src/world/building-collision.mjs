import { residentialHouseLayout } from './residential-architecture.mjs';

const WALK_STEP_HEIGHT_METERS = 0.3;

function usableCollisionVolumes(volumes) {
  return volumes.filter(volume => volume
    && [volume.x, volume.z, volume.w, volume.d, volume.rotation].every(Number.isFinite)
    && volume.w > 0 && volume.d > 0);
}

// Match generated parcel collision volumes to the building footprints shown by the renderer.
export function buildingCollisionVolumes(building) {
  // Legacy city bounds retain an aggregate AABB for broadphase/map queries,
  // but may also carry the visible component footprints used by the renderer.
  // Runtime collision must use those components instead of blocking the gaps
  // between them with the aggregate rectangle.
  if (Array.isArray(building.mapFootprints) && building.mapFootprints.length) {
    const footprints = building.mapFootprints
      .filter(footprint => footprint
        && [footprint.x, footprint.z, footprint.width, footprint.depth].every(Number.isFinite)
        && footprint.width > 0 && footprint.depth > 0)
      .map(footprint => ({
        x: footprint.x, z: footprint.z,
        w: footprint.width, d: footprint.depth,
        y: Number.isFinite(footprint.y) ? footprint.y : building.y,
        h: Number.isFinite(footprint.h) ? footprint.h : building.h,
        rotation: Number.isFinite(footprint.rotation) ? footprint.rotation : 0,
      }));
    if (footprints.length) return usableCollisionVolumes(footprints);
  }

  // Service tanks render as scaled cylinders, not solid square prisms. Keep
  // their collision footprint circular so the four square-bound corners stay
  // walkable and driveable.
  if (building.kit === 'port-yard-detail' && building.kind === 'serviceTank') {
    const width = building.width, depth = building.depth;
    if (![width, depth].every(Number.isFinite) || width <= 0 || depth <= 0) return [];
    return usableCollisionVolumes([{
      x: building.x, z: building.z, w: width, d: depth,
      y: building.y, h: building.h,
      rotation: Number.isFinite(building.rotation) ? building.rotation : 0,
      shape: 'circle', radius: Math.min(width, depth) / 2,
    }]);
  }

  // The lighthouse shaft is a narrow cylinder; preserve its circular ground
  // footprint instead of reusing a broad square landmark envelope.
  if (building.kit === 'landmark' && building.kind === 'lighthouse') {
    const radius = Number.isFinite(building.radius) && building.radius > 0
      ? building.radius : Math.min(building.w, building.d) / 2;
    if (!Number.isFinite(radius) || radius <= 0) return [];
    return usableCollisionVolumes([{
      x: building.x, z: building.z, w: radius * 2, d: radius * 2,
      y: Number.isFinite(building.y) ? building.y : 0,
      h: Number.isFinite(building.h) ? building.h : 13,
      rotation: 0, shape: 'circle', radius,
    }]);
  }

  if (building.kind === 'roundabout-island' || building.kind === 'tree-trunk') {
    const radius = Number.isFinite(building.radius) && building.radius > 0
      ? building.radius : Math.min(building.w, building.d) / 2;
    if (!Number.isFinite(radius) || radius <= 0) return [];
    return usableCollisionVolumes([{
      x: building.x, z: building.z, w: radius * 2, d: radius * 2,
      y: Number.isFinite(building.y) ? building.y : 0,
      h: Number.isFinite(building.h) ? building.h : 0.8,
      rotation: 0, shape: 'circle', radius,
    }]);
  }

  // Port gantries and loading canopies are open structures. Colliding against
  // their full footprint would create invisible walls beneath roofs and spans;
  // keep the four visible support posts as separate, accurately sized volumes.
  if (building.kit === 'port-yard-detail'
      && (building.kind === 'gantryCrane' || building.kind === 'loadingCanopy')) {
    const yaw = Number.isFinite(building.rotation) ? building.rotation : 0;
    const cosine = Math.cos(yaw), sine = Math.sin(yaw);
    const crane = building.kind === 'gantryCrane';
    const offsets = crane ? [-.43, .43].flatMap(x => [-.4, .4].map(z => [x, z]))
      : [-.43, .43].flatMap(x => [-.42, .42].map(z => [x, z]));
    const postWidth = building.width * .07, postDepth = building.depth * .07;
    const postHeight = building.h * (crane ? .9 : .88);
    const posts = offsets.map(([x, z]) => ({
      x: building.x + cosine * x * building.width + sine * z * building.depth,
      z: building.z - sine * x * building.width + cosine * z * building.depth,
      w: postWidth, d: postDepth, y: building.y, h: postHeight, rotation: yaw,
    }));
    return usableCollisionVolumes(posts);
  }

  if (building.kit === 'detached-house' && building.id?.startsWith('parcel-v2-')) {
    const layout = residentialHouseLayout(building);
    const cos = Math.cos(building.rotation), sin = Math.sin(building.rotation);
    const volume = (x, z, width, depth, height) => ({
      x: building.x + cos * x + sin * z, z: building.z - sin * x + cos * z,
      w: width, d: depth, y: building.y, h: height, rotation: building.rotation,
    });
    const { main, wings } = layout;
    const front = building.depth / 2;
    const volumes = [volume(main.x, main.z, main.width, main.depth, main.height),
      ...wings.map(wing => volume(wing.x, wing.z, wing.width, wing.depth, wing.height)),
      // The rendered porch is an open roof on four narrow columns. A single
      // porch-sized prism blocks the walkable space between those columns.
      volume(-layout.porchWidth * .42, front + 1.06, .16, .16, 3),
      volume(layout.porchWidth * .42, front + 1.06, .16, .16, 3),
      volume(-layout.porchWidth * .52, front + .12, .12, .12, 2.1),
      volume(layout.porchWidth * .52, front + .12, .12, .12, 2.1)];
    const recess=front-main.z-main.depth/2;
    if(!layout.bayWindow)volumes.push(volume(0,front-recess/2,2.52,recess+.04,3.12));
    if(layout.form==='coastal-modern')
      volumes.push(volume(-layout.porchWidth*.39+.285,front+.76,.66,.65,2.94));
    if (layout.bayWindow) {
      const bayX = (building.palette % 2 ? 1 : -1) * building.width * .16;
      volumes.push(volume(bayX, building.depth / 2 + .28, 2.8, .56, 2.8));
    }
    return usableCollisionVolumes(volumes);
  }

  // Rendered storefront planters and regional parcels carry their real local
  // width/depth/yaw. Preserve those values instead of treating their expanded
  // axis-aligned broadphase bounds as the player's collision shape.
  if (Number.isFinite(building.width) && Number.isFinite(building.depth))
    return usableCollisionVolumes([{ x: building.x, z: building.z, w: building.width, d: building.depth,
      y: building.y, h: building.h, rotation: Number.isFinite(building.rotation) ? building.rotation : 0 }]);

  if (!(building.id?.startsWith('parcel-v2-')))
    return usableCollisionVolumes([{ x: building.x, z: building.z, w: building.w, d: building.d,
      y: building.y, h: building.h, rotation: 0 }]);
  return usableCollisionVolumes([{ x: building.x, z: building.z, w: building.width, d: building.depth,
    y: building.y, h: building.h, rotation: building.rotation }]);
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
    const volumeY = Number.isFinite(volume.y) ? volume.y : 0;
    const volumeHeight = Number.isFinite(volume.h) && volume.h >= 0 ? volume.h : Infinity;
    if (actor && volumeY + volumeHeight <= actor.y + WALK_STEP_HEIGHT_METERS) return false;
    const dx = x - volume.x, dz = z - volume.z;
    if (volume.shape === 'circle') {
      return dx * dx + dz * dz < (volume.radius + radius) ** 2;
    }
    const cos = Math.cos(volume.rotation), sin = Math.sin(volume.rotation);
    const localX = cos * dx - sin * dz, localZ = sin * dx + cos * dz;
    if (radius <= 0) return Math.abs(localX) < volume.w / 2 + radius &&
      Math.abs(localZ) < volume.d / 2 + radius;
    const outsideX = Math.max(Math.abs(localX) - volume.w / 2, 0);
    const outsideZ = Math.max(Math.abs(localZ) - volume.d / 2, 0);
    return outsideX * outsideX + outsideZ * outsideZ < radius * radius;
  });
}

// Test a rotated vehicle footprint against a building footprint using the
// separating-axis theorem. Parcel width/depth remain local dimensions; `w/d`
// are only used for legacy axis-aligned bounds that have no raw dimensions.
export function blocksVehicle(building, x, z, vehicle, yaw = 0, padding = .2, actor = null) {
  if (![x, z, yaw, padding].every(Number.isFinite)) return false;

  const vehicleHalfWidth = 1.025 * (vehicle?.widthScale ?? 1) + padding;
  const vehicleHalfLength = 2.05 * (vehicle?.lengthScale ?? 1) + padding;
  const vehicleCos = Math.cos(yaw), vehicleSin = Math.sin(yaw);
  const vehicleAxes = [[vehicleCos, -vehicleSin], [vehicleSin, vehicleCos]];
  const broadphaseWidth = Number.isFinite(building.w) ? building.w
    : Number.isFinite(building.width) ? building.width * Math.abs(Math.cos(building.rotation || 0))
      + building.depth * Math.abs(Math.sin(building.rotation || 0)) : NaN;
  const broadphaseDepth = Number.isFinite(building.d) ? building.d
    : Number.isFinite(building.depth) ? building.width * Math.abs(Math.sin(building.rotation || 0))
      + building.depth * Math.abs(Math.cos(building.rotation || 0)) : NaN;
  if (Number.isFinite(broadphaseWidth) && Number.isFinite(broadphaseDepth)) {
    const halfWidth = vehicleHalfWidth * Math.abs(vehicleCos) + vehicleHalfLength * Math.abs(vehicleSin);
    const halfDepth = vehicleHalfWidth * Math.abs(vehicleSin) + vehicleHalfLength * Math.abs(vehicleCos);
    if (Math.abs(x - building.x) >= broadphaseWidth / 2 + halfWidth
        || Math.abs(z - building.z) >= broadphaseDepth / 2 + halfDepth) return false;
  }
  return buildingCollisionVolumes(building).some(volume => {
    if (!overlapsActorHeight(volume, actor) || ![volume.x, volume.z, volume.w, volume.d].every(Number.isFinite)) return false;
    if (volume.shape === 'circle') {
      const dx = x - volume.x, dz = z - volume.z;
      const localX = dx * vehicleCos - dz * vehicleSin;
      const localZ = dx * vehicleSin + dz * vehicleCos;
      const closestX = Math.max(-vehicleHalfWidth, Math.min(vehicleHalfWidth, localX));
      const closestZ = Math.max(-vehicleHalfLength, Math.min(vehicleHalfLength, localZ));
      return Math.hypot(localX - closestX, localZ - closestZ) < volume.radius;
    }
    const buildingCos = Math.cos(volume.rotation || 0), buildingSin = Math.sin(volume.rotation || 0);
    const buildingHalfWidth = volume.w / 2, buildingHalfDepth = volume.d / 2;
    const dx = x - volume.x, dz = z - volume.z;
    const buildingAxes = [[buildingCos, -buildingSin], [buildingSin, buildingCos]];
    const axes = [...vehicleAxes, ...buildingAxes];
    for (const [ax, az] of axes) {
      const centerDistance = Math.abs(dx * ax + dz * az);
      const vehicleRadius = vehicleHalfWidth * Math.abs(vehicleAxes[0][0] * ax + vehicleAxes[0][1] * az)
        + vehicleHalfLength * Math.abs(vehicleAxes[1][0] * ax + vehicleAxes[1][1] * az);
      const buildingRadius = buildingHalfWidth * Math.abs(buildingAxes[0][0] * ax + buildingAxes[0][1] * az)
        + buildingHalfDepth * Math.abs(buildingAxes[1][0] * ax + buildingAxes[1][1] * az);
      if (centerDistance >= vehicleRadius + buildingRadius) return false;
    }
    return true;
  });
}

export function blocksVehicleAgainstAny(buildings, x, z, vehicle, yaw = 0, padding = .2, actor = null) {
  if (!Array.isArray(buildings)) throw new TypeError('Vehicle approach collision needs an obstacle list');
  return buildings.some(building => blocksVehicle(building, x, z, vehicle, yaw, padding, actor));
}
