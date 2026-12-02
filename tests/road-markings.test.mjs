import test from 'node:test';
import assert from 'node:assert/strict';
import { createJunctionClearance } from '../src/world/road-markings.mjs';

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
