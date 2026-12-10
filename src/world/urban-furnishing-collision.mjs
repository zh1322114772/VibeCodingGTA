const TREE_COLLISION_WIDTH_M = .32;
const TREE_COLLISION_HEIGHT_M = 2.3;

/** Build chunked collision bounds for movement-blocking planned urban furnishings. */
export function createUrbanFurnishingCollisionBoundsByChunk(features, {
  worldToLegacy,
  worldYawToLegacy,
  chunkAddress,
  terrainHeight,
} = {}) {
  if (!Array.isArray(features) || typeof worldToLegacy !== 'function'
      || typeof worldYawToLegacy !== 'function' || typeof chunkAddress !== 'function'
      || typeof terrainHeight !== 'function') {
    throw new TypeError('Urban furnishing collision bounds need features and world callbacks');
  }

  const boundsByChunk = new Map();
  for (const feature of features) {
    if (!feature || feature.blocksMovement === false) continue;
    if (!feature.position || ![feature.position.x, feature.position.z].every(Number.isFinite)) {
      throw new TypeError('Blocking urban furnishings need a finite world position');
    }

    const local = worldToLegacy(feature.position.x, feature.position.z);
    const address = chunkAddress(feature.position.x, feature.position.z);
    if (!address) continue;

    const isTree = feature.kind === 'tree';
    const width = isTree ? TREE_COLLISION_WIDTH_M : feature.width;
    const depth = isTree ? TREE_COLLISION_WIDTH_M : feature.depth;
    const height = isTree ? TREE_COLLISION_HEIGHT_M : feature.height;
    if (!local || ![local.x, local.z, width, depth, height, feature.rotation].every(Number.isFinite)
        || width <= 0 || depth <= 0 || height < 0) {
      throw new TypeError('Blocking urban furnishings need finite dimensions and transforms');
    }

    const bound = {
      id: feature.id,
      x: local.x,
      z: local.z,
      w: width,
      d: depth,
      width,
      depth,
      h: height,
      y: terrainHeight(local.x, local.z),
      rotation: worldYawToLegacy(feature.rotation),
    };
    if (![bound.y, bound.rotation].every(Number.isFinite)) {
      throw new TypeError('Urban furnishing collision transforms must be finite');
    }

    const key = `${address.column}:${address.row}`;
    const bucket = boundsByChunk.get(key) ?? [];
    bucket.push(bound);
    boundsByChunk.set(key, bucket);
  }
  return boundsByChunk;
}
