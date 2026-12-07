import test from 'node:test';
import assert from 'node:assert/strict';
import { generateUrbanStreetFurniture } from '../src/world/urban-street-furniture.mjs';

const roadHalfWidth = road => road.roadClass === 'boulevard' ? 7.8 : 5.5;

test('metro sidewalks receive deterministic bins, hydrants, and benches away from crossings', () => {
  const road = { id: 'local-neon-mile-night-market', from: 'neon-mile', sidewalk: true, roadClass: 'collector', points: [[0, 0], [180, 0], [320, 35]] };
  const options = { roadHalfWidth, nearJunction: (_road, x) => x > 135 && x < 155 };
  const items = generateUrbanStreetFurniture([road], options);
  assert.deepEqual(items, generateUrbanStreetFurniture([road], options));
  assert.ok(items.some(item => item.type === 'bench'));
  assert.ok(items.some(item => item.type === 'trash-bin'));
  assert.ok(items.some(item => item.type === 'hydrant'));
  assert.ok(items.every(item => item.edgeId === road.id && Number.isFinite(item.yaw)));
  assert.deepEqual(new Set(items.filter(item => item.type === 'trash-bin').map(item => item.side)), new Set([-1, 1]));
  assert.ok(items.some(item => item.station < 180 && Math.abs(item.yaw) < 1e-9));
  assert.ok(items.every(item => Math.hypot(item.x - 145, item.z) >= 10));
});

test('hydrants stay outside the sidewalk clearway', () => {
  const road = { id: 'local-downtown-hydrant-clearway', from: 'downtown', sidewalk: true, roadClass: 'collector', points: [[0, 0], [320, 0]] };
  const hydrants = generateUrbanStreetFurniture([road], { roadHalfWidth }).filter(item => item.type === 'hydrant');

  assert.ok(hydrants.length > 0);
  // The rendered sidewalk ends at roadHalfWidth + 2.15 m. Hydrant bodies
  // have a 0.22 m radius, leaving at least a small gap from that paving.
  assert.ok(hydrants.every(item => Math.abs(item.z) - 0.22 >= roadHalfWidth(road) + 2.15));
});

test('props use their sidewalk bands and reject blocked or off-land sites', () => {
  const road = { id: 'local-downtown-main', from: 'downtown', sidewalk: true, roadClass: 'boulevard', points: [[0, 0], [320, 0]] };
  const items = generateUrbanStreetFurniture([road], {
    roadHalfWidth,
    isLand: (_x, z) => z > 0,
    isClear: (_x, z, type) => !(type === 'bench' && z > 10),
  });
  assert.ok(items.length > 0);
  assert.ok(items.every(item => item.z > 0));
  assert.ok(items.filter(item => item.type === 'trash-bin').length >= 4);
  assert.ok(items.filter(item => item.type === 'hydrant').length >= 2);
  assert.ok(items.every(item => item.type !== 'bench'));
  assert.ok(items.filter(item => item.type === 'trash-bin').every(item => Math.abs(item.z) > 8));
  assert.ok(items.filter(item => item.type === 'hydrant').every(item => Math.abs(item.z) > 8));
});

test('bridges, rural roads, and short streets stay clear of urban furniture', () => {
  const roads = [
    { id: 'local-neon-bridge', from: 'neon-mile', sidewalk: true, bridge: true, roadClass: 'boulevard', points: [[0, 0], [320, 0]] },
    { id: 'local-palm-contour', from: 'palm-heights', sidewalk: true, roadClass: 'street', points: [[0, 40], [320, 40]] },
    { id: 'local-port-short', from: 'port-azure', sidewalk: true, roadClass: 'street', points: [[0, 80], [60, 80]] },
  ];
  assert.deepEqual(generateUrbanStreetFurniture(roads, { roadHalfWidth }), []);
  assert.throws(() => generateUrbanStreetFurniture([], { roadHalfWidth: null }), TypeError);
});
