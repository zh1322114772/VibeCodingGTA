import assert from 'node:assert/strict';
import test from 'node:test';
import { LANDMARKS } from '../src/world/landmarks.mjs';
import { DOWNTOWN_CIVIC_BOUNDARY_RADIUS, DOWNTOWN_CIVIC_CENTER } from '../src/world/downtown-civic-plaza.mjs';

test('Civic Plaza landmark clears the authored garden and its building footprint', () => {
  const civicPlaza = LANDMARKS.find(landmark => landmark.destinationId === 'destination-v1-downtown-0');
  assert.ok(civicPlaza, 'expected the Downtown Civic Plaza landmark');
  const centerDistance = Math.hypot(
    civicPlaza.center[0] - DOWNTOWN_CIVIC_CENTER[0],
    civicPlaza.center[1] - DOWNTOWN_CIVIC_CENTER[1],
  );
  const requiredDistance = DOWNTOWN_CIVIC_BOUNDARY_RADIUS
    + Math.hypot(civicPlaza.width, civicPlaza.depth) / 2 + 5;
  assert.ok(centerDistance >= requiredDistance,
    `Civic Plaza landmark center is ${centerDistance.toFixed(1)} m from the garden; needs ${requiredDistance.toFixed(1)} m`);
});
