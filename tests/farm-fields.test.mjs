import assert from 'node:assert/strict';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { WORLD_MANIFEST, isWorldLand, isWorldRoad } from '../src/world/manifest.mjs';
import { buildPastureFenceSections, generateFarmFields, generateFarmOrchardTrees, groupFarmFieldsByChunk, isFencedPasturePaddock } from '../src/world/farm-fields.mjs';
import { buildFarmFieldChunkData } from '../src/world/farm-field-mesh-data.mjs';
import { TREES } from '../src/world/vegetation.mjs';

const fields = generateFarmFields(WORLD_MANIFEST.seed);
assert.ok(fields.length >= 80, 'Golden Valley should contain a connected set of designed working fields');
assert.deepEqual(generateFarmFields(WORLD_MANIFEST.seed), fields, 'field plans should be deterministic');
assert.ok(fields.some(field => field.kind === 'crop'));
assert.ok(fields.some(field => field.kind === 'pasture'));
assert.ok(fields.some(field => field.kind === 'orchard'));

const infillFields = fields.filter(field => field.id.includes('-gap-'));
const primaryFields = fields.filter(field => !field.id.includes('-gap-'));
assert.ok(infillFields.length >= 80, 'the interstitial field mosaic should fill open spaces between the larger plots');
const authoredArea = list => list.reduce((total, field) => total + field.width * field.depth, 0);
assert.ok(authoredArea(infillFields) >= authoredArea(primaryFields) * 0.07,
  'infill should add meaningful farm coverage while remaining smaller than the main plots');

const ruralPaddocks = fields.filter(field => field.id.includes('-pasture-'));
assert.ok(ruralPaddocks.length >= 500,
  'small, road-cleared paddocks should give interstitial Golden Valley land a visible rural use');
const ruralCropStrips = ruralPaddocks.filter(field => field.kind === 'crop');
assert.ok(ruralCropStrips.length >= ruralPaddocks.length * 0.5,
  'rural infill should include enough crop plots to show furrows across the pasture mosaic');
assert.ok(ruralPaddocks.every(field => field.width >= 33 && field.width <= 36
  && field.depth >= 25 && field.depth <= 28),
'paddocks should tile the rural gaps without leaving large blank green strips');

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

  const parcelClearance = Math.hypot(field.width, field.depth) * 0.55 + 10;
  for (const parcel of BUILDING_PARCELS) {
    const parcelClearanceRadius = parcelClearance + Math.hypot(parcel.width, parcel.depth) * 0.5;
    assert.ok(Math.hypot(field.center[0] - parcel.center[0], field.center[1] - parcel.center[1])
      >= parcelClearanceRadius,
    `${field.id} must stay outside the building-parcel exclusion buffer for ${parcel.id}`);
  }
}

function fieldHasGap(first, second, gap = 2.5) {
  const firstCos = Math.cos(first.rotation), firstSin = Math.sin(first.rotation);
  const secondCos = Math.cos(second.rotation), secondSin = Math.sin(second.rotation);
  const offsetX = second.center[0] - first.center[0], offsetZ = second.center[1] - first.center[1];
  const axes = [[firstCos, firstSin], [-firstSin, firstCos],
    [secondCos, secondSin], [-secondSin, secondCos]];
  return axes.some(([axisX, axisZ]) => {
    const firstRadius = Math.abs(firstCos * axisX + firstSin * axisZ) * first.width / 2
      + Math.abs(-firstSin * axisX + firstCos * axisZ) * first.depth / 2;
    const secondRadius = Math.abs(secondCos * axisX + secondSin * axisZ) * second.width / 2
      + Math.abs(-secondSin * axisX + secondCos * axisZ) * second.depth / 2;
    return Math.abs(offsetX * axisX + offsetZ * axisZ) >= firstRadius + secondRadius + gap;
  });
}
for (let first = 0; first < fields.length; first += 1) {
  for (let second = first + 1; second < fields.length; second += 1) {
    assert.ok(fieldHasGap(fields[first], fields[second]),
      `${fields[first].id} and ${fields[second].id} need separate field footprints`);
  }
}

