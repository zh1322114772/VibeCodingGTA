import assert from 'node:assert/strict';
import test from 'node:test';
import {
  blocksVehicleAgainstParkedVehicle,
  blocksWalkingAgainstParkedVehicle,
  parkedVehicleCollisionVolume,
  parkedVehicleFootprintParts,
} from '../src/gameplay/parked-vehicle-collision.mjs';
import { VEHICLE_CLASSES, getVehicleClass } from '../src/gameplay/vehicle-classes.mjs';
import { getVehicleMeshProfile } from '../src/gameplay/vehicle-mesh-profiles.mjs';
import { getVehicleBodyStyle } from '../src/gameplay/vehicle-body-styles.mjs';
import { VEHICLE_BODY_BEVEL_SIZE, VEHICLE_BODY_BEVEL_THICKNESS } from '../src/gameplay/vehicle-mesh-profiles.mjs';
import { vehicleBodiesOverlap, vehicleMoveBlocked } from '../src/gameplay/vehicle-contact.mjs';

function volumeCenterInVehicleLocalSpace(site, volume) {
  const dx = volume.x - site.x, dz = volume.z - site.z;
  return {
    x: Math.cos(site.yaw) * dx - Math.sin(site.yaw) * dz,
    z: Math.sin(site.yaw) * dx + Math.cos(site.yaw) * dz,
  };
}

test('parked-car OBB contains every rendered class body, window, accessory, and wheel', () => {
  for (const vehicle of VEHICLE_CLASSES) for (const yaw of [0, Math.PI / 4, Math.PI / 2]) {
    const site = { x: 31, z: -17, yaw, classId: vehicle.id };
    const volume = parkedVehicleCollisionVolume(site);
    const center = volumeCenterInVehicleLocalSpace(site, volume);

    assert.equal(volume.rotation, yaw);
    assert.ok(volume.width > 0 && volume.depth > 0);
    const parts = parkedVehicleFootprintParts(site);
    const profile = getVehicleMeshProfile(vehicle.id);
    const style = getVehicleBodyStyle(vehicle.id);
    for (const [name, points, width] of [
      ['body-profile', profile.body, style.body[0]],
      ['cabin-profile', profile.cabin, style.cabin[0]],
    ]) {
      const part = parts.find(candidate => candidate.name === name);
      assert.ok(part, `${vehicle.id} has a ${name} footprint`);
      const minY = Math.min(...points.map(([, y]) => y));
      const maxY = Math.max(...points.map(([, y]) => y));
      const minZ = Math.min(...points.map(([z]) => z));
      const maxZ = Math.max(...points.map(([z]) => z));
      assert.ok(part.width / 2 >= (width / 2 + VEHICLE_BODY_BEVEL_THICKNESS) * vehicle.widthScale);
      assert.ok(part.y - part.height / 2 <= (minY - VEHICLE_BODY_BEVEL_SIZE) * vehicle.heightScale + 1e-9);
      assert.ok(part.y + part.height / 2 >= (maxY + VEHICLE_BODY_BEVEL_SIZE) * vehicle.heightScale - 1e-9);
      assert.ok(part.z - part.depth / 2 <= (minZ - VEHICLE_BODY_BEVEL_SIZE) * vehicle.lengthScale + 1e-9);
      assert.ok(part.z + part.depth / 2 >= (maxZ + VEHICLE_BODY_BEVEL_SIZE) * vehicle.lengthScale - 1e-9);
    }
    for (const part of parts) {
      assert.ok(Math.abs(part.x - center.x) + part.width / 2 <= volume.width / 2 + 1e-9,
        `${vehicle.id} ${part.name} extends beyond the parked OBB width`);
      assert.ok(Math.abs(part.z - center.z) + part.depth / 2 <= volume.depth / 2 + 1e-9,
        `${vehicle.id} ${part.name} extends beyond the parked OBB depth`);
      assert.ok(part.y - part.height / 2 >= volume.y - 1e-9,
        `${vehicle.id} ${part.name} extends below the parked vertical bound`);
      assert.ok(part.y + part.height / 2 <= volume.y + volume.h + 1e-9,
        `${vehicle.id} ${part.name} extends above the parked vertical bound`);
    }
  }
});

