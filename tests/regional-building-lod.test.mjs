import test from 'node:test';
import assert from 'node:assert/strict';
import { planRegionalBuildingLodInstances } from '../src/world/regional-building-lod.mjs';
import { residentialHouseLayout } from '../src/world/residential-architecture.mjs';

const parcel = (overrides = {}) => ({
  id: 'parcel-urban-a',
  kit: 'apartment',
  x: 10,
  z: 20,
  y: 3,
  width: 12,
  depth: 9,
  height: 18,
  rotation: Math.PI / 3,
  color: '#c8b9a1',
  ...overrides,
});

const flatten = groups => groups.flatMap(group => group.instances);

test('empty source produces no groups for either lazy building tier', () => {
  assert.deepEqual(planRegionalBuildingLodInstances([], 'simplified'), []);
  assert.deepEqual(planRegionalBuildingLodInstances([], 'coarse'), []);
});

test('simplified groups use urban kit zero shells and regional house shells', () => {
  const groups = planRegionalBuildingLodInstances([
    parcel({ id: 'house', kit: 'detached-house' }),
    parcel({ id: 'office', kit: 'office-tower' }),
    parcel({ id: 'rural', kit: 'rural' }),
    parcel({ id: 'apt', kit: 'apartment' }),
  ], 'simplified');

  assert.deepEqual(groups.map(group => group.geometryKey), [
    'apartment:0', 'office-tower:0', 'regional-shell',
  ]);
  assert.deepEqual(groups.find(group => group.geometryKey === 'regional-shell')
    .instances.map(instance => instance.id), ['house', 'rural']);
});

test('coarse tier groups every parcel under the box geometry key', () => {
  const groups = planRegionalBuildingLodInstances([
    parcel({ id: 'house', kit: 'detached-house' }),
    parcel({ id: 'office', kit: 'office-tower' }),
  ], 'coarse');

  assert.deepEqual(groups.map(group => group.geometryKey), ['box']);
  assert.deepEqual(groups[0].instances.map(instance => instance.id), ['house', 'office']);
});

test('output is deterministic across input ordering and preserves base transforms and colors', () => {
  const source = [
    parcel({ id: 'b', kit: 'midrise-commercial', x: -4, z: 7, y: 1, rotation: -.25, color: '#a7725d' }),
    parcel({ id: 'a', kit: 'office-tower', x: 12, z: -6, y: 4, rotation: .5, color: '#d4c5a7' }),
  ];
  const first = planRegionalBuildingLodInstances(source, 'simplified');
  const reversed = planRegionalBuildingLodInstances([...source].reverse(), 'simplified');

  assert.deepEqual(first, reversed);
  assert.deepEqual(flatten(first).map(({ id, position, yaw, scale, color }) => ({
    id, position, yaw, scale, color,
  })).sort((a, b) => a.id.localeCompare(b.id)), [
    { id: 'a', position: [12, 13, -6], yaw: .5, scale: [12, 18, 9], color: '#d4c5a7' },
    { id: 'b', position: [-4, 10, 7], yaw: -.25, scale: [12, 18, 9], color: '#a7725d' },
  ]);
});

test('stepped house body uses deterministic residential main-body dimensions and offset', () => {
  const house = parcel({
    id: 'parcel-v2-house-3--1',
    kit: 'detached-house',
    hub: 'west-cape',
    x: 100,
    z: 50,
    y: 2,
    width: 20,
    depth: 16,
    height: 9,
    rotation: Math.PI / 2,
  });
  const main = residentialHouseLayout(house).main;
  const instance = flatten(planRegionalBuildingLodInstances([house], 'simplified'))[0];
  const expectedX = house.x + Math.cos(house.rotation) * main.x + Math.sin(house.rotation) * main.z;
  const expectedZ = house.z - Math.sin(house.rotation) * main.x + Math.cos(house.rotation) * main.z;

  assert.equal(instance.geometryKey, 'regional-shell');
  assert.deepEqual(instance.position, [expectedX, house.y + main.height / 2, expectedZ]);
  assert.deepEqual(instance.scale, [main.width, main.height, main.depth]);
  assert.equal(instance.yaw, house.rotation);
  assert.equal(instance.color, house.color);
});

test('rejects invalid tier, dimensions, duplicate IDs, and incomplete parcel descriptors', () => {
  assert.throws(() => planRegionalBuildingLodInstances([], 'full'), RangeError);
  assert.throws(() => planRegionalBuildingLodInstances({}, 'coarse'), TypeError);
  assert.throws(() => planRegionalBuildingLodInstances([parcel({ width: 0 })], 'coarse'), RangeError);
  assert.throws(() => planRegionalBuildingLodInstances([parcel({ x: NaN })], 'coarse'), TypeError);
  assert.throws(() => planRegionalBuildingLodInstances([parcel(), parcel()], 'coarse'), TypeError);
  assert.throws(() => planRegionalBuildingLodInstances([parcel({ color: undefined })], 'coarse'), TypeError);
});