const chunkFields = groupFarmFieldsByChunk(fields);
assert.ok(chunkFields.size > 40, 'field plots should be assigned to their streamed chunks');
let allFenceSections = [];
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
  const hasHedgeField = entries.some(field => !isFencedPasturePaddock(field));
  assert.equal(result.hedges.length > 0, hasHedgeField,
    'larger field edges keep streamed hedges while fenced paddocks use timber boundaries');
  assert.ok(yielded > 0, 'large field builds should yield to the chunk scheduler');
  const fenceIterator = buildPastureFenceSections(entries, {
    bounds: { minX, maxX: minX + WORLD_MANIFEST.chunkSize, minZ, maxZ: minZ + WORLD_MANIFEST.chunkSize },
    sectionsPerBatch: 64,
  });
  let fenceResult, fenceYields = 0;
  while (true) {
    const next = fenceIterator.next();
    if (next.done) { fenceResult = next.value; break; }
    fenceYields += 1;
  }
  assert.ok(fenceResult.every(section => section.center[0] >= minX - 1e-4
    && section.center[0] < minX + WORLD_MANIFEST.chunkSize + 1e-4
    && section.center[1] >= minZ - 1e-4
    && section.center[1] < minZ + WORLD_MANIFEST.chunkSize + 1e-4),
  `${key} pasture fence placements should stay within their streamed chunk`);
  assert.ok(fenceResult.every(section => section.length > 0.35 && section.length <= 4.2 + 1e-4
    && ruralPaddocks.some(field => field.id === section.fieldId && field.kind === 'pasture')),
  `${key} fences should be short bays on eligible pasture paddocks only`);
  if (fenceResult.length >= 64) assert.ok(fenceYields > 0,
    'large chunk fence batches should yield so installation stays cooperative');
  allFenceSections = allFenceSections.concat(fenceResult);
  for (const geometry of [result.surface, result.cropRows]) {
    for (let index = 0; index < geometry.positions.length; index += 3) {
      const x = geometry.positions[index], z = geometry.positions[index + 2];
      assert.ok(x >= minX - 1e-4 && x <= minX + WORLD_MANIFEST.chunkSize + 1e-4,
        `${key} farm geometry must not escape its streamed chunk bounds`);
      assert.ok(z >= minZ - 1e-4 && z <= minZ + WORLD_MANIFEST.chunkSize + 1e-4,
        `${key} farm geometry must not escape its streamed chunk bounds`);
    }
  }
}
assert.ok(allFenceSections.length >= 5000,
  'small pasture paddocks should have enough chunked fence bays to read as bounded fields');

const pasture = fields.find(field => field.kind === 'pasture');
const pasturePaddock = ruralPaddocks.find(field => field.kind === 'pasture');
const pastureFenceIterator = buildPastureFenceSections([pasturePaddock], {
  bounds: { minX: pasturePaddock.center[0] - 125, maxX: pasturePaddock.center[0] + 125,
    minZ: pasturePaddock.center[1] - 125, maxZ: pasturePaddock.center[1] + 125 },
});
let pastureFenceResult;
while (true) {
  const next = pastureFenceIterator.next();
  if (next.done) { pastureFenceResult = next.value; break; }
}
assert.ok(pastureFenceResult.length >= 20, 'pasture paddocks should have a visible perimeter fence');
const cropFenceIterator = buildPastureFenceSections([fields.find(field => field.kind === 'crop')], {
  bounds: { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 },
});
let cropFenceResult;
while (true) {
  const next = cropFenceIterator.next();
  if (next.done) { cropFenceResult = next.value; break; }
}
assert.deepEqual(cropFenceResult, [], 'crop fields should not receive pasture boundary fences');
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
