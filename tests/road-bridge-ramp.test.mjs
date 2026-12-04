import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { BRIDGE_DECK_OFFSET, bridgeDeckOffsetAtPoint, bridgeDeckOffsetAtStation } from '../src/world/road-surface.mjs';

test('bridge decks rise smoothly from terrain and return to terrain at both endpoints', () => {
  const offset = station => bridgeDeckOffsetAtStation(station, 300, 4.2, 100);
  assert.equal(offset(0), 0);
  assert.equal(offset(300), 0);
  assert.ok(Math.abs(offset(50) - 2.1) < 1e-9);
  assert.equal(offset(100), 4.2);
  assert.equal(offset(150), 4.2);
  assert.equal(offset(200), 4.2);
  assert.ok(offset(25) > 0 && offset(25) < offset(50));
  assert.ok(offset(275) > 0 && offset(275) < offset(250));
});

test('bridge height lookup follows the rendered centerline and ignores nearby ground roads', () => {
  const causeway = {
    bridge: true,
    pavedWidthM: 9.6,
    points: [[0, 0], [150, 0], [300, 60]],
  };
  assert.equal(bridgeDeckOffsetAtPoint(causeway, 75, 1), bridgeDeckOffsetAtStation(75, 300));
  assert.equal(bridgeDeckOffsetAtPoint(causeway, 75, 12), null);
  assert.equal(bridgeDeckOffsetAtPoint({ ...causeway, bridge: false }, 75, 0), null);
});

test('the authored Starfish causeway reaches full deck height and transitions at each shore', () => {
  const causeway = ROAD_EDGES.find(edge => edge.bridge);
  assert.ok(causeway, 'the shared road graph needs its authored causeway');
  const [startX, startZ] = causeway.points[0];
  const [midX, midZ] = causeway.points[Math.floor(causeway.points.length / 2)];
  const [endX, endZ] = causeway.points.at(-1);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, startX, startZ), 0);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, midX, midZ), BRIDGE_DECK_OFFSET);
  assert.equal(bridgeDeckOffsetAtPoint(causeway, endX, endZ), 0);
});

test('bridge elevation helpers reject malformed deck profiles', () => {
  assert.throws(() => bridgeDeckOffsetAtStation(0, 0), RangeError);
  assert.throws(() => bridgeDeckOffsetAtStation(0, 100, -1), RangeError);
  assert.throws(() => bridgeDeckOffsetAtPoint({ bridge: true, points: [[0, 0]] }, 0, 0), RangeError);
});
