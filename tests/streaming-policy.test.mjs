import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseStreamingRadii } from '../src/world/streaming-policy.mjs';

test('ground startup uses a materially smaller footprint than fast or high travel', () => {
  const ground = chooseStreamingRadii({ mode: 'ground', speed: 0, altitude: 0 });
  const fast = chooseStreamingRadii({ mode: 'ground', speed: 80, altitude: 0 });
  const high = chooseStreamingRadii({ mode: 'air', speed: 0, altitude: 1800 });

  assert.deepEqual(ground, { activeRadius: 2000, retentionRadius: 2250 });
  assert.ok(fast.activeRadius > ground.activeRadius);
  assert.ok(fast.retentionRadius > ground.retentionRadius);
  assert.ok(high.activeRadius > ground.activeRadius);
  assert.ok(high.retentionRadius > ground.retentionRadius);
});

test('radii align to the 250 m chunk grid and retention encloses active chunks', () => {
  for (const options of [
    {},
    { mode: 'vehicle', speed: 38, quality: 'medium' },
    { mode: 'air', altitude: 3200, quality: 'low' },
  ]) {
    const result = chooseStreamingRadii(options);
    assert.equal(result.activeRadius % 250, 0);
    assert.equal(result.retentionRadius % 250, 0);
    assert.ok(result.retentionRadius >= result.activeRadius);
  }
});

test('prior high tier is retained across a small downward threshold crossing', () => {
  const previous = chooseStreamingRadii({ speed: 42 });
  const held = chooseStreamingRadii({ speed: 39, previous });
  const dropped = chooseStreamingRadii({ speed: 30, previous });

  assert.equal(held.activeRadius, previous.activeRadius);
  assert.ok(dropped.activeRadius < previous.activeRadius);
});

test('low quality and invalid inputs remain bounded and deterministic', () => {
  const low = chooseStreamingRadii({ quality: 'low' });
  assert.deepEqual(low, { activeRadius: 1500, retentionRadius: 1750 });
  assert.deepEqual(chooseStreamingRadii({ quality: 'low', speed: Infinity, altitude: NaN }), low);
});
