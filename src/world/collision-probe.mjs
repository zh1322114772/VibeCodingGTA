import { blocksVehicle, blocksWalking, buildingCollisionVolumes } from './building-collision.mjs';

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateBounds(bounds, name) {
  if (!Array.isArray(bounds)) throw new TypeError(`${name} must be an array`);
  for (const [index, item] of bounds.entries()) {
    if (!item || typeof item !== 'object' || !finite(item.x) || !finite(item.z)) {
      throw new TypeError(`${name}[${index}] needs finite x and z coordinates`);
    }
  }
}

function volumeRecord(volume) {
  return {
    center: { x: volume.x, z: volume.z },
    dimensions: { width: volume.w, depth: volume.d, height: volume.h ?? null },
    rotation: Number.isFinite(volume.rotation) ? volume.rotation : 0,
  };
}

function rotatedVehicleVolumeOverlaps(volume, x, z, vehicle, yaw, actor) {
  const rotation = Number.isFinite(volume.rotation) ? volume.rotation : 0;
  const cos = Math.abs(Math.cos(rotation)), sin = Math.abs(Math.sin(rotation));
  // blocksVehicle uses w/d as its broadphase box when present. Give it the
  // rotated AABB there, while width/depth retain the exact OBB for its SAT.
  return blocksVehicle({
    ...volume,
    width: volume.w,
    depth: volume.d,
    w: volume.w * cos + volume.d * sin,
    d: volume.w * sin + volume.d * cos,
  }, x, z, vehicle, yaw, undefined, actor);
}

function buildingBlocker(building, index, x, z, mode, actor, vehicle, yaw, walkingRadius) {
  const overlaps = mode === 'onFoot'
    ? blocksWalking(building, x, z, walkingRadius, actor)
    : blocksVehicle(building, x, z, vehicle, yaw, undefined, actor);
  if (!overlaps) return null;

  const matchedComponentVolumes = buildingCollisionVolumes(building).filter(volume => (
    mode === 'onFoot'
      ? blocksWalking(volume, x, z, walkingRadius, actor)
      : rotatedVehicleVolumeOverlaps(volume, x, z, vehicle, yaw, actor)
  )).map(volumeRecord);
  const dimensions = {
    width: Number.isFinite(building.width) ? building.width : building.w ?? null,
    depth: Number.isFinite(building.depth) ? building.depth : building.d ?? null,
    height: Number.isFinite(building.h) ? building.h : null,
  };
  return {
    kind: 'building',
    id: building.id ?? `building-${index}`,
    source: building.source ?? building.kit ?? 'building-bounds',
    center: { x: building.x, z: building.z },
    dimensions,
    rotation: Number.isFinite(building.rotation) ? building.rotation : 0,
    matchedComponentVolumes,
  };
}

function treeBlocker(tree, index, x, z, mode, walkingRadius, carTreeHalfExtents) {
  const halfX = mode === 'onFoot' ? walkingRadius : carTreeHalfExtents.x;
  const halfZ = mode === 'onFoot' ? walkingRadius : carTreeHalfExtents.z;
  const width = tree.w ?? tree.width;
  const depth = tree.d ?? tree.depth;
  if (![width, depth].every(finite) || width < 0 || depth < 0) {
    throw new TypeError(`trees[${index}] needs finite nonnegative w/d or width/depth`);
  }
  if (Math.abs(x - tree.x) >= width / 2 + halfX || Math.abs(z - tree.z) >= depth / 2 + halfZ) return null;
  return {
    kind: 'tree',
    id: tree.id ?? `tree-${index}`,
    source: tree.source ?? tree.species ?? 'tree-bounds',
    center: { x: tree.x, z: tree.z },
    dimensions: { width, depth, height: tree.h ?? tree.height ?? null },
    rotation: Number.isFinite(tree.rotation) ? tree.rotation : 0,
    matchedComponentVolumes: [],
  };
}

/**
 * Read-only collision query for diagnostics. `walkable` reports the supplied
 * land/walkability sample; `blocked` includes that rejection and entity hits.
 */
export function probeCollision({
  x,
  z,
  mode,
  walkable,
  buildings = [],
  trees = [],
  actor = null,
  vehicle = null,
  yaw = 0,
  walkingRadius = 0.48,
  carTreeHalfExtents = { x: 0, z: 0 },
} = {}) {
  if (!finite(x) || !finite(z)) throw new TypeError('Collision probe needs finite x and z coordinates');
  if (mode !== 'onFoot' && mode !== 'car') throw new TypeError('Collision probe mode must be onFoot or car');
  if (typeof walkable !== 'boolean') throw new TypeError('Collision probe walkable must be boolean');
  validateBounds(buildings, 'buildings');
  validateBounds(trees, 'trees');
  if (!finite(walkingRadius) || walkingRadius < 0) throw new TypeError('walkingRadius must be finite and nonnegative');
  if (mode === 'car') {
    if (!vehicle || typeof vehicle !== 'object') throw new TypeError('Car probes need a vehicle profile');
    if (!finite(yaw)) throw new TypeError('Car probes need a finite yaw');
    if (!carTreeHalfExtents || !finite(carTreeHalfExtents.x) || !finite(carTreeHalfExtents.z)
        || carTreeHalfExtents.x < 0 || carTreeHalfExtents.z < 0) {
      throw new TypeError('carTreeHalfExtents needs finite nonnegative x and z values');
    }
  }

  const blockers = [];
  if (!walkable) blockers.push({
    kind: 'walkability', id: null, source: 'land-mask', center: { x, z },
    dimensions: null, rotation: 0, matchedComponentVolumes: [],
  });
  buildings.forEach((building, index) => {
    const blocker = buildingBlocker(building, index, x, z, mode, actor, vehicle, yaw, walkingRadius);
    if (blocker) blockers.push(blocker);
  });
  trees.forEach((tree, index) => {
    const blocker = treeBlocker(tree, index, x, z, mode, walkingRadius, carTreeHalfExtents);
    if (blocker) blockers.push(blocker);
  });
  return { walkable, blocked: blockers.length > 0, blockers };
}
