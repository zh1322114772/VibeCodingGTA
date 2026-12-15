import test from 'node:test';
import assert from 'node:assert/strict';
import { buildingCollisionVolumes, blocksWalking, blocksVehicle, blocksVehicleAgainstAny } from '../src/world/building-collision.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';
import { portYardCollisionBounds, portYardSceneYaw } from '../src/world/port-yard-details.mjs';
import { resolveCameraObstruction } from '../src/systems/camera-collision.mjs';

function houseOfForm(form) {
  const parcel = BUILDING_PARCELS.find(item => item.kit === 'detached-house' && residentialHouseLayout(item)?.form === form);
  assert.ok(parcel, `the generated city should contain a ${form} house`);
  return { ...parcel, x: 0, z: 0, y: 0, h: 6, height: 6, width: 20, depth: 20, palette: 0, rotation: 0 };
}

test('residential districts use four deterministic house massing forms', () => {
  const forms = new Set(BUILDING_PARCELS
    .filter(parcel => parcel.kit === 'detached-house')
    .map(parcel => residentialHouseLayout(parcel).form));
  assert.deepEqual([...forms].sort(), ['coastal-modern', 'courtyard', 'craftsman', 'ranch']);
  for (const form of forms) {
    const house = houseOfForm(form), layout = residentialHouseLayout(house);
    const volumes = buildingCollisionVolumes(house);
    // One bay or enclosed entry, plus the coastal sun screen.
    assert.equal(volumes.length, layout.wings.length + 1 + 4 + 1 + Number(form==='coastal-modern'));
    assert.ok(blocksWalking(house,0,house.depth/2-.15,.1));
    assert.equal(blocksWalking(house, layout.main.x, layout.main.z), true, `${form} main shell should block walking`);
    for (const wing of layout.wings) {
      assert.equal(blocksWalking(house, wing.x, wing.z), true, `${form} wing should block walking`);
    }
    assert.equal(blocksWalking(house, 0, house.depth / 2 + 2), false, `${form} entry walk should remain clear`);
  }
});

test('craftsman house leaves its front recesses and open porch passable', () => {
  const b = houseOfForm('craftsman');
  assert.equal(blocksWalking(b, 8, 8, .48), false);
  assert.equal(blocksWalking(b, 0, 8, .48), true);
  assert.equal(blocksWalking(b, 0, 11, .48), false,
    'the walkable area between the rendered porch columns stays clear');
  assert.equal(blocksWalking(b, -3.12, 10.12, .1), true,
    'the rendered porch columns remain collidable');
  assert.equal(blocksWalking(b, 2.52, 11.06, .1), true,
    'the rendered outer porch columns remain collidable');
  assert.equal(blocksWalking(b, 8, 3, .48), true);
  assert.equal(blocksWalking(b, -3.2, 10.5, .1), true);
});

test('vehicle collision follows visible house parts instead of the full parcel envelope', () => {
  const house = houseOfForm('craftsman');
  const sedan = { widthScale: 1, lengthScale: 1 };

  assert.equal(blocksWalking(house, 8, 8, .48), false, 'the side yard beside the wing is walkable');
  assert.equal(blocksVehicle(house, 8, 8, sedan, 0), false,
    'the car can pass through the visible side yard rather than hitting the lot-sized box');
  assert.equal(blocksVehicle(house, 0, 6, sedan, 0), true, 'the visible house wing still blocks the car');
});

test('residential collision volumes rotate with their visible geometry', () => {
  const b = { ...houseOfForm('craftsman'), x: 50, z: 30, rotation: Math.PI / 2 };
  assert.equal(blocksWalking(b, 58, 22, .48), false);
  assert.equal(blocksWalking(b, 58, 30, .48), true);
});

test('rotated commercial parcels keep their storefront sidewalk and camera clear', () => {
  const angle = Math.PI * .72;
  const width = 30.6, depth = 20.3;
  const building = { id: 'parcel-v2-neon-test', kit: 'art-deco', x: 880, z: -375,
    width, depth, w: 36.9, d: 32.5, h: 19, y: 2.8, rotation: angle };
  const sidewalkDistance = depth / 2 + 3.2 + 1.075;
  const sidewalk = { x: building.x + Math.sin(angle) * sidewalkDistance,
    z: building.z + Math.cos(angle) * sidewalkDistance };
  assert.equal(blocksWalking(building, sidewalk.x, sidewalk.z, .48), false);
  assert.equal(blocksWalking(building, building.x, building.z, .48), true);

  const anchor = { x: sidewalk.x, y: 4, z: sidewalk.z };
  const cameraDistance = sidewalkDistance + 8.4;
  const desired = { x: building.x + Math.sin(angle) * cameraDistance, y: 8,
    z: building.z + Math.cos(angle) * cameraDistance };
  assert.equal(resolveCameraObstruction(anchor, desired, () => 0, [building]).fraction, 1);
});

