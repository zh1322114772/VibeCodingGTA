import assert from 'node:assert/strict';
import { WORLD_MANIFEST, isWorldLand, isWorldRoad } from '../src/world/manifest.mjs';
import { generateFarmFields, generateFarmOrchardTrees, groupFarmFieldsByChunk } from '../src/world/farm-fields.mjs';
import { buildFarmFieldChunkData } from '../src/world/farm-field-mesh-data.mjs';
import { TREES } from '../src/world/vegetation.mjs';

const fields = generateFarmFields(WORLD_MANIFEST.seed);
assert.ok(fields.length >= 80, 'Golden Valley should contain a connected set of designed working fields');
assert.deepEqual(generateFarmFields(WORLD_MANIFEST.seed), fields, 'field plans should be deterministic');
assert.ok(fields.some(field => field.kind === 'crop'));
assert.ok(fields.some(field => field.kind === 'pasture'));
assert.ok(fields.some(field => field.kind === 'orchard'));

for (const field of fields) {
  assert.ok(field.id.startsWith('golden-field-v1-'));
  const cosine = Math.cos(field.rotation), sine = Math.sin(field.rotation);
  for (let v = -0.5; v <= 0.5; v += 0.08) {
    for (let u = -0.5; u <= 0.5; u += 0.08) {
      const x = field.center[0] + cosine * u * field.width - sine * v * field.depth;
      const z = field.center[1] + sine * u * field.width + cosine * v * field.depth;
      assert.equal(isWorldLand(x, z), true, `${field.id} must remain on land`);
      assert.equal(isWorldRoad(x, z, 6.5), false, `${field.id} must leave a safe buffer around drivable roads`);
    }
  }
}

const chunkFields = groupFarmFieldsByChunk(fields);
assert.ok(chunkFields.size > 40, 'field plots should be assigned to their streamed chunks');
for (const [key, entries] of chunkFields) {
  const [column, row] = key.split(':').map(Number);
  const minX = WORLD_MANIFEST.envelope.minX + column * WORLD_MANIFEST.chunkSize;
  const minZ = WORLD_MANIFEST.envelope.minZ + row * WORLD_MANIFEST.chunkSize;
  const iterator = buildFarmFieldChunkData(entries, {
    bounds: { minX, maxX: minX + WORLD_MANIFEST.chunkSize, minZ, maxZ: minZ + WORLD_MANIFEST.chunkSize },
    heightAt: (x, z) => Math.sin(x * 0.001) * 0.4 + Math.cos(z * 0.001) * 0.2,
    rowsPerBatch: 3,
  });
  let result, yielded = 0;
  while (true) {
    const next = iterator.next();
    if (next.done) { result = next.value; break; }
    yielded += 1;
  }
  assert.ok(result.surface.indices.length > 0, 'every farm chunk should carry visible field land-use patches');
  assert.ok(result.cropRows.indices.length >= 0 && result.cropRows.positions.length === result.cropRows.colors.length);
  assert.ok(result.hedges.length > 0, 'field edges should carry streamed hedgerow placements');
  assert.ok(yielded > 0, 'large field builds should yield to the chunk scheduler');
  for (let index = 0; index < result.surface.positions.length; index += 3) {
    const x = result.surface.positions[index], z = result.surface.positions[index + 2];
    assert.ok(x >= minX - 1e-4 && x <= minX + WORLD_MANIFEST.chunkSize + 1e-4);
    assert.ok(z >= minZ - 1e-4 && z <= minZ + WORLD_MANIFEST.chunkSize + 1e-4);
  }
  break;
}

const pasture = fields.find(field => field.kind === 'pasture');
const pastureIterator = buildFarmFieldChunkData([pasture], {
  bounds: { minX: pasture.center[0] - 125, maxX: pasture.center[0] + 125,
    minZ: pasture.center[1] - 125, maxZ: pasture.center[1] + 125 },
  heightAt: () => 0,
});
let pastureResult;
while (true) {
  const next = pastureIterator.next();
  if (next.done) { pastureResult = next.value; break; }
}
assert.ok(pastureResult.pasturePlants.length >= 400,
  'pasture plots should carry enough instanced grass to read as working grassland');
assert.ok(pastureResult.pasturePlants.every(plant => plant.center[0] >= pasture.center[0] - 125
  && plant.center[0] <= pasture.center[0] + 125 && plant.center[1] >= pasture.center[1] - 125
  && plant.center[1] <= pasture.center[1] + 125));

const orchardTrees = generateFarmOrchardTrees(WORLD_MANIFEST.seed, fields, TREES);
assert.ok(orchardTrees.length >= 500, 'orchard plots should contain real trees, not empty colored patches');
assert.deepEqual(generateFarmOrchardTrees(WORLD_MANIFEST.seed, fields, TREES), orchardTrees,
  'orchard rows should be deterministic');
assert.ok(orchardTrees.every(tree => tree.species === 'orchard' && isWorldLand(...tree.center)
  && !isWorldRoad(...tree.center, 6.5)));

console.log(`farm field tests passed (${fields.length} fields, ${orchardTrees.length} orchard trees, ${chunkFields.size} chunks)`);
