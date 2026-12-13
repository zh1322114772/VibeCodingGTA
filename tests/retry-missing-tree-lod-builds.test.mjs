import assert from 'node:assert/strict';
import test from 'node:test';
import { retryMissingTreeLodBuilds } from '../src/world/retry-missing-tree-lod-builds.mjs';

function chunk(userData) {
  return { userData: { setTreeLod() {}, ...userData } };
}

test('active chunks retry a tree LOD build dropped during chunk activation', () => {
  const missing = chunk({ treeCount: 18, visibilityLodLevel: 'full', treeBuiltLod: null, treeBuildTargetLod: null });
  const noTrees = chunk({ treeCount: 0, visibilityLodLevel: 'full' });
  const skyline = chunk({ treeCount: 6, visibilityLodLevel: 'skyline' });
  const built = chunk({ treeCount: 9, visibilityLodLevel: 'full', treeBuiltLod: 'full' });
  const pending = chunk({ treeCount: 12, visibilityLodLevel: 'full', treeBuildTargetLod: 'full' });
  const previousLod = chunk({ treeCount: 8, visibilityLodLevel: 'full', treeBuiltLod: 'simplified' });
  const requests = [];

  assert.equal(retryMissingTreeLodBuilds([missing, noTrees, skyline, built, pending, previousLod], (item, lod) => requests.push([item, lod])), 2);
  assert.deepEqual(requests, [[missing, 'full'], [previousLod, 'full']]);
});

test('a dropped build is requested again after its target is cleared', () => {
  const item = chunk({ treeCount: 3, visibilityLodLevel: 'simplified', treeBuiltLod: null, treeBuildTargetLod: null });
  let requests = 0;

  assert.equal(retryMissingTreeLodBuilds([item], (group, lod) => {
    assert.equal(group, item);
    assert.equal(lod, 'simplified');
    requests += 1;
    item.userData.treeBuildTargetLod = lod;
  }), 1);
  assert.equal(retryMissingTreeLodBuilds([item], () => requests += 1), 0, 'a queued replacement is not duplicated');
  item.userData.treeBuildTargetLod = null;
  item.userData.treeBuiltLod = 'simplified';
  assert.equal(retryMissingTreeLodBuilds([item], () => requests += 1), 0, 'a completed LOD needs no retry');
  assert.equal(requests, 1);
});

test('tree LOD retries validate inputs', () => {
  assert.throws(() => retryMissingTreeLodBuilds(null, () => {}), /iterable/);
  assert.throws(() => retryMissingTreeLodBuilds([], null), /callback/);
});
