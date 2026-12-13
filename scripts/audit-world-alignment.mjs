import { Matrix4, Vector3 } from 'three';
import { BUILDING_PARCELS, parcelIntersectsRoads, roofSilhouetteAllowance } from '../src/world/buildings.mjs';
import { regionalBuildingMapBound } from '../src/world/building-map-bounds.mjs';
import { buildingCollisionVolumes, blocksWalking, blocksVehicle } from '../src/world/building-collision.mjs';
import { createCollisionBoundsIndex } from '../src/world/collision-bounds-index.mjs';
import { createMinimapBuildingIndex } from '../src/ui/minimap-building-index.mjs';
import { legacyToWorld, ROAD_EDGES, WORLD_MANIFEST, worldToLegacy } from '../src/world/manifest.mjs';
import { worldYawToLegacy } from '../src/world/map-geometry.mjs';
import { TREES } from '../src/world/vegetation.mjs';
import { treeTrunkBound } from '../src/world/tree-trunk.mjs';

// Horizontal geometry only. Avoid terrain sampling and streamed scene dependencies.
const bounds = BUILDING_PARCELS.map(parcel => regionalBuildingMapBound(parcel, {
  worldToLegacy, worldYawToLegacy, terrainHeight: () => 0, roofSilhouetteAllowance,
}));
const radar = createMinimapBuildingIndex(bounds, { localToWorld: legacyToWorld });
const grid = createCollisionBoundsIndex(WORLD_MANIFEST.envelope);
for (const b of bounds) grid.add(b, legacyToWorld(b.x, b.z));

const faults = {};
function check(ok, category, id) {
  if (ok) return;
  const report = faults[category] ??= { count: 0, examples: [] };
  report.count++;
  if (report.examples.length < 5) report.examples.push(id);
}

let components = 0, corners = 0;
for (const b of bounds) {
  const world = legacyToWorld(b.x, b.z);
  check(Math.hypot(world.x - b.center[0], world.z - b.center[1]) < 1e-7, 'center', b.id);
  for (const v of buildingCollisionVolumes(b)) {
    components++;
    const center = legacyToWorld(v.x, v.z);
    const footprint = { center: [center.x, center.z], width: v.w, depth: v.d, rotation: worldYawToLegacy(v.rotation) };
    check(!parcelIntersectsRoads(footprint, ROAD_EDGES, .5), 'roadClearance', b.id);
    check(blocksVehicle(b, v.x, v.z, {}, v.rotation), 'vehicle', b.id);
    const transform = new Matrix4().makeRotationY(v.rotation).setPosition(v.x, 0, v.z);
    // Stay one millimetre inside each face to avoid ambiguous tangent contacts.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = new Vector3(sx * (v.w / 2 - .001), 0, sz * (v.d / 2 - .001)).applyMatrix4(transform);
      const w = legacyToWorld(p.x, p.z);
      check(grid.queryCellNeighborhood(w, 0).includes(b), 'collisionGrid', b.id);
      check(radar.query(w.x, w.z, 0).includes(b), 'radar', b.id);
      check(blocksWalking(b, p.x, p.z), 'walking', b.id);
      corners++;
    }
  }
}

let undersizedTrunks = 0;
for (const tree of TREES) {
  const b = treeTrunkBound(tree, worldToLegacy(...tree.center), 0);
  if (b.w < .72) undersizedTrunks++;
  check(blocksWalking(b, b.x, b.z), 'treeCenter', b.id);
  check(!blocksWalking(b, b.x + b.radius * .8, b.z + b.radius * .8), 'treeCorner', b.id);
}
console.log(JSON.stringify({ parcels: bounds.length, components, corners, roads: ROAD_EDGES.length,
  sourceTrees: TREES.length, trunksBelowFormerMinimum: undersizedTrunks, faults }, null, 2));
if (Object.keys(faults).length) process.exitCode = 1;
