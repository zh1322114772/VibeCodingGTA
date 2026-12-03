import test from 'node:test';
import assert from 'node:assert/strict';
import { createIntersectionAprons } from '../src/world/intersection-aprons.mjs';
import { DISTRICT_ROADS } from '../src/world/district-roads.mjs';
import { isWorldLand } from '../src/world/manifest.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';

const crossRoads = [
  { id: 'east', sidewalk: true, points: [[-40, 0], [40, 0]] },
  { id: 'north', sidewalk: true, points: [[0, -40], [0, 40]] },
];

test('four way junction aprons connect the sidewalk bands outside both road corridors', () => {
  const aprons = createIntersectionAprons(crossRoads, { roadHalfWidth: edge => edge.id === 'east' ? 4 : 5 });
  assert.equal(aprons.length, 4);
  assert.deepEqual(aprons, createIntersectionAprons(crossRoads, { roadHalfWidth: edge => edge.id === 'east' ? 4 : 5 }));
  for (const apron of aprons) {
    assert.deepEqual(apron.center, [0, 0]);
    assert.equal(apron.corners.length, 4);
    assert.ok(apron.corners.every(([x, z]) => Math.abs(x) >= 5.15 - 1e-8 && Math.abs(z) >= 4.15 - 1e-8));
  }
});

test('crossings, bridges, and excluded roads do not create pedestrian aprons', () => {
  const roads = [
    ...crossRoads,
    { id: 'bridge', sidewalk: true, bridge: true, points: [[0, -40], [0, 40]] },
  ];
  assert.equal(createIntersectionAprons(roads, { roadHalfWidth: () => 4, includeRoad: edge => edge.id === 'bridge' }).length, 0);
  assert.equal(createIntersectionAprons(roads, { roadHalfWidth: () => 4, includeRoad: () => false }).length, 0);
  assert.equal(createIntersectionAprons([
    { id: 'one', sidewalk: true, points: [[-40, 0], [40, 0]] },
  ], { roadHalfWidth: () => 4 }).length, 0);
});

test('urban district junctions receive deterministic corner paving on land', () => {
  const neonRoads = DISTRICT_ROADS.filter(edge => edge.from === 'neon-mile');
  const aprons = createIntersectionAprons(neonRoads, { roadHalfWidth, isLand: isWorldLand });
  assert.ok(aprons.length >= 40, 'Neon Mile should dress its shared street junctions');
  assert.ok(aprons.every(apron => apron.corners.every(point => isWorldLand(...point))));
  assert.ok(aprons.some(apron => Math.hypot(apron.center[0] - 2000, apron.center[1] - 2000) < 1));
});
