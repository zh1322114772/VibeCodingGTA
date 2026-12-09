import test from 'node:test';
import assert from 'node:assert/strict';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { generateGroundCover } from '../src/world/ground-cover-generation.mjs';
import { createRoadCorridorIndex, isRoadCorridorClear, roadHalfWidth } from '../src/world/road-surface.mjs';

const CLEARANCE = Object.freeze({ shrub: 10, flower: 7 });
const COVER_ROADS = Object.freeze(ROAD_EDGES.map(edge => Object.freeze({
  ...edge,
  pavedWidthM: roadHalfWidth(edge) * 2 + (edge.sidewalk ? 5 : 0),
})));
const COVER_ROAD_INDEX = createRoadCorridorIndex(COVER_ROADS);

test('global ground cover preserves requested counts and clears paved roads, sidewalks, and bridge decks', () => {
  for (const [type, seed, count] of [['shrub', 0x51a7, 1200], ['flower', 0xa613, 2500]]) {
    const plants = generateGroundCover(seed, count, type, CLEARANCE[type], type === 'shrub' ? 5 : 2);
    assert.equal(plants.length, count, `${type} resampling should preserve its configured target count`);
    assert.deepEqual(generateGroundCover(seed, count, type, CLEARANCE[type], type === 'shrub' ? 5 : 2), plants,
      `${type} placements should remain deterministic`);
    for (const plant of plants) {
      const [x, z] = plant.center;
      assert.ok(isRoadCorridorClear(COVER_ROADS, x, z, CLEARANCE[type], COVER_ROAD_INDEX),
        `${plant.id} must clear the rendered paved and sidewalk corridor`);
    }
  }
});

test('corridor mask includes authored bridge pavement and sidewalk outer edges', () => {
  const sidewalkRoad = COVER_ROADS.find(edge => edge.sidewalk && !edge.bridge);
  const bridgeRoad = COVER_ROADS.find(edge => edge.bridge);
  assert.ok(sidewalkRoad, 'world roads should include a sidewalk street');
  assert.ok(bridgeRoad, 'world roads should include a bridge');
  const midpoint = edge => {
    const [a, b] = [edge.points[0], edge.points[1]];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const [sx, sz] = midpoint(sidewalkRoad);
  assert.equal(isRoadCorridorClear(COVER_ROADS, sx + roadHalfWidth(sidewalkRoad) + 2.4, sz, 0, COVER_ROAD_INDEX), false,
    'the sidewalk strip remains excluded beyond the paved carriageway');
  const [bx, bz] = midpoint(bridgeRoad);
  assert.equal(isRoadCorridorClear(COVER_ROADS, bx, bz, 0, COVER_ROAD_INDEX), false,
    'the bridge deck remains excluded');
});
