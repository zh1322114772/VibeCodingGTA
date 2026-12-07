import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS, BUILDING_HUBS, generateBuildingParcels } from '../src/world/buildings.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';

const LOW_DENSITY_ZONES = Object.freeze({
  'golden-valley': { stride: 1, nodes: [
    { center: [-3000, -400], radius: 380 },
    { center: [-3420, -650], radius: 220 },
    { center: [-2600, -100], radius: 210 },
    { center: [-2400, -850], radius: 200 },
    { center: [-3500, -100], radius: 190 },
    { center: [-2270, -330], radius: 190 },
    { center: [-3670, -330], radius: 190 },
    { center: [-2970, -795], radius: 190 },
    { center: [-2970, 135], radius: 190 },
    { center: [-2170, -470], radius: 180 },
    { center: [-4030, -470], radius: 180 },
    { center: [-3100, 140], radius: 180 },
    { center: [-3100, -1080], radius: 180 },
    { center: [-1800, -335], radius: 300 },
    { center: [-4120, -335], radius: 300 },
    { center: [-2960, -1095], radius: 300 },
    { center: [-2960, 425], radius: 300 },
    { center: [-2140, -872], radius: 300 },
    { center: [-3780, -872], radius: 300 },
    { center: [-2140, 202], radius: 300 },
    { center: [-3780, 202], radius: 300 },
  ] },
  redstone: { stride: 1, nodes: [
    { center: [-3400, -2600], radius: 320 },
    { center: [-3720, -2200], radius: 220 },
    { center: [-3160, -2200], radius: 220 },
    { center: [-3540, -2510], radius: 190 },
    { center: [-3280, -2050], radius: 190 },
  ] },
  pinewood: { stride: 2, nodes: [
    { center: [2000, -2800], radius: 320 },
    { center: [1750, -3500], radius: 230 },
    { center: [2550, -3700], radius: 230 },
  ] },
  'northern-range': { center: [100, -3400], radius: 280, stride: 5 },
  'starfish-key': { center: [4000, 3800], radius: 360, stride: 2 },
  'silver-lake': { stride: 2, nodes: [
    { center: [-1380, -2880], radius: 260 },
    { center: [-1500, -1150], radius: 200 },
  ] },
  'west-cape': { center: [-3300, 2800], radius: 450, stride: 3 },
});
const LOW_DENSITY_CLASSES = new Set(['rural', 'mountain', 'scenic']);
const roadsById = new Map(ROAD_EDGES.map(road => [road.id, road]));

function sourceRoad(parcel) {
  return [...roadsById.values()].find(road => parcel.id.startsWith(`parcel-v2-${road.id}-`));
}

function sourceSlot(parcel, road) {
  const suffix = parcel.id.slice(`parcel-v2-${road.id}-`.length);
  const match = suffix.match(/^(\d+)-(-?1)$/);
  assert.ok(match, `${parcel.id} keeps the road-derived slot and side`);
  return Number(match[1]);
}

function distanceToRoad(point, road) {
  let nearest = Infinity;
  for (let index = 1; index < road.points.length; index += 1) {
    const [ax, az] = road.points[index - 1], [bx, bz] = road.points[index];
    const dx = bx - ax, dz = bz - az;
    const lengthSquared = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((point[0] - ax) * dx + (point[1] - az) * dz) / lengthSquared));
    nearest = Math.min(nearest, Math.hypot(point[0] - ax - dx * t, point[1] - az - dz * t));
  }
  return nearest;
}

test('rural, mountain, and scenic frontage is sparse and clustered at settlement nodes', () => {
  for (const parcel of BUILDING_PARCELS) {
    const road = sourceRoad(parcel);
    assert.ok(road, `${parcel.id} has a named source road`);
    if (!LOW_DENSITY_CLASSES.has(road.roadClass)) continue;

    const zone = LOW_DENSITY_ZONES[parcel.hub];
    assert.ok(zone, `${parcel.hub} has an intentional settlement frontage zone`);
    const slot = sourceSlot(parcel, road);
    assert.equal(slot % zone.stride, 0, `${parcel.id} is selected at the sparse class cadence`);
    assert.ok(distanceToRoad(parcel.center, road) <= 58, `${parcel.id} remains frontage to its source road`);

    // Parcel centers are offset from the road by their setback. Allow that
    // setback plus a small parcel-boundary tolerance around the authored node.
    const nodes = zone.nodes ?? [zone];
    assert.ok(nodes.some(({ center, radius }) =>
      Math.hypot(parcel.center[0] - center[0], parcel.center[1] - center[1]) <= radius + 58),
    `${parcel.id} stays inside its settlement node`);
  }

  const countByHubClass = {};
  for (const parcel of BUILDING_PARCELS) {
    const road = sourceRoad(parcel);
    if (!LOW_DENSITY_CLASSES.has(road.roadClass)) continue;
    const key = `${parcel.hub}:${road.roadClass}`;
    countByHubClass[key] = (countByHubClass[key] ?? 0) + 1;
  }
  for (const [key, maximum] of Object.entries({
    'golden-valley:rural': 350,
    'redstone:rural': 250,
    'pinewood:rural': 50,
    'northern-range:mountain': 10,
    'starfish-key:scenic': 30,
    'silver-lake:scenic': 20,
    'west-cape:scenic': 35,
  })) {
    assert.ok(countByHubClass[key] > 0, `${key} retains a small settlement frontage`);
    assert.ok(countByHubClass[key] <= maximum,
      `${key} should not become a continuous road-edge housing row (${countByHubClass[key]} parcels)`);
  }
});

