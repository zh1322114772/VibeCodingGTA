import test from 'node:test';
import assert from 'node:assert/strict';
import { createJunctionClearance } from '../src/world/road-markings.mjs';
import { BRIDGE_MARKING_LIFT, BRIDGE_DECK_OFFSET, ROAD_MARKING_LIFT, ROAD_SURFACE_LIFT, roadHalfWidth } from '../src/world/road-surface.mjs';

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

test('regional road ribbons use lane-scale widths by road class', () => {
  assert.equal(roadHalfWidth({ id: 'local-street', kind: 'local' }), 3.8);
  assert.equal(roadHalfWidth({ id: 'ring-golden-valley-redstone' }), 4.6);
  assert.equal(roadHalfWidth({ id: 'golden-valley-silver-lake-farm-road' }), 3.8);
  assert.equal(roadHalfWidth({ id: 'downtown-port-truck-route' }), 5.2);
  assert.equal(roadHalfWidth({ id: 'ocean-drive-starfish-causeway', bridge: true }), 4.8);
  assert.ok(roadHalfWidth({ id: 'local-street', kind: 'local' }) * 2 >= 7.4);
  assert.ok(roadHalfWidth({ id: 'ring-golden-valley-redstone' }) < 7.5);
  assert.ok(ROAD_SURFACE_LIFT < 0.05, 'paved road should follow terrain closely');
  assert.ok(ROAD_MARKING_LIFT > ROAD_SURFACE_LIFT && ROAD_MARKING_LIFT - ROAD_SURFACE_LIFT < 0.03);
  assert.ok(BRIDGE_MARKING_LIFT < 0.03, `lane markings should sit close to the ${BRIDGE_DECK_OFFSET} m bridge deck`);
});
