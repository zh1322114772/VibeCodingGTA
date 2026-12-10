import test from 'node:test';
import assert from 'node:assert/strict';
import { createUrbanFurnishingCollisionBoundsByChunk } from '../src/world/urban-furnishing-collision.mjs';
import { blocksVehicle, blocksWalking } from '../src/world/building-collision.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { planUrbanPublicAccessPaths } from '../src/world/urban-public-surface.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { worldToLegacy } from '../src/world/manifest.mjs';
import { worldYawToLegacy } from '../src/world/map-geometry.mjs';

test('initial urban furnishing collision buckets omit walk-through flowers and keep blocking shapes', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, {
    parcels: BUILDING_PARCELS,
    designAccessibleEmptyFaces: true,
  });
  const face = faces.find(candidate => candidate.id === 'urban-block-cb6773c1');
  assert.ok(face, 'the production Downtown furnishing face exists');
  const pathPlan = planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS });
  const features = planUrbanBlockFurnishings([face], {
    parcels: BUILDING_PARCELS,
    roadEdges: ROAD_EDGES,
    includeOccupiedResiduals: true,
    maxFeaturesPerFace: 128,
    pathPlansByFace: new Map([[face.id, pathPlan]]),
  });
  const flowers = features.filter(feature => feature.kind === 'flowerCluster');
  const bed = features.find(feature => feature.kind === 'landscapeBed');
  const tree = features.find(feature => feature.kind === 'tree');
  assert.ok(flowers.length && bed && tree, 'the production planner supplies flowers, a bed, and a tree');
  assert.ok(flowers.every(feature => feature.blocksMovement === false));

  const terrainHeight = () => 4.25;
  const chunkAddress = (x, z) => ({ column: Math.floor(x / 250), row: Math.floor(z / 250) });
  const boundsByChunk = createUrbanFurnishingCollisionBoundsByChunk(features, {
    worldToLegacy,
    worldYawToLegacy,
    chunkAddress,
    terrainHeight,
  });
  const bounds = [...boundsByChunk.values()].flat();
  const flower = flowers.find(feature => {
    const local = worldToLegacy(feature.position.x, feature.position.z);
    return !bounds.some(bound => blocksWalking(bound, local.x, local.z, .48,
      { y: terrainHeight(local.x, local.z), height: 1.8 }))
      && !bounds.some(bound => blocksVehicle(bound, local.x, local.z,
        { widthScale: 1, lengthScale: 1 }, worldYawToLegacy(feature.rotation), .2,
        { y: terrainHeight(local.x, local.z), height: 2.2 }));
  });
  assert.ok(flower, 'at least one generated flower center clears all blocking furnishings');
  const flowerLocal = worldToLegacy(flower.position.x, flower.position.z);
  const bedLocal = worldToLegacy(bed.position.x, bed.position.z);
  const treeLocal = worldToLegacy(tree.position.x, tree.position.z);
  const flowerChunkKey = `${Math.floor(flower.position.x / 250)}:${Math.floor(flower.position.z / 250)}`;
  const flowerChunkBounds = boundsByChunk.get(flowerChunkKey) ?? [];
  const flowerCollisionBounds = flowerChunkBounds.find(bound => bound.id === flower.id);
  assert.equal(flowerCollisionBounds, undefined, 'walk-through flowers are omitted from the initial chunk collider bucket');

  const bedBound = bounds.find(bound => bound.id === bed.id);
  const treeBound = bounds.find(bound => bound.id === tree.id);
  assert.ok(bedBound && treeBound, 'blocking beds and trees remain indexed');
  assert.deepEqual([bedBound.x, bedBound.z, bedBound.w, bedBound.d, bedBound.y],
    [bedLocal.x, bedLocal.z, bed.width, bed.depth, 4.25]);
  assert.deepEqual([bedBound.h, bedBound.rotation],
    [bed.height, worldYawToLegacy(bed.rotation)]);
  assert.deepEqual([treeBound.x, treeBound.z, treeBound.w, treeBound.d, treeBound.h, treeBound.y],
    [treeLocal.x, treeLocal.z, .32, .32, 2.3, 4.25]);
  assert.equal(treeBound.rotation, worldYawToLegacy(tree.rotation));

  const flowerVolume = {
    id: flower.id,
    x: flowerLocal.x,
    z: flowerLocal.z,
    w: flower.width,
    d: flower.depth,
    width: flower.width,
    depth: flower.depth,
    h: flower.height,
    y: 4.25,
    rotation: worldYawToLegacy(flower.rotation),
  };
  assert.equal(blocksWalking(flowerVolume, flowerLocal.x, flowerLocal.z, .48,
    { y: 4.25, height: 1.8 }), true, 'the old unconditional flower bound blocks a walking actor');
  assert.equal(blocksVehicle(flowerVolume, flowerLocal.x, flowerLocal.z,
    { widthScale: 1, lengthScale: 1 }, flowerVolume.rotation, .2,
    { y: 4.25, height: 2.2 }), true, 'the old unconditional flower bound blocks a car');

  assert.equal(bounds.some(bound => blocksWalking(bound, flowerLocal.x, flowerLocal.z, .48,
    { y: 4.25, height: 1.8 })), false, 'the flower center is walk-through with the filtered initial bounds');
  assert.equal(bounds.some(bound => blocksVehicle(bound, flowerLocal.x, flowerLocal.z,
    { widthScale: 1, lengthScale: 1 }, 0, .2, { y: 4.25, height: 2.2 })), false,
  'the flower center is drive-through with the filtered initial bounds');
});
