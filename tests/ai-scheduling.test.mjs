import assert from 'node:assert/strict';
import { pedestrianObstacleRefreshSeconds } from '../src/world/ai-scheduling.mjs';

assert.equal(pedestrianObstacleRefreshSeconds(0), 0.05);
assert.equal(pedestrianObstacleRefreshSeconds(120), 0.05);
assert.equal(pedestrianObstacleRefreshSeconds(120.01), 0.1);
assert.equal(pedestrianObstacleRefreshSeconds(500), 0.1);
assert.equal(pedestrianObstacleRefreshSeconds(500.01), 0.2);
assert.equal(pedestrianObstacleRefreshSeconds(Number.POSITIVE_INFINITY), 0.2);
assert.equal(pedestrianObstacleRefreshSeconds(-1), 0.2);

console.log('Pedestrian obstacle scheduling tests passed (7 assertions).');
