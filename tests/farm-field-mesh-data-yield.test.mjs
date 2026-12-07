import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { generateFarmFields, isFencedPasturePaddock } from '../src/world/farm-fields.mjs';
import { buildFarmFieldChunkData } from '../src/world/farm-field-mesh-data.mjs';

const fields = generateFarmFields();
const largest = kind => fields.filter(field => field.kind === kind)
  .sort((a, b) => b.width * b.depth - a.width * a.depth)[0];
const cases = [
  {
    name: 'crop',
    field: largest('crop'),
    bounds: { minX: -2997.9454895509407, maxX: -2937.9454895509407,
      minZ: 740.2034033760428, maxZ: 810.2034033760428 },
    expected: {
      counts: { surfacePositions: 1332, surfaceIndices: 444, cropPositions: 15012,
        cropIndices: 5004, hedges: 14, plants: 0, rowCount: 50, cropSegmentCount: 208 },
      hashes: {
        surfacePositions: '49bc6ee98de4e021f8961bb60f586ac7c0b02c08945733240b9b8da27ba3f3ca',
        surfaceColors: 'ff87cf55894cd61a75be24fc15e4f4c45ab61f46eb8864146b9e0d98a41ce048',
        surfaceIndices: '1a3170385cd085f07831e9d642a43f8abf4013238c141c9a4de5e0ecbcf95764',
        cropPositions: 'cbb90c6b4208ca15c05de656660ebf742b9d50e87825da410706de3fb4ae2060',
        cropColors: '6fe5dc3228d7a15f8d12965a25a69bc809714dd2ea0bbcbeed736160bb429233',
        cropIndices: 'ef4e859ba6a729f2034f4ee62c10d9dd8f7a1ded405bbbabed20906ae5951fa7',
        hedges: '4a41fbe2731ba25d7f40e258bd2881314a9a75ea2ca8e0ffb6862a9b4e4d31e8',
        plants: '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945',
      },
    },
  },
  {
    name: 'pasture',
    field: largest('pasture'),
    bounds: { minX: -2997.731679547578, maxX: -2937.731679547578,
      minZ: -1407.3157350979745, maxZ: -1337.3157350979745 },
    expected: {
      counts: { surfacePositions: 1260, surfaceIndices: 420, cropPositions: 0,
        cropIndices: 0, hedges: 13, plants: 289, rowCount: 0, cropSegmentCount: 0 },
      hashes: {
        surfacePositions: '5bcfef2a3599537cdee0e94f600a7a462be8fa0d3e8f0760820ed64adc6e5f95',
        surfaceColors: '0d19eccfa28a47efd4438bd5cba413621109ee4d1299f91ff7b4de3a93076cdb',
        surfaceIndices: '68cad299db57d3998ca93630c8ad35214e9d8aed426dd93a6aa57224ca509801',
        cropPositions: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        cropColors: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        cropIndices: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        hedges: '55403f46fe045ac08797df56acb3b97f8d90690ad4917e9eff288cc21de669da',
        plants: 'e6737fdcd38fa8b5d1b0e8c8a9429b9f659e18e21366948ad5e6761de9a0c7ff',
      },
    },
  },
];

const hashTypedArray = values => createHash('sha256')
  .update(Buffer.from(values.buffer, values.byteOffset, values.byteLength)).digest('hex');
const hashJson = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const heightAt = (x, z) => Math.sin(x * 0.001) * 0.4 + Math.cos(z * 0.001) * 0.2;

for (const { name, field, bounds, expected } of cases) {
  assert.ok(field, `seeded ${name} plan should exist`);
  const heightSamplesAtYield = [];
  let heightSamples = 0;
  const iterator = buildFarmFieldChunkData([field], {
    bounds,
    heightAt: (x, z) => { heightSamples += 1; return heightAt(x, z); },
    rowsPerBatch: 3,
  });
  const yields = [];
  let result;
  while (true) {
    const next = iterator.next();
    if (next.done) { result = next.value; break; }
    yields.push(next.value);
    heightSamplesAtYield.push(heightSamples);
  }

  const counts = {
    surfacePositions: result.surface.positions.length,
    surfaceIndices: result.surface.indices.length,
    cropPositions: result.cropRows.positions.length,
    cropIndices: result.cropRows.indices.length,
    hedges: result.hedges.length,
    plants: result.pasturePlants.length,
    rowCount: result.rowCount,
    cropSegmentCount: result.cropSegmentCount,
  };
  const hashes = {
    surfacePositions: hashTypedArray(result.surface.positions),
    surfaceColors: hashTypedArray(result.surface.colors),
    surfaceIndices: hashTypedArray(result.surface.indices),
    cropPositions: hashTypedArray(result.cropRows.positions),
    cropColors: hashTypedArray(result.cropRows.colors),
    cropIndices: hashTypedArray(result.cropRows.indices),
    hedges: hashJson(result.hedges),
    plants: hashJson(result.pasturePlants),
  };
  assert.deepEqual(counts, expected.counts, `${name} seeded output element counts must match pre-yield baseline`);
  assert.deepEqual(hashes, expected.hashes, `${name} seeded geometry/detail bytes must match pre-yield baseline`);

  for (const geometry of [result.surface, result.cropRows]) {
    for (let index = 0; index < geometry.positions.length; index += 3) {
      assert.ok(geometry.positions[index] >= bounds.minX - 1e-4 && geometry.positions[index] <= bounds.maxX + 1e-4);
      assert.ok(geometry.positions[index + 2] >= bounds.minZ - 1e-4 && geometry.positions[index + 2] <= bounds.maxZ + 1e-4);
    }
  }

  if (name === 'crop') {
    const patchYieldIndex = yields.findIndex(value => value.phase === 'surface-patches');
    assert.notEqual(patchYieldIndex, -1, 'crop patch generation should yield within a field');
    assert.ok(heightSamplesAtYield[patchYieldIndex] < heightSamples,
      'crop patch yield should occur before the complete field surface and row detail is produced');
  } else {
    const patchYieldIndex = yields.findIndex(value => value.phase === 'surface-patches');
    const plantYieldIndex = yields.findIndex(value => value.phase === 'pasture-plants');
    assert.notEqual(patchYieldIndex, -1, 'pasture surface generation should yield within a field');
    assert.notEqual(plantYieldIndex, -1, 'pasture placement should yield within a field');
    const totalPlantCandidates = Math.floor((field.width - 10) / 3.4) * Math.floor((field.depth - 10) / 3.4);
    assert.ok(yields[plantYieldIndex].completedPlants < totalPlantCandidates,
      'pasture plant yield should report incremental candidate progress');
    assert.ok(yields.some(value => value.phase === 'pasture-plants'
      && value.completedPlants >= 128 && value.completedPlants < totalPlantCandidates),
    'pasture should yield before the field detail pass is complete');
  }
}

const paddock = fields.find(isFencedPasturePaddock);
assert.ok(paddock, 'seeded small pasture paddocks should use timber fences');
const paddockBuild = buildFarmFieldChunkData([paddock], {
  bounds: { minX: paddock.center[0] - 100, maxX: paddock.center[0] + 100,
    minZ: paddock.center[1] - 100, maxZ: paddock.center[1] + 100 },
  heightAt,
});
let paddockData;
while (true) {
  const next = paddockBuild.next();
  if (next.done) { paddockData = next.value; break; }
}
assert.deepEqual(paddockData.hedges, [], 'a fenced pasture should not put a hedge over its timber boundary');
assert.ok(paddockData.pasturePlants.length > 0, 'fence visibility keeps its planted pasture interior');

console.log('farm field mesh data yield/parity tests passed');