test('rotated storefront planter blocks only its visible footprint', () => {
  const planter = { id: 'parcel-v2-example-planter-left', kit: 'commercial-planter',
    x: 0, z: 0, width: 10, depth: 2, rotation: Math.PI / 4,
    // regionalPlanterBounds also carries these conservative broadphase bounds
    w: Math.SQRT2 * 6, d: Math.SQRT2 * 6, h: 0.8, y: 0 };

  assert.equal(blocksWalking(planter, 0, 0, 0.1), true);
  // This point is in the old axis-aligned bounds but outside the rendered OBB.
  assert.equal(blocksWalking(planter, 3.5, 3.5, 0.1), false);
});

test('vehicle collision follows the raw rotated parcel footprint', () => {
  const angle = Math.PI / 4;
  const building = { id: 'parcel-v2-rotated-test', x: 100, z: -40,
    width: 20, depth: 4, rotation: angle,
    // This is the expanded AABB used by camera and placement queries.
    w: 16.97, d: 16.97 };
  const sedan = { widthScale: 1, lengthScale: 1 };

  // 12.5m along the parcel's local width is beyond its 10m half-width plus car.
  // The former AABB-vs-AABB check treated this clear point as blocked.
  const clearX = building.x + Math.cos(angle) * 12.5;
  const clearZ = building.z - Math.sin(angle) * 12.5;
  assert.equal(blocksVehicle(building, clearX, clearZ, sedan, 0), false);
  assert.equal(blocksVehicle(building, building.x, building.z, sedan, 0), true);
});

test('vehicle approach impact checks actual OBB contact instead of distance alone', () => {
  const wall = { id: 'roadside-wall', x: 0, z: 0, w: 10, d: 10, h: 8, y: 0 };
  const sedan = { widthScale: 1, lengthScale: 1 };
  const actor = { y: 0, height: 2.2 };

  assert.equal(blocksVehicleAgainstAny([wall], 0, 7.7, sedan, 0, 0.2, actor), false,
    'a car 2.7 m beyond the wall footprint is close but not colliding');
  assert.equal(blocksVehicleAgainstAny([wall], 0, 7.1, sedan, 0, 0.2, actor), true,
    'the predicted car footprint blocks once it reaches the visible wall');
});

test('other building collision retains its existing axis-aligned behavior', () => {
  const b = { id: 'legacy', x: 0, z: 0, w: 10, d: 20 };
  assert.equal(blocksWalking(b, 5.2, 0, .3), true);
  assert.equal(blocksWalking(b, 5.4, 0, .3), false);
});

test('malformed footprints cannot become invisible vehicle blockers through NaN SAT bounds', () => {
  const sedan = { widthScale: 1, lengthScale: 1 };
  const malformedParcel = {
    id: 'parcel-v2-bad-footprint', x: 0, z: 0,
    width: Number.NaN, depth: Number.NaN, rotation: 0,
    w: 20, d: 20,
  };
  const malformedLegacy = { id: 'legacy-bad-footprint', x: 0, z: 0, w: Number.NaN, d: 10 };

  assert.deepEqual(buildingCollisionVolumes(malformedParcel), [],
    'invalid regional parcel dimensions are excluded before SAT projection');
  assert.equal(blocksVehicle(malformedParcel, 0, 0, sedan), false);
  assert.equal(blocksVehicle(malformedLegacy, 0, 0, sedan), false,
    'NaN projection radii must not make every SAT separation test appear overlapping');
});

test('open Port Azure canopies and gantries block only at their visible support posts', () => {
  const actor = { y: 0, height: 1.8 };
  const crane = {
    id: 'port-face:yard:gantryCrane:1', kit: 'port-yard-detail', kind: 'gantryCrane',
    x: 0, z: 0, width: 11, depth: 4.5, w: 11, d: 4.5, rotation: 0, y: 0, h: 10.5,
  };
  const canopy = {
    id: 'port-face:yard:loadingCanopy:2', kit: 'port-yard-detail', kind: 'loadingCanopy',
    x: 30, z: 0, width: 8, depth: 5.5, w: 8, d: 5.5, rotation: 0, y: 0, h: 4.2,
  };

  assert.equal(blocksWalking(crane, 0, 0, .35, actor), false,
    'the open span beneath a gantry should remain passable');
  assert.equal(blocksWalking(crane, -11 * .43, -4.5 * .4, .35, actor), true,
    'each crane support should block at its rendered column');
  assert.equal(blocksWalking(canopy, 30, 0, .35, actor), false,
    'the open loading canopy should not collide as a solid box');
  assert.equal(blocksWalking(canopy, 30 - 8 * .43, -5.5 * .42, .35, actor), true,
    'a canopy support should block at its rendered column');
});

