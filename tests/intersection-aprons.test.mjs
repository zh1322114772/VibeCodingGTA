import test from 'node:test';
import assert from 'node:assert/strict';
import { createIntersectionAprons } from '../src/world/intersection-aprons.mjs';
import { ROAD_EDGES, isWorldLand } from '../src/world/manifest.mjs';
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

test('angled aprons meet the true sidewalk offsets at unequal-width road edges', () => {
  const roads = [
    { id: 'wide-east-west', sidewalk: true, points: [[-40, 0], [40, 0]] },
    { id: 'narrow-diagonal', sidewalk: true, points: [[-34.641016, -20], [34.641016, 20]] },
  ];
  const halfWidths = new Map([['wide-east-west', 6], ['narrow-diagonal', 3.5]]);
  const aprons = createIntersectionAprons(roads, { roadHalfWidth: edge => halfWidths.get(edge.id) });
  assert.equal(aprons.length, 2);
  for (const apron of aprons) {
    assert.deepEqual(apron, createIntersectionAprons(roads, { roadHalfWidth: edge => halfWidths.get(edge.id) })
      .find(candidate => candidate.id === apron.id));
    for (const roadId of apron.roadIds) {
      const edge = roads.find(road => road.id === roadId);
      const [a, b] = edge.points;
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      const offsets = [halfWidths.get(roadId) + .15, halfWidths.get(roadId) + 2.15];
      for (const [x, z] of apron.corners) {
        const lateralDistance = Math.abs(dx * (z - apron.center[1]) - dz * (x - apron.center[0])) / length;
        assert.ok(offsets.some(offset => Math.abs(lateralDistance - offset) < 1e-6),
          `${apron.id} corner should sit on a sidewalk band boundary for ${roadId}`);
        assert.ok(lateralDistance >= halfWidths.get(roadId) + .15 - 1e-8,
          `${apron.id} must stay clear of the ${roadId} carriageway`);
      }
    }
  }
});

test('an apron is rejected when land sampling finds water inside its paving', () => {
  const aprons = createIntersectionAprons(crossRoads, {
    roadHalfWidth: () => 4,
    isLand: (x, z) => !(x > 5.5 && x < 6.5 && z > 5.5 && z < 6.5),
  });
  assert.ok(!aprons.some(apron => apron.corners.every(([x, z]) => x > 0 && z > 0)),
    'the northeast apron should be dropped when its interior is not land');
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
  const neonRoads = ROAD_EDGES.filter(edge => edge.from === 'neon-mile' || edge.to === 'neon-mile');
  const aprons = createIntersectionAprons(neonRoads, { roadHalfWidth, isLand: isWorldLand });
  assert.ok(aprons.length >= 40, 'Neon Mile should dress its shared street junctions');
  assert.ok(aprons.every(apron => apron.corners.every(point => isWorldLand(...point))));
  assert.ok(aprons.some(apron => Math.hypot(apron.center[0] - 2000, apron.center[1] - 2000) < 1));
});
