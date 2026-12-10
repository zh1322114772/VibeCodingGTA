import test from 'node:test';
import assert from 'node:assert/strict';
import { appendUrbanFeaturesForFace, indexUrbanFeaturesByFace } from '../src/world/urban-features-by-face.mjs';

test('indexes every face feature in stable source order and skips unqualified IDs', () => {
  const features = [
    { id: 'face-a:tree:0' },
    { id: 'not-a-face-id' },
    { id: 'face-b:bench:0' },
    { id: 'face-a:bed:0' },
  ];
  const index = indexUrbanFeaturesByFace(features);
  assert.deepEqual(index.get('face-a'), [features[0], features[3]]);
  assert.deepEqual(index.get('face-b'), [features[2]]);
  assert.equal(index.has('not-a-face-id'), false);
});

test('appends generated features to the indexed face without changing other faces', () => {
  const original = { id: 'face-a:tree:0' }, other = { id: 'face-b:bench:0' };
  const index = indexUrbanFeaturesByFace([original, other]);
  const residual = { id: 'face-a:residual-bed:0' }, groundcover = { id: 'face-a:groundcover:0' };
  const updated = appendUrbanFeaturesForFace(index, 'face-a', [residual]);
  appendUrbanFeaturesForFace(index, 'face-a', [groundcover]);
  assert.deepEqual(updated, [original, residual, groundcover]);
  assert.deepEqual(index.get('face-b'), [other]);
  assert.throws(() => indexUrbanFeaturesByFace(null), TypeError);
  assert.throws(() => appendUrbanFeaturesForFace([], 'face-a', []), TypeError);
});