test('rotated Port Azure collision posts follow the rendered scene yaw', () => {
  const feature = {
    id: 'angled-yard:gantry', kind: 'gantryCrane',
    widthM: 11, depthM: 4.5, heightM: 10.5, rotation: .61,
  };
  const bounds = portYardCollisionBounds(feature, { x: 30, z: -12, y: 1 });
  const cosine = Math.cos(feature.rotation), sine = Math.sin(feature.rotation);
  const actor = { y: 1, height: 1.8 };
  const posts = buildingCollisionVolumes(bounds);

  assert.equal(portYardSceneYaw(feature.rotation), feature.rotation);
  assert.equal(bounds.rotation, portYardSceneYaw(feature.rotation),
    'the collision pose and Three.js InstancedMesh both use the planned yaw in scene coordinates');
  assert.equal(blocksWalking(bounds, bounds.x, bounds.z, .2, actor), false,
    'the open gantry span remains passable');
  for (const localX of [-.43, .43]) for (const localZ of [-.4, .4]) {
    const x = bounds.x + cosine * localX * feature.widthM + sine * localZ * feature.depthM;
    const z = bounds.z - sine * localX * feature.widthM + cosine * localZ * feature.depthM;
    assert.ok(posts.some(post => Math.hypot(post.x - x, post.z - z) < 1e-8),
      'each collision post should occupy the same transformed position as the rendered support');
    assert.equal(blocksWalking(bounds, x, z, .1, actor), true,
      'rendered gantry supports remain solid at their own positions');
  }
});

test('Port Azure service tanks keep their rendered cylindrical corners passable', () => {
  const tank = portYardCollisionBounds({
    id: 'yard:service-tank', kind: 'serviceTank',
    widthM: 3.5, depthM: 3.5, heightM: 4.5, rotation: 0,
  }, { x: 0, z: 0, y: 0 });
  const actor = { y: 0, height: 1.8 };

  assert.equal(buildingCollisionVolumes(tank)[0].shape, 'circle');
  assert.equal(blocksWalking(tank, 0, 0, .1, actor), true,
    'the rendered tank body remains solid');
  assert.equal(blocksWalking(tank, 1.7, 1.7, .48, actor), false,
    'the diagonal corner outside the rendered cylinder and actor radius stays walkable');
  assert.equal(blocksVehicle(tank, 2.9, 2.9, { widthScale: 1, lengthScale: 1 }, 0, .2, actor), false,
    'a vehicle that clears the cylinder corner does not hit its old square AABB');
  assert.equal(blocksVehicle(tank, 2.6, 0, { widthScale: 1, lengthScale: 1 }, 0, .2, actor), true,
    'a vehicle touching the tank along its body still collides');
});

test('lighthouse shaft collision follows its visible circular base instead of the old 3.2 m square', () => {
  const lighthouse = {
    x: 385, z: -620, w: 1.1, d: 1.1, y: 0, h: 13,
    kit: 'landmark', kind: 'lighthouse', radius: .55,
  };
  const actor = { y: 0, height: 1.8 };
  const [shaft] = buildingCollisionVolumes(lighthouse);

  assert.equal(shaft.shape, 'circle');
  assert.equal(shaft.radius, .55);
  assert.equal(blocksWalking(lighthouse, 385, -620, .1, actor), true,
    'the tower remains solid where the visible shaft stands');
  assert.equal(blocksWalking(lighthouse, 385.5, -619.5, .1, actor), false,
    'the square-corner area outside the rendered cylinder stays walkable');
  assert.equal(blocksWalking(lighthouse, 385.8, -620, .1, actor), false,
    'ground access beside the narrow tower remains open');
});

test('roundabout center island blocks actors and vehicles on its circular raised footprint', () => {
  const island = { id: 'san-amaro-roundabout-island', kind: 'roundabout-island',
    x: 0, z: 0, w: 60, d: 60, y: 0, h: .8, radius: 30 };
  const actor = { y: 0, height: 1.8 };
  const sedan = { widthScale: 1, lengthScale: 1 };
  const [volume] = buildingCollisionVolumes(island);

  assert.equal(volume.shape, 'circle');
  assert.equal(volume.radius, 30);
  assert.equal(blocksWalking(island, 0, 0, .48, actor), true);
  assert.equal(blocksWalking(island, 22, 22, .48, actor), false,
    'the square corners outside the rendered circular island stay passable');
  assert.equal(blocksVehicle(island, 0, 0, sedan, 0, .2, actor), true);
  assert.equal(blocksVehicle(island, 23, 23, sedan, 0, .2, actor), false,
    'vehicle paths along the ring are not blocked by an oversized square');
});

