import assert from 'node:assert/strict';
import test from 'node:test';
import { probeCollision } from '../src/world/collision-probe.mjs';

const sedan = { widthScale: 1, lengthScale: 1 };

test('reports off-road land-mask rejection as a walkability blocker', () => {
  const result = probeCollision({ x: 10, z: 20, mode: 'onFoot', walkable: false });
  assert.equal(result.walkable, false);
  assert.equal(result.blocked, true);
  assert.deepEqual(result.blockers.map(({ kind, source }) => ({ kind, source })), [
    { kind: 'walkability', source: 'land-mask' },
  ]);
});

test('reports exact visible building component hit and leaves inputs unchanged', () => {
  const building = {
    id: 'house-1', kit: 'detached-house', x: 0, z: 0, width: 12, depth: 8,
    w: 12, d: 8, h: 6, y: 0, rotation: 0,
    mapFootprints: [{ x: 0, z: 0, width: 6, depth: 4, y: 0, h: 6, rotation: 0 }],
  };
  const before = structuredClone(building);
  const result = probeCollision({ x: 0, z: 0, mode: 'onFoot', walkable: true, buildings: [building] });
  assert.equal(result.blocked, true);
  assert.equal(result.blockers.length, 1);
  assert.equal(result.blockers[0].kind, 'building');
  assert.equal(result.blockers[0].id, 'house-1');
  assert.equal(result.blockers[0].source, 'detached-house');
  assert.deepEqual(result.blockers[0].matchedComponentVolumes, [{
    center: { x: 0, z: 0 }, dimensions: { width: 6, depth: 4, height: 6 }, rotation: 0,
  }]);
  assert.deepEqual(building, before);
});

test('keeps a clear frontage gap unblocked between visible components', () => {
  const building = {
    id: 'split-house', x: 0, z: 0, w: 18, d: 12, y: 0, h: 5,
    mapFootprints: [
      { x: -5, z: 0, width: 6, depth: 8, y: 0, h: 5, rotation: 0 },
      { x: 5, z: 0, width: 6, depth: 8, y: 0, h: 5, rotation: 0 },
    ],
  };
  const result = probeCollision({ x: 0, z: 0, mode: 'onFoot', walkable: true, buildings: [building] });
  assert.equal(result.blocked, false);
  assert.deepEqual(result.blockers, []);
});

test('reports a rotated vehicle hit with the matching component volume', () => {
  const building = {
    id: 'angled-store', x: 0, z: 0, width: 12, depth: 4, w: 4, d: 12,
    y: 0, h: 8, rotation: Math.PI / 2,
  };
  const result = probeCollision({
    x: 0, z: 4.7, mode: 'car', walkable: true, buildings: [building],
    vehicle: sedan, yaw: 0, carTreeHalfExtents: { x: 1.2, z: 2.6 },
  });
  assert.equal(result.blocked, true);
  const blocker = result.blockers.find(item => item.kind === 'building');
  assert.ok(blocker);
  assert.equal(blocker.matchedComponentVolumes.length, 1);
  assert.equal(blocker.matchedComponentVolumes[0].rotation, Math.PI / 2);
  assert.deepEqual(blocker.matchedComponentVolumes[0].dimensions, { width: 12, depth: 4, height: 8 });
});

test('reports rotated on-foot component hits with the same orientation as runtime collision', () => {
  const building = {
    id: 'angled-wall', x: 0, z: 0, width: 12, depth: 4, w: 4, d: 12,
    y: 0, h: 8, rotation: Math.PI / 2,
  };
  const actor = { y: 0, height: 1.8 };
  const alongLongSide = probeCollision({ x: 0, z: 5, mode: 'onFoot', walkable: true,
    buildings: [building], actor, walkingRadius: 0 });
  const acrossShortSide = probeCollision({ x: 5, z: 0, mode: 'onFoot', walkable: true,
    buildings: [building], actor, walkingRadius: 0 });

  assert.equal(alongLongSide.blocked, true);
  assert.equal(alongLongSide.blockers[0].matchedComponentVolumes.length, 1,
    'the diagnostic must report the same rotated component that caused the hit');
  assert.equal(alongLongSide.blockers[0].matchedComponentVolumes[0].rotation, Math.PI / 2);
  assert.equal(acrossShortSide.blocked, false,
    'the perpendicular side beyond the rotated short edge remains clear');
});