test('Golden Valley setbacks taper into the farm village and tall shop shells stay in its center', () => {
  const farmParcels = BUILDING_PARCELS.filter(parcel => parcel.hub === 'golden-valley');
  assert.ok(farmParcels.length > 250, 'the named farm settlements retain enough frontage');
  assert.ok(farmParcels.every(parcel => parcel.frontageSetback >= 27 && parcel.frontageSetback <= 40),
    'farmstead fronts remain close enough to the road to avoid broad empty verges');
  const setbacks = farmParcels.map(parcel => parcel.frontageSetback);
  assert.ok(Math.max(...setbacks) - Math.min(...setbacks) >= 5,
    'frontage setback changes across the settlement instead of ending at a hard radius');

  const tallVillageShops = farmParcels.filter(parcel => parcel.kit === 'midrise-commercial');
  assert.ok(tallVillageShops.length / farmParcels.length <= 0.15,
    'midrise buildings remain a small village-center feature, not a farmstead default');
  for (const parcel of tallVillageShops) {
    assert.ok(Math.hypot(parcel.center[0] + 3000, parcel.center[1] + 400) <= 220,
      `${parcel.id} stays near the named Golden Valley village center`);
  }
});

test('class-aware thinning is deterministic and retains core, suburban, and world count floors', () => {
  assert.deepEqual(generateBuildingParcels(), BUILDING_PARCELS);
  assert.ok(BUILDING_PARCELS.length >= 3_000,
    'intentional farm and village nodes should preserve the spec minimum of 3,000 valid footprints');

  const count = hub => BUILDING_PARCELS.filter(parcel => parcel.hub === hub).length;
  const metro = ['downtown', 'neon-mile', 'port-azure'].reduce((sum, hub) => sum + count(hub), 0);
  assert.ok(metro >= 1_290, 'compact metropolitan frontage stays above 1,290 after the junction cleanup');
  assert.ok(count('downtown') >= 500);
  assert.ok(count('neon-mile') >= 400);
  assert.ok(count('port-azure') >= 95);
  assert.equal(count('westbrook'), 477, 'planted Westbrook frontage keeps its prior stable count');
  assert.ok(count('palm-heights') >= 775, 'Palm Heights planted hillside frontage stays intact');
  assert.ok(count('northern-range') <= 10, 'the mountain settlement stays small');

  const mountain = BUILDING_PARCELS.filter(parcel => parcel.hub === 'northern-range');
  assert.ok(mountain.every(parcel => parcel.kit === 'rural' || parcel.kit === 'resort'),
    'mountain-node buildings retain their rural/resort kits');
  const palm = BUILDING_PARCELS.filter(parcel => parcel.hub === 'palm-heights');
  assert.ok(palm.filter(parcel => parcel.kit === 'detached-house').length / palm.length >= 0.55,
    'the suburban planting and detached-house mix remains intact');
});

test('stable road-slot IDs survive thinning for the village and island settlement nodes', () => {
  for (const id of [
    'parcel-v2-local-west-cape-fishing-village-loop-39--1',
    'parcel-v2-local-starfish-key-resort-lane-03-2-1',
  ]) {
    assert.ok(BUILDING_PARCELS.some(parcel => parcel.id === id), `${id} remains stable`);
  }

  for (const hub of Object.keys(LOW_DENSITY_ZONES)) {
    assert.ok(BUILDING_PARCELS.some(parcel => parcel.hub === hub),
      `${hub} keeps a named settlement node`);
  }
  assert.equal(BUILDING_HUBS.length, 13);
});
