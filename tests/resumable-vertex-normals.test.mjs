import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { generateVertexNormals } from '../src/world/resumableVertexNormals.mjs';

function referenceNormals(positions, index) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  if (index !== null) geometry.setIndex(Array.from(index));
  geometry.computeVertexNormals();
  return geometry.getAttribute('normal').array;
}

function finish(generator) {
  const yields = [];
  for (;;) {
    const result = generator.next();
    if (result.done) return { normals: result.value, yields };
    yields.push(result.value);
  }
}

const fixtures = [
  {
    name: 'indexed shared vertices with distinct face directions',
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 0]),
    index: new Uint16Array([0, 1, 2, 1, 3, 2, 1, 4, 3, 2, 3, 4]),
  },
  {
    name: 'non-indexed triangles and degenerate face',
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]),
    index: null,
  },
  {
    name: 'indexed repeated and degenerate triangles',
    positions: new Float32Array([0, 0, 0, 1, 2, 3, -2, 1, 4, 3, -1, 2]),
    index: new Uint32Array([0, 1, 2, 0, 1, 3, 0, 1, 2, 2, 2, 3]),
  },
];

for (const fixture of fixtures) {
  const { normals, yields } = finish(generateVertexNormals(fixture.positions, fixture.index, {
    triangleBudget: 2,
    vertexBudget: 2,
  }));
  assert.deepEqual(normals, referenceNormals(fixture.positions, fixture.index), fixture.name);
  assert.deepEqual(finish(generateVertexNormals(fixture.positions, fixture.index, {
    triangleBudget: 2,
    vertexBudget: 2,
  })).normals, normals, 'repeated runs are deterministic');

  for (const [phase, budget] of [['accumulate', 2], ['normalize', 2]]) {
    const updates = yields.filter((item) => item.phase === phase);
    assert.ok(updates.length > 0, `${phase} phase is reported`);
    for (let i = 1; i < updates.length; i++) {
      assert.ok(updates[i].completed - updates[i - 1].completed <= budget);
    }
  }
}

let randomState = 0x13a5c7;
const seededRandom = () => {
  randomState = (Math.imul(randomState, 1_664_525) + 1_013_904_223) >>> 0;
  return randomState / 0x1_0000_0000;
};
for (let sample = 0; sample < 20; sample += 1) {
  const vertexCount = 6 + sample;
  const positions = Float32Array.from({ length: vertexCount * 3 }, () => (seededRandom() - .5) * 80);
  const indices = Uint16Array.from({ length: 6 * 9 }, () => Math.floor(seededRandom() * vertexCount));
  const { normals } = finish(generateVertexNormals(positions, indices, { triangleBudget: 7, vertexBudget: 5 }));
  assert.deepEqual(normals, referenceNormals(positions, indices), `seeded shared-vertex sample ${sample}`);
}

const progressFixture = new Float32Array(9 * 5);
for (let i = 0; i < progressFixture.length; i++) progressFixture[i] = i % 5;
const progressYields = finish(generateVertexNormals(progressFixture, null, {
  triangleBudget: 2,
  vertexBudget: 4,
})).yields;
assert.deepEqual([...new Set(progressYields.map((item) => item.phase))], ['accumulate', 'normalize']);
assert.ok(progressYields.every(({ completed, total, progress }) =>
  completed >= 0 && completed <= total && progress >= 0 && progress <= 1));
for (const [phase, budget] of [['accumulate', 2], ['normalize', 4]]) {
  const updates = progressYields.filter((item) => item.phase === phase);
  assert.ok(updates.every((item, i) => i === 0 || item.completed - updates[i - 1].completed <= budget));
}

assert.throws(() => generateVertexNormals([0, 1]).next(), /xyz component/);
assert.throws(() => generateVertexNormals([0, 0, 0], [0, 1]).next(), /triangle index/);
assert.throws(() => {
  const generator = generateVertexNormals([0, 0, 0], [0, 0, 1]);
  generator.next();
  generator.next();
}, /existing vertex/);
assert.throws(() => generateVertexNormals([0, 0, 0], null, { triangleBudget: 0 }).next(), /triangleBudget/);
assert.throws(() => generateVertexNormals([0, 0, 0], null, { vertexBudget: 0 }).next(), /vertexBudget/);
assert.throws(() => generateVertexNormals([0, 0, 0], null, { triangleBudget: 8_193 }).next(), /triangleBudget/);
assert.throws(() => generateVertexNormals([0, 0, 0], null, { vertexBudget: 16_385 }).next(), /vertexBudget/);

console.log('resumable vertex normals tests passed');
