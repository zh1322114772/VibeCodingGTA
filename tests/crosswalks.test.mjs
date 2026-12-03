import test from 'node:test';
import assert from 'node:assert/strict';
import { createCrosswalks } from '../src/world/crosswalks.mjs';

test('crosswalks occupy both approaches without crossing the junction', () => {
  const roads = [
    { id: 'local-westbrook-a', points: [[-50, 0], [0, 0], [50, 0]] },
    { id: 'other', points: [[0, -50], [0, 50]] },
  ];
  const crossings = createCrosswalks(roads);
  assert.equal(crossings.length, 2);
  assert.deepEqual(crossings.map(c => Math.round(c.x)).sort((a, b) => a - b), [-14, 14]);
  assert.ok(crossings.every(c => Math.abs(c.z) < 1e-8 && Math.abs(c.dx) === 1));
});

test('bridges and shallow parallel roads do not produce crosswalks', () => {
  const road = { id: 'local-westbrook-a', points: [[-50, 0], [50, 0]] };
  assert.equal(createCrosswalks([road, { id: 'bridge', bridge: true, points: [[0, -50], [0, 50]] }]).length, 0);
  assert.equal(createCrosswalks([road, { id: 'shallow', points: [[-50, -2], [50, 2]] }]).length, 0);
});
