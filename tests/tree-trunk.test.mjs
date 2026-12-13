import assert from 'node:assert/strict';
import test from 'node:test';
import { treeTrunkBound } from '../src/world/tree-trunk.mjs';
import { blocksWalking, blocksVehicle } from '../src/world/building-collision.mjs';
import { probeCollision } from '../src/world/collision-probe.mjs';

const tree = treeTrunkBound({ id: 'oak', radius: 2, height: 10 }, { x: 4, z: -6 }, 3);
const actor = { y: 3, height: 1.8 };

test('ground actors clear the square corners and the old minimum trunk width', () => {
  assert.equal(tree.radius, .24);
  assert.equal(blocksWalking(tree, 4.73, -6, .48, actor), false);
  assert.equal(blocksWalking(tree, 4.71, -6, .48, actor), true);
  for (const radius of [2, 4]) {
    const bound = treeTrunkBound({ radius, height: 10 }, { x: 0, z: 0 }, 3);
    const x = (bound.radius + .49) / Math.SQRT2;
    assert.equal(probeCollision({ x, z: x, mode: 'onFoot', actor, trees: [bound], walkable: true }).blocked, false);
  }
  assert.equal(blocksWalking(tree, 4, -6, .48, { ...actor, y: 11 }), false);
  assert.equal(tree.crownHeight, 10);
});

test('rotated vehicle corners and diagnostic queries agree on trunk contact', () => {
  for (const yaw of [0, Math.PI / 3, -Math.PI / 2]) {
    for (const [offset, hit] of [[.16, true], [.18, false]]) {
      const dx = 1.225 + offset, dz = 2.25 + offset;
      const x = tree.x + Math.cos(yaw) * dx + Math.sin(yaw) * dz;
      const z = tree.z - Math.sin(yaw) * dx + Math.cos(yaw) * dz;
      assert.equal(blocksVehicle(tree, x, z, {}, yaw, .2, actor), hit);
      assert.equal(probeCollision({ x, z, yaw, mode: 'car', actor, vehicle: {}, trees: [tree], walkable: true }).blocked, hit);
    }
  }
});
