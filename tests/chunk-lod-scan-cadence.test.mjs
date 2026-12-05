import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldScanChunkLod } from '../src/world/chunk-lod-scan-cadence.mjs';

test('limits repeated scans to one per 100 ms', () => {
  assert.equal(shouldScanChunkLod({ now: 0 }), true);
  assert.equal(shouldScanChunkLod({ now: 99, lastScanAt: 0 }), false);
  assert.equal(shouldScanChunkLod({ now: 100, lastScanAt: 0 }), true);
});

test('scans immediately when the player changes chunks', () => {
  assert.equal(shouldScanChunkLod({ now: 10, lastScanAt: 0, chunkChanged: true }), true);
});

test('active chunk membership changes do not bypass the scan cadence', () => {
  assert.equal(shouldScanChunkLod({ now: 10, lastScanAt: 0, membershipChanged: true }), false);
  assert.equal(shouldScanChunkLod({ now: 100, lastScanAt: 0, membershipChanged: true }), true);
});

test('supports explicit immediate refreshes', () => {
  assert.equal(shouldScanChunkLod({ now: 10, lastScanAt: 0, force: true }), true);
});
