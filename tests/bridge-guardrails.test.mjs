import assert from 'node:assert/strict';
import test from 'node:test';
import { blocksVehicle } from '../src/world/building-collision.mjs';
import { bridgeGuardrailCollisionBound, layoutBridgeGuardrails } from '../src/world/bridge-guardrails.mjs';

test('bridge guardrails follow each visible deck edge with continuous, seeded geometry', () => {
  const bridge = {
    id: 'test-overpass',
    bridge: true,
    roadClass: 'highway',
    pavedWidthM: 15.2,
    deckOffsetM: 4.2,
    rampLengthM: 12,
    points: [[0, 0], [0, 26], [12, 38]],
  };
  const first = layoutBridgeGuardrails([bridge], () => 0, { spacing: 4 });
  const second = layoutBridgeGuardrails([bridge], () => 0, { spacing: 4 });

  assert.deepEqual(first, second, 'guardrail placements should be deterministic');
  assert.ok(first.length > 20, 'both sides should be protected along the full bridge');
  assert.deepEqual(new Set(first.map(rail => rail.side)), new Set([-1, 1]));
  for (const rail of first) {
    assert.equal(rail.edgeId, bridge.id);
    assert.ok(Math.abs(rail.sideOffset - 7.98) < 1e-9,
      'barriers should sit just beyond the 7.6 m highway half-width');
    assert.ok(rail.sideOffset - rail.width / 2 > rail.roadHalfWidth,
      'visible rail geometry must not encroach on the paved carriageway');
    assert.ok(rail.depth <= 4.19, 'overlapping segments should leave no opening for a car to pass through');
    assert.ok(Number.isFinite(rail.deckHeight));
    assert.ok(Number.isFinite(rail.start.x) && Number.isFinite(rail.end.z));
  }
});

test('causeway guardrails use the narrow causeway deck width and remain outside the road surface', () => {
  const causeway = {
    id: 'test-causeway', bridge: true, roadClass: 'causeway',
    points: [[100, 100], [130, 100]],
  };
  const rails = layoutBridgeGuardrails([causeway], () => 2, { spacing: 5 });
  assert.equal(rails.length, 12);
  for (const rail of rails) {
    assert.ok(Math.abs(rail.roadHalfWidth - 4.8) < 1e-9);
    assert.ok(rail.sideOffset - rail.width / 2 > 4.8);
    assert.equal(rail.deckHeight, 2, 'zero-rise causeways should follow the endpoint deck elevation');
  }
});

test('guardrail collision bounds preserve visible dimensions and local orientation', () => {
  const bridge = {
    id: 'test-local-frame', bridge: true, roadClass: 'highway', pavedWidthM: 15.2,
    points: [[0, 0], [30, 0]],
  };
  const rail = layoutBridgeGuardrails([bridge], () => 0, { spacing: 5 })[0];
  const bound = bridgeGuardrailCollisionBound(rail, (x, z) => ({ x, z: -z }));
  assert.equal(bound.id, rail.id);
  assert.ok(Math.abs(bound.width - rail.width) < 1e-9);
  assert.ok(Math.abs(bound.depth - rail.depth) < 1e-9);
  assert.ok(Math.abs(Math.abs(bound.rotation) - Math.PI / 2) < 1e-9,
    'east-west bridge rails should render and collide along the local Z axis');
  assert.ok(Math.abs(bound.w - bound.depth) < 1e-9);
  assert.ok(Math.abs(bound.d - bound.width) < 1e-9);
  assert.equal(bound.y, rail.deckHeight - 0.04);
  const vehicle = { widthScale: 1, lengthScale: 1 };
  const actor = { y: bound.y, height: 1.5 };
  assert.equal(blocksVehicle(bound, bound.x, bound.z, vehicle, 0, 0.2, actor), true,
    'a vehicle overlapping the visible rail should hit its matching collision box');
  assert.equal(blocksVehicle(bound, 15, 0, vehicle, 0, 0.2, actor), false,
    'the same rail must leave the paved bridge centerline open');
});
