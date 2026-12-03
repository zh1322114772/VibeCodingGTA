import test from 'node:test';
import assert from 'node:assert/strict';
import { createUrbanLaneMarkings } from '../src/world/lane-markings.mjs';

const width = road => road.roadClass === 'boulevard' ? 7.8 : road.roadClass === 'collector' ? 5.5 : 3.8;

test('urban boulevards receive double center lines, lane dividers, and edge lines', () => {
  const road = { id: 'local-neon-mile-avenue', from: 'neon-mile', sidewalk: true, roadClass: 'boulevard', points: [[0, 0], [180, 0]] };
  const markings = createUrbanLaneMarkings([road], { roadHalfWidth: width });
  assert.ok(markings.length > 20);
  assert.ok(markings.some(mark => mark.kind === 'yellow'));
  assert.ok(markings.some(mark => mark.kind === 'white'));
  assert.ok(markings.every(mark => mark.roadId === road.id && mark.points.length === 4));
  assert.ok(markings.every(mark => mark.points.every(([x, z]) => Number.isFinite(x) && Number.isFinite(z))));
});

test('local streets retain a dashed center line without arterial edge lines', () => {
  const road = { id: 'local-neon-mile-cinema', from: 'neon-mile', sidewalk: true, roadClass: 'street', points: [[0, 0], [120, 0]] };
  const markings = createUrbanLaneMarkings([road], { roadHalfWidth: width });
  assert.ok(markings.length > 0);
  assert.ok(markings.every(mark => mark.kind === 'yellow'));
});

test('urban markings follow curved roads and keep junction clearances open', () => {
  const road = { id: 'local-downtown-curve', from: 'downtown', sidewalk: true, roadClass: 'collector', points: [[0, 0], [40, 0], [75, 35], [105, 35]] };
  const markings = createUrbanLaneMarkings([road], { roadHalfWidth: width, nearJunction: (_edge, x, z) => Math.hypot(x - 52, z - 12) < 12 });
  assert.ok(markings.length > 0);
  for (const marking of markings) {
    const center = marking.points.reduce((sum, p) => [sum[0] + p[0] / 4, sum[1] + p[1] / 4], [0, 0]);
    assert.ok(Math.hypot(center[0] - 52, center[1] - 12) >= 10, 'no stripe crosses the junction clearance');
  }
});

test('non-sidewalk roads, bridges, and invalid lane widths are handled explicitly', () => {
  const roads = [
    { id: 'ring-road', kind: 'regional', points: [[0, 0], [100, 0]] },
    { id: 'local-bridge', from: 'downtown', sidewalk: true, bridge: true, roadClass: 'collector', points: [[0, 30], [100, 30]] },
  ];
  assert.deepEqual(createUrbanLaneMarkings(roads, { roadHalfWidth: width }), []);
  assert.throws(() => createUrbanLaneMarkings([], { roadHalfWidth: null }), TypeError);
  assert.throws(() => createUrbanLaneMarkings([{ id: 'bad', sidewalk: true, points: [[0, 0], [100, 0]] }], { roadHalfWidth: () => 0 }), RangeError);
});
