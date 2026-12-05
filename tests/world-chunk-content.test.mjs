import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldRetainWorldChunk, worldChunkRetainedContentCount } from '../src/world/world-chunk-content.mjs';

test('empty terrain chunks remain when they own streamed city content', () => {
  assert.equal(shouldRetainWorldChunk(0, 1), true);
  assert.equal(shouldRetainWorldChunk(0, 0), false);
  assert.equal(shouldRetainWorldChunk(6, 0), true);
  assert.equal(shouldRetainWorldChunk(Number.NaN, -1), false);
});

test('unbuilt buildings and road-only batches count as retained chunk content', () => {
  const buildingOnly = worldChunkRetainedContentCount({ regionalParcelCount: 4 });
  const roadOnly = worldChunkRetainedContentCount({ hasRoadData: true });
  assert.equal(shouldRetainWorldChunk(0, buildingOnly), true);
  assert.equal(shouldRetainWorldChunk(0, roadOnly), true);
  assert.equal(worldChunkRetainedContentCount({ regionalParcelCount: 0, hasRoadData: false }), 0);
});
