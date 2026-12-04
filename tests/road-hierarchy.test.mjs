import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { ROAD_CLASS_PROFILES, withRoadClass } from '../src/world/road-classes.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';

test('every shared drivable centerline carries a complete authored road profile', () => {
  assert.ok(ROAD_EDGES.length >= 100);
  for (const edge of ROAD_EDGES) {
    const profile = ROAD_CLASS_PROFILES[edge.roadClass];
    assert.ok(profile, `${edge.id} has a known road class`);
    assert.equal(edge.pavedWidthM, profile.pavedWidthM, `${edge.id} has its class width`);
    assert.equal(edge.laneCount, profile.laneCount, `${edge.id} has its lane count`);
    assert.ok(edge.speedLimitKph > 0 && edge.speedLimitKph <= profile.speedLimitKph,
      `${edge.id} stays at or below its class speed limit`);
    assert.equal(edge.speedLimitKph, edge.postedSpeedLimitKph ?? profile.speedLimitKph,
      `${edge.id} carries an explicit lower posted speed where needed`);
    assert.equal(edge.shoulderWidthM, profile.shoulderWidthM, `${edge.id} has shoulder data`);
    assert.equal(edge.markingPattern, profile.markingPattern, `${edge.id} has marking data`);
    assert.ok(edge.pavedWidthM >= edge.laneCount * 3.2, `${edge.id} can fit its lanes`);
    assert.ok(edge.shoulderWidthM * 2 <= edge.pavedWidthM, `${edge.id} shoulder fits paved width`);
    assert.equal(roadHalfWidth(edge), edge.pavedWidthM / 2, `${edge.id} renderer uses its profile width`);
  }
});

test('authored roads represent the regional hierarchy and land-use network', () => {
  const classes = new Set(ROAD_EDGES.map(edge => edge.roadClass));
  for (const roadClass of [
    'highway', 'arterial', 'main-street', 'industrial', 'collector', 'street', 'local',
    'rural', 'mountain', 'scenic', 'causeway', 'ramp',
  ]) assert.ok(classes.has(roadClass), `road hierarchy includes ${roadClass}`);

  const highway = ROAD_EDGES.find(edge => edge.roadClass === 'highway');
  const local = ROAD_EDGES.find(edge => edge.roadClass === 'local');
  assert.ok(highway.pavedWidthM > local.pavedWidthM);
  assert.ok(highway.speedLimitKph > local.speedLimitKph);
  assert.ok(highway.laneCount > local.laneCount);
});

test('regional access roads retain their rural, mountain, and resort character', () => {
  const localRoads = ROAD_EDGES.filter(edge => edge.id.startsWith('local-'));
  const classesFor = region => new Set(localRoads.filter(edge => edge.from === region).map(edge => edge.roadClass));

  assert.ok(classesFor('golden-valley').has('rural'), 'Golden Valley field lanes should use rural profiles');
  assert.ok(classesFor('redstone').has('rural'), 'Redstone wash roads should use rural profiles');
  assert.ok(classesFor('northern-range').has('mountain'), 'Northern Range trail roads should use mountain profiles');
  assert.ok(classesFor('starfish-key').has('scenic'), 'Starfish Key resort access should read as scenic roads');
  assert.ok(!classesFor('starfish-key').has('local'), 'resort access should not inherit the urban local-street profile');
});

test('road classification is attached explicitly and unknown profiles fail', () => {
  const authored = withRoadClass({ id: 'ring-looking-name', points: [[0, 0], [10, 0]] }, 'local');
  assert.equal(authored.roadClass, 'local');
  assert.equal(authored.pavedWidthM, ROAD_CLASS_PROFILES.local.pavedWidthM);
  const windingFarmRoad = withRoadClass({ id: 'winding-farm-road', postedSpeedLimitKph: 25 }, 'rural');
  assert.equal(windingFarmRoad.speedLimitKph, 25, 'a tight rural route can carry a safe lower posted speed');
  assert.throws(() => withRoadClass({ id: 'fast-farm-road', postedSpeedLimitKph: 66 }, 'rural'), RangeError);
  assert.throws(() => withRoadClass({ id: 'new-road' }, 'unclassified'), RangeError);
});
