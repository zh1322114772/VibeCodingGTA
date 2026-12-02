import test from 'node:test';
import assert from 'node:assert/strict';
import { getVehicleServicePrice, purchaseVehicleService } from '../src/gameplay/vehicle-service.mjs';

test('vehicle service charges by missing condition and refuses unaffordable repairs', () => {
  assert.equal(getVehicleServicePrice(100), 0);
  assert.equal(getVehicleServicePrice(75), 32);
  assert.equal(getVehicleServicePrice(0), 125);
  assert.deepEqual(purchaseVehicleService(20, 75), { ok: false, reason: 'funds', cash: 20, price: 32 });
  assert.deepEqual(purchaseVehicleService(50, 75), { ok: true, reason: null, cash: 18, price: 32 });
  assert.deepEqual(purchaseVehicleService(50, 100), { ok: false, reason: 'healthy', cash: 50, price: 0 });
});