test('runtime collision uses attached visible footprints and leaves aggregate gaps clear', () => {
  const building = {
    id: 'legacy-house-with-visible-parts', x: 0, z: 0, w: 20, d: 20, y: 0, h: 8,
    mapFootprints: [
      { x: -6, z: 0, width: 4, depth: 8, rotation: 0 },
      { x: 6, z: 0, width: 4, depth: 8, rotation: 0 },
    ],
  };
  const actor = { y: 0, height: 1.8 };

  assert.equal(blocksWalking(building, -6, 0, .48, actor), true,
    'a visible building component blocks the player');
  assert.equal(blocksWalking(building, 0, 0, .48, actor), false,
    'the gap between visible components remains walkable despite the aggregate AABB');

  const sedan = { widthScale: 1, lengthScale: 1 };
  assert.equal(blocksVehicle(building, -6, 0, sedan, 0, .2, actor), true,
    'a visible building component blocks the vehicle');
  assert.equal(blocksVehicle(building, 0, 0, sedan, 0, .2, actor), false,
    'the vehicle can pass through the gap between visible components');
});

test('attached low component retains its vertical clearance', () => {
  const building = {
    id: 'legacy-house-with-low-porch', x: 0, z: 0, w: 20, d: 20, y: 0, h: 8,
    mapFootprints: [{ x: 0, z: 0, width: 4, depth: 2, y: 0, h: 1, rotation: 0 }],
  };

  assert.equal(blocksWalking(building, 0, 0, .1, { y: 2, height: 1.8 }), false,
    'the shallow porch footprint must not inherit the parent building height');
  assert.deepEqual(buildingCollisionVolumes(building).map(({ y, h }) => ({ y, h })), [{ y: 0, h: 1 }]);
});

test('walking radius follows a round actor footprint around building corners', () => {
  const b = { id: 'legacy-corner', x: 0, z: 0, w: 10, d: 10 };

  assert.equal(blocksWalking(b, 5.3, 5.3, .48), true,
    'a point within the actor radius of both walls still collides');
  assert.equal(blocksWalking(b, 5.35, 5.35, .48), false,
    'the square-expanded corner outside the actor radius should remain walkable');
});

test('on-foot collision allows authored 0.3 m steps and blocks taller props', () => {
  const actor = { y: 2, height: 1.8 };
  const step = { id: 'low-step', x: 0, z: 0, w: 2, d: 2, y: 2, h: 0.3 };
  const barrier = { id: 'raised-barrier', x: 5, z: 0, w: 2, d: 2, y: 2, h: 0.31 };

  assert.equal(blocksWalking(step, 0, 0, 0.48, actor), false,
    'a visible curb or low court edge within the specified step height is traversable');
  assert.equal(blocksWalking(barrier, 5, 0, 0.48, actor), true,
    'a raised obstacle above the step height still blocks the player');
});

test('raised lookout bounds block at deck height but leave the ground route below clear', () => {
  const rail = { id: 'raised-lookout-rail', x: 0, z: 0, w: .5, d: 12.4, y: 8, h: 1.36 };
  const sedan = { widthScale: 1, lengthScale: 1 };

  assert.equal(blocksWalking(rail, 0, 0, .48, { y: 0, height: 1.8 }), false);
  assert.equal(blocksWalking(rail, 0, 0, .48, { y: 8, height: 1.8 }), true);
  assert.equal(blocksWalking(rail, 0, 0, .48, { y: 3, height: 1.8 }), false,
    'an airborne player must pass beneath elevated rail collision instead of being tested at ground height');
  assert.equal(blocksVehicle(rail, 0, 0, sedan, 0, .2, { y: 0, height: 2.2 }), false);
  assert.equal(blocksVehicle(rail, 0, 0, sedan, 0, .2, { y: 8, height: 2.2 }), true);
});

test('missing vertical metadata stays conservatively collidable', () => {
  const legacy = { id: 'legacy-wall', x: 0, z: 0, w: 10, d: 10, h: 6 };
  assert.equal(blocksWalking(legacy, 0, 0, 0, { y: 0, height: 1.8 }), true);
  assert.equal(blocksWalking(legacy, 0, 0, 0), true);
});

test('camera can see out of a house recess but cannot pass through its wing', () => {
  const b = { ...houseOfForm('craftsman'), w: 20, d: 20 };
  const anchor = { x: 8, y: 1.7, z: 8 };
  const outside = resolveCameraObstruction(anchor, { x: 8, y: 2, z: 16 }, () => 0, [b]);
  const throughWing = resolveCameraObstruction(anchor, { x: 0, y: 2, z: 8 }, () => 0, [b]);
  assert.equal(outside.fraction, 1);
  assert.ok(throughWing.fraction > 0 && throughWing.fraction < 1);
});
