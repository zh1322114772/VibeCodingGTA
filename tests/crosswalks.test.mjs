import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createCrosswalks, createCrosswalksForPrefixes } from '../src/world/crosswalks.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';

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

test('batched city crosswalk planning preserves each authored crossing layout', () => {
  const expected = [
    ['local-westbrook-', 51, '659a11e1186bdf5264498ea42e08f60546ce637def8a6a80571cf16d8c169280'],
    ['local-downtown-', 171, '8527f2620de5548f7e27fa5f4b12e7d96b813952d7e9fa209adb2cb246f9d01e'],
    ['local-neon-mile-', 123, 'f9e3de169f2ea20b8621849a967141f3275d4b416a9ca697917ec1506f779aa6'],
    ['local-port-azure-', 46, 'f9862d736e58fcd3af1516c75ad127bca2f8ee80bba19d7d069b56fc895dd73d'],
  ];
  const prefixes = expected.map(([prefix]) => prefix);
  const layouts = createCrosswalksForPrefixes(ROAD_EDGES, prefixes);

  for (const [prefix, count, hash] of expected) {
    const crossings = layouts.get(prefix);
    assert.equal(crossings.length, count, `${prefix}: crossing count`);
    assert.equal(createHash('sha256').update(JSON.stringify(crossings)).digest('hex'), hash,
      `${prefix}: crossing positions, approach direction and stable ordering`);
    assert.deepEqual(crossings, createCrosswalks(ROAD_EDGES, prefix),
      `${prefix}: the single-family API shares the same layout`);
  }
});
