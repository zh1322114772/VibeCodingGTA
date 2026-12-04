import test from 'node:test';
import assert from 'node:assert/strict';
import { createJunctionClearance } from '../src/world/road-markings.mjs';
import { BRIDGE_MARKING_LIFT, BRIDGE_DECK_OFFSET, ROAD_MARKING_LIFT, ROAD_SURFACE_LIFT, roadHalfWidth, roadSurfaceOffsets } from '../src/world/road-surface.mjs';
import { generateSidewalkStreetlights } from '../src/world/street-furniture.mjs';

test('junction clearance detects same-grade roads and ignores bridges and the road itself', () => {
  const east = { id: 'east', points: [[-50, 0], [50, 0]] };
  const north = { id: 'north', points: [[0, -50], [0, 50]] };
  const bridge = { id: 'bridge', bridge: true, points: [[30, -50], [30, 50]] };
  const near = createJunctionClearance([east, north, bridge], 14);
  assert.equal(near(east, 5, 0), true);
  assert.equal(near(east, 20, 0), false);
  assert.equal(near(bridge, 0, 0), false);
  assert.equal(createJunctionClearance([east])(east, 0, 0), false);
});

test('sidewalk junction cutoff follows each crossing road width', () => {
  const sidewalkRoad = { id: 'sidewalk', points: [[-40, 0], [40, 0]] };
  const localCrossing = { id: 'local', pavedWidthM: 7.6, points: [[0, -40], [0, 40]] };
  const localClearance = createJunctionClearance([sidewalkRoad, localCrossing], edge => roadHalfWidth(edge) + .1);
  assert.equal(localClearance(sidewalkRoad, 3.8, 5.2), true, 'trim the sidewalk inside the local carriageway');
  assert.equal(localClearance(sidewalkRoad, 4, 5.2), false, 'resume before the corner apron ends');

  const arterialCrossing = { id: 'arterial', pavedWidthM: 15.2, points: [[0, -40], [0, 40]] };
  const arterialClearance = createJunctionClearance([sidewalkRoad, arterialCrossing], edge => roadHalfWidth(edge) + .1);
  assert.equal(arterialClearance(sidewalkRoad, 7.6, 9), true, 'wider road needs a wider carriageway trim');
  assert.equal(arterialClearance(sidewalkRoad, 7.8, 9), false);
});

test('regional road ribbons use explicit widths, with non-authored compatibility defaults', () => {
  assert.equal(roadHalfWidth({ roadClass: 'local', pavedWidthM: 7.6 }), 3.8);
  assert.equal(roadHalfWidth({ roadClass: 'highway', pavedWidthM: 13.6 }), 6.8);
  assert.equal(roadHalfWidth({ roadClass: 'rural', pavedWidthM: 8.4 }), 4.2);
  assert.equal(roadHalfWidth({ roadClass: 'industrial', pavedWidthM: 10.4 }), 5.2);
  assert.equal(roadHalfWidth({ id: 'anonymous', bridge: true }), 4.8);
  assert.equal(roadHalfWidth({ id: 'anonymous', kind: 'local' }), 3.8);
  assert.equal(roadHalfWidth({ id: 'ring-unknown' }), 4.2, 'road names do not decide ribbon width');
  assert.throws(() => roadHalfWidth({ roadClass: 'highway', pavedWidthM: 0 }), RangeError);
  assert.ok(ROAD_SURFACE_LIFT < 0.05, 'paved road should follow terrain closely');
  assert.ok(ROAD_MARKING_LIFT > ROAD_SURFACE_LIFT && ROAD_MARKING_LIFT - ROAD_SURFACE_LIFT < 0.03);
  assert.ok(BRIDGE_MARKING_LIFT < 0.03, `lane markings should sit close to the ${BRIDGE_DECK_OFFSET} m bridge deck`);
});

test('road surface tessellation keeps lateral terrain samples within three metres', () => {
  const offsets = roadSurfaceOffsets(7.8);
  assert.equal(offsets[0], 7.8);
  assert.equal(offsets.at(-1), -7.8);
  assert.ok(offsets.slice(1).every((offset, index) => Math.abs(offsets[index] - offset) <= 3));
  assert.throws(() => roadSurfaceOffsets(0), RangeError);
});

test('streetlights follow sidewalk roads at stable spacing and clear junctions and obstructions', () => {
  const roads = [
    { id: 'palm-contour', kind: 'local', sidewalk: true, points: [[0, 0], [60, 0], [120, 0]] },
    { id: 'local-westbrook-main', kind: 'local', points: [[0, 20], [120, 20]] },
    { id: 'farm-track', kind: 'local', points: [[0, 40], [120, 40]] },
    { id: 'bridge-sidewalk', kind: 'local', sidewalk: true, bridge: true, points: [[0, 60], [120, 60]] },
  ];
  const options = {
    spacing: 40,
    roadHalfWidth: () => 3.8,
    nearJunction: (_edge, x) => x === 60,
    isLand: (_x, z) => z < 25,
    isClear: (_x, _z, edge, _station, side) => !(edge.id === 'palm-contour' && side === -1),
  };
  const sites = generateSidewalkStreetlights(roads, options);
  assert.equal(sites.length, 6);
  assert.ok(sites.every(site => site.edgeId !== 'farm-track' && site.edgeId !== 'bridge-sidewalk'));
  assert.ok(sites.every(site => site.station !== 60));
  assert.equal(new Set(sites.map(site => site.id)).size, sites.length);
  for (const site of sites) {
    const centerlineZ = site.edgeId === 'palm-contour' ? 0 : 20;
    assert.ok(Math.abs(Math.abs(site.z - centerlineZ) - 4.95) < 1e-9);
  }
});