test('keeps empty corners of a rotated building AABB clear while blocking visible-side contact', () => {
  const building = {
    id: 'angled-storefront', x: 0, z: 0, width: 12, depth: 4,
    w: 16 / Math.sqrt(2), d: 16 / Math.sqrt(2), y: 0, h: 8,
    rotation: Math.PI / 4,
  };
  const actor = { y: 0, height: 1.8 };
  const emptyCorner = probeCollision({
    x: 5, z: -5, mode: 'onFoot', walkable: true,
    buildings: [building], actor, walkingRadius: 0.48,
  });
  const visibleSide = probeCollision({
    x: 4, z: -4, mode: 'onFoot', walkable: true,
    buildings: [building], actor, walkingRadius: 0.48,
  });

  assert.equal(emptyCorner.blocked, false,
    'a point inside the rotated AABB but outside the visible footprint stays passable');
  assert.equal(visibleSide.blocked, true,
    'contact along the rotated visible side remains blocked');
});

test('reports an on-foot tree blocker using the rounded trunk and actor-height filter', () => {
  const trees = [{ id: 'oak-7', species: 'oak', x: 3, z: 0, w: 1, d: 2, h: 8 }];
  const result = probeCollision({
    x: 4, z: 0, mode: 'onFoot', walkable: true, trees, walkingRadius: 0.6,
    actor: { y: 0, height: 1.8 },
  });
  assert.equal(result.blocked, true);
  assert.deepEqual(result.blockers[0], {
    kind: 'tree', id: 'oak-7', source: 'oak', center: { x: 3, z: 0 },
    dimensions: { width: 1, depth: 2, height: 8 }, rotation: 0, matchedComponentVolumes: [],
  });

  const clearCorner = probeCollision({
    x: 1, z: 1, mode: 'onFoot', walkable: true,
    trees: [{ id: 'oak-corner', x: 0, z: 0, w: 1, d: 1, y: 0, h: 8 }],
    walkingRadius: 0.6, actor: { y: 0, height: 1.8 },
  });
  assert.equal(clearCorner.blocked, false,
    'diagonal trunk corners outside the player radius remain passable');
});

test('reports car/tree overlap with the same rotated vehicle footprint used at runtime', () => {
  const tree = { id: 'oak-9', species: 'oak', x: 0, z: 0, w: 1, d: 1, y: 0, h: 8 };
  const clearCorner = probeCollision({
    x: 2.4, z: 2.4, mode: 'car', walkable: true, trees: [tree],
    vehicle: sedan, yaw: Math.PI / 4, actor: { y: 0, height: 2.2 },
  });
  const actualContact = probeCollision({
    x: 0, z: 2.2, mode: 'car', walkable: true, trees: [tree],
    vehicle: sedan, yaw: Math.PI / 4, actor: { y: 0, height: 2.2 },
  });

  assert.equal(clearCorner.blocked, false,
    'the rotated car bounds do not block a tree outside their actual footprint');
  assert.equal(actualContact.blocked, true,
    'the same rotated car still blocks when its body reaches the trunk');
  assert.equal(actualContact.blockers[0].id, 'oak-9');
});

test('on-foot collision probe honors an airborne actor height at an elevated obstacle', () => {
  const rail = { id: 'raised-lookout-rail', source: 'lookout-rail', x: 0, z: 0,
    w: .5, d: 12.4, y: 8, h: 1.36 };
  const below = probeCollision({ x: 0, z: 0, mode: 'onFoot', walkable: true,
    buildings: [rail], actor: { y: 3, height: 1.8 } });
  const atDeck = probeCollision({ x: 0, z: 0, mode: 'onFoot', walkable: true,
    buildings: [rail], actor: { y: 8, height: 1.8 } });

  assert.equal(below.blocked, false, 'a player below the raised rail is not blocked');
  assert.equal(atDeck.blocked, true, 'the same point blocks once the actor reaches the rail height');
  assert.equal(atDeck.blockers[0].id, 'raised-lookout-rail');
});
