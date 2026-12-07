import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createCrosswalks, createCrosswalksForPrefixes, crosswalkStripeOffsets } from '../src/world/crosswalks.mjs';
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

test('crosswalk stripe ends meet each carriageway edge without spilling over the curb', () => {
  for (const halfWidth of [3.8, 4.2, 7.2]) {
    const offsets = crosswalkStripeOffsets(halfWidth);
    assert.equal(offsets.length % 2, 1, 'stripe positions stay symmetric about the road centerline');
    assert.ok(offsets.every((offset, index) => Math.abs(offset + offsets.at(-1 - index)) < 1e-9));
    assert.ok(offsets.slice(1).every((offset, index) => offset - offsets[index] <= .92 + 1e-9),
      'stripe spacing stays at or below the intended pitch');
    assert.ok(Math.abs(offsets.at(-1) + .27 - halfWidth) < 1e-9,
      'outer stripe paint reaches the curb edge');
    assert.ok(Math.abs(offsets[0] - .27 + halfWidth) < 1e-9);
  }
  assert.throws(() => crosswalkStripeOffsets(0), RangeError);
});

test('Neon Mile arterial/esplanade crossings follow the revised approach tangents', () => {
  const crossings = createCrosswalks(ROAD_EDGES, 'local-neon-mile-').filter(crossing =>
    Math.hypot(crossing.x - 1915, crossing.z - 1866) < 25);
  assert.equal(crossings.length, 2);
  assert.ok(crossings.every(crossing => crossing.roadId === 'local-neon-mile-arts-market-esplanade'));
  assert.ok(Math.hypot(crossings[0].dx + .336336, crossings[0].dz - .941742) < .001,
    'the northwest crossing follows the revised esplanade segment');
  assert.ok(Math.hypot(crossings[1].dx + .909474, crossings[1].dz - .415760) < .001,
    'the southeast crossing follows the revised esplanade segment');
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
