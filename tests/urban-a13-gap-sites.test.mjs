import test from 'node:test';
import assert from 'node:assert/strict';
import { prioritizeA13LandscapeSites } from '../src/world/urban-a13-gap-sites.mjs';

const rectangularFace = (minX, maxX, minZ, maxZ, id = 'a13-test') => ({
  id,
  regionId: 'downtown',
  polygon: [[minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ]],
  boundarySegments: [],
});

test('gap sites prioritize a larger residual pocket deterministically without entering path quads', () => {
  const face = rectangularFace(0, 140, 0, 70);
  const divider = [[[50, 0], [85, 0], [85, 70], [50, 70]]];
  const first = prioritizeA13LandscapeSites(face, divider, [], {
    maxSites: 24, sampleSpacing: 5, minSiteSpacing: 8,
  });
  const second = prioritizeA13LandscapeSites(face, divider, [], {
    maxSites: 24, sampleSpacing: 5, minSiteSpacing: 8,
  });

  assert.deepEqual(first, second);
  assert.equal(first.length, 24);
  assert.ok(first[0][0] > 85, 'the larger right side should be selected first');
  assert.ok(first.every(([x, z]) => x >= 0 && x <= 140 && z >= 0 && z <= 70));
  assert.ok(first.every(([x]) => x < 50 || x > 85), 'sites must avoid the path polygon');
});

test('existing candidates are retained only when clear of parcels, roads and paths', () => {
  const face = rectangularFace(0, 80, 0, 60);
  face.boundarySegments = [{
    a: [0, 0], b: [80, 0], roads: [{ pavedWidthM: 8, sidewalk: true }],
  }];
  const parcels = [{ hub: 'downtown', center: [30, 30], width: 14, depth: 14, rotation: 0 }];
  const pathQuads = [[[50, 15], [55, 15], [55, 45], [50, 45]]];
  const candidates = [[10, 20], [30, 30], [52, 30], [70, 20], [40, 2]];
  const sites = prioritizeA13LandscapeSites(face, pathQuads, candidates, {
    parcels, maxSites: 10, sampleSpacing: 4, minSiteSpacing: 10,
  });

  assert.ok(sites.some(point => point[0] === 10 && point[1] === 20));
  assert.ok(sites.some(point => point[0] === 70 && point[1] === 20));
  assert.ok(!sites.some(point => point[0] === 30 && point[1] === 30));
  assert.ok(!sites.some(point => point[0] === 52 && point[1] === 30));
  assert.ok(!sites.some(point => point[0] === 40 && point[1] === 2));
  assert.ok(Object.isFrozen(sites) && sites.every(Object.isFrozen));
  for (let index = 0; index < sites.length; index += 1) {
    const [x, z] = sites[index];
    assert.ok(x >= 0 && x <= 80 && z >= 0 && z <= 60, 'generated sites must stay inside the face');
    assert.ok(x <= 23 || x >= 37 || z <= 23 || z >= 37, 'generated sites must avoid building footprints');
    assert.ok(x <= 50 || x >= 55 || z <= 15 || z >= 45, 'generated sites must avoid path surfaces');
    assert.ok(z >= 7.1, 'generated sites must clear the road and sidewalk corridor');
    for (let other = 0; other < index; other += 1) {
      assert.ok(Math.hypot(x - sites[other][0], z - sites[other][1]) >= 10 - 1e-9,
        'generated sites must preserve minimum spacing');
    }
  }
});
