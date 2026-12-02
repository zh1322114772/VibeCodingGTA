import test from 'node:test';
import assert from 'node:assert/strict';
import { damagePlayerHealth, normalizePlayerHealth, playerImpactDamage, purchaseHealthKit } from '../src/gameplay/player-health.mjs';

test('player health is bounded and impact damage cannot go below zero', () => {
  assert.equal(normalizePlayerHealth(-8), 0);
  assert.equal(normalizePlayerHealth(112.4), 100);
  assert.equal(normalizePlayerHealth(NaN), 100);
  assert.equal(damagePlayerHealth(63, 18), 45);
  assert.equal(damagePlayerHealth(8, 20), 0);
  assert.equal(damagePlayerHealth(63, -5), 63);
  assert.equal(playerImpactDamage(8), 0);
  assert.equal(playerImpactDamage(12), 11);
  assert.equal(playerImpactDamage(-30), 35);
});

test('health kit costs cash, restores health and rejects full-health or unaffordable purchases', () => {
  assert.deepEqual(purchaseHealthKit(100, 72), { ok: true, reason: null, cash: 40, health: 100, price: 60 });
  assert.deepEqual(purchaseHealthKit(59, 72), { ok: false, reason: 'funds', cash: 59, health: 72, price: 60 });
  assert.deepEqual(purchaseHealthKit(100, 100), { ok: false, reason: 'healthy', cash: 100, health: 100, price: 0 });
});