test('on-foot collision follows the parked car rotation and leaves its AABB-only corner clear', () => {
  const site = { x: 0, z: 0, yaw: Math.PI / 2, classId: 'sedan' };

  assert.equal(blocksWalkingAgainstParkedVehicle(site, 0, -1.1, 0.08), true,
    'the rotated vehicle side blocks a player touching its visible body');
  assert.equal(blocksWalkingAgainstParkedVehicle(site, 0, 1.9, 0.48), false,
    'a point in the old axis-aligned length bound but beyond the rotated car side stays clear');
});

test('vehicle movement blocks on actual parked-vehicle OBB overlap', () => {
  const site = { x: 4, z: -3, yaw: Math.PI / 4, classId: 'suv' };
  assert.equal(blocksVehicleAgainstParkedVehicle(site, 4, -3,
    getVehicleClass('sedan'), -Math.PI / 6, 0.2), true,
  'intersecting rotated vehicle footprints block each other');

  assert.equal(blocksVehicleAgainstParkedVehicle(site, 20, 20,
    getVehicleClass('sedan'), 0, 0.2), false,
  'distant parked cars do not block movement');
});

test('parked-car collision retains the rendered vertical clearance', () => {
  const site = { x: 0, z: 0, yaw: 0, classId: 'suv' };
  assert.equal(blocksWalkingAgainstParkedVehicle(site, 0, 0, 0.1, { y: 0.2, height: 1.8 }, 0), true,
    'a ground-level player intersects the vehicle body');
  assert.equal(blocksWalkingAgainstParkedVehicle(site, 0, 0, 0.1, { y: 3.2, height: 1.8 }, 0), false,
    'an actor entirely above the parked vehicle does not collide with its ground footprint');
});

test('moving car contact follows visible vehicle footprints and vertical clearance', () => {
  const player = { x: 0, z: 0, yaw: 0, halfWidth: 1.025, halfLength: 2.05, y: 0, height: 2.2 };
  const parallelTraffic = { x: 2.3, z: 0, yaw: 0, halfWidth: 1.06, halfLength: 2.05, y: 0, height: 1.55 };
  assert.equal(vehicleBodiesOverlap(player, parallelTraffic, 0.06), false,
    'parallel cars with visible side clearance do not create a radial barrier');
  assert.equal(vehicleBodiesOverlap(player, { ...parallelTraffic, x: 2.0 }, 0.06), true,
    'overlapping side panels still block');
  assert.equal(vehicleBodiesOverlap(player, { ...parallelTraffic, x: 0, z: 4.0 }, 0.06), true,
    'overlapping bumpers still block');
  assert.equal(vehicleBodiesOverlap(player, { ...parallelTraffic, x: 0, z: 0, y: 3.0 }, 0.06), false,
    'cars on a vertically separated road do not block');
});

test('a touching sedan can reverse out without pushing through a stopped vehicle', () => {
  const start = { x:0, z:0, yaw:0, y:0, height:2.2, halfWidth:1.025, halfLength:2.05 };
  const other = { ...start, z:-4, halfWidth:1.06 };
  assert.equal(vehicleMoveBlocked(start,{...start,z:.03},other,.06),false);
  assert.equal(vehicleMoveBlocked(start,{...start,z:-.03},other,.06),true);
  assert.equal(vehicleMoveBlocked(start,{...start,x:.03},other,.06),true);
  assert.equal(vehicleMoveBlocked(start,start,other,.06),true);
  assert.equal(vehicleMoveBlocked({...start,z:.4},start,other,.06),true);
  assert.equal(vehicleMoveBlocked(start,start,{...other,y:4},.06),false);
});

test('a traffic turn cannot swing a corner through a player car', () => {
  const stopped = {x:0,y:0,z:0,yaw:0,halfWidth:1,halfLength:2,height:2};
  const traffic = {...stopped,x:2.2};
  assert.equal(vehicleMoveBlocked(traffic,traffic,stopped,.06),false);
  assert.equal(vehicleMoveBlocked(traffic,{...traffic,yaw:.2},stopped,.06),true);
});
