import test from 'node:test';
import assert from 'node:assert/strict';
import { planUrbanA13GapAmenities } from '../src/world/urban-a13-gap-amenities.mjs';

function raster(columns = 40, rows = 40, open = new Uint8Array(columns * rows).fill(1)) {
  return { open, columns, rows, bounds: { minX: 0, minZ: 0, maxX: columns, maxZ: rows }, cellSizeM: 1 };
}

function overlap(a, b) {
  const axes = polygon => polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return [-(next[1] - point[1]), next[0] - point[0]];
  });
  for (const axis of [...axes(a), ...axes(b)]) {
    const first = a.map(([x, z]) => x * axis[0] + z * axis[1]);
    const second = b.map(([x, z]) => x * axis[0] + z * axis[1]);
    if (Math.max(...first) <= Math.min(...second) || Math.max(...second) <= Math.min(...first)) return false;
  }
  return true;
}

test('large accessible open component without an amenity receives one deterministic bench', () => {
  const input = raster();
  const options = {
    pathSegments: [{ a: [0, 20], b: [40, 20], width: 2 }],
    groundHeightAt: (x, z) => x / 10 + z / 100,
  };
  const first = planUrbanA13GapAmenities('face-a', input, options);
  const second = planUrbanA13GapAmenities('face-a', input, options);
  assert.deepEqual(first, second);
  assert.equal(first.length, 1);
  assert.equal(first[0].kind, 'bench');
  assert.equal(first[0].blocksMovement, true);
  assert.equal(first[0].position.y, first[0].position.x / 10 + first[0].position.z / 100);
  assert.equal(first[0].footprint.length, 4);
  assert.ok(Math.abs(first[0].position.z - 20) >= 1.825,
    'the bench footprint and clearance must stay outside the two metre path corridor');
  assert.ok(Math.abs(first[0].footprint[1][1] - first[0].footprint[0][1]) < .05,
    'the bench long axis should align with the east-west path');
});

test('planner accepts exact face bounds with a ceil-sized audit grid', () => {
  const input = raster();
  input.bounds = { minX: 10.1, minZ: -20.3, maxX: 49.8, maxZ: 19.2 };
  const sites = planUrbanA13GapAmenities('fractional-face', input, {
    pathSegments: [{ a: [10.1, 0], b: [49.8, 0], width: 2 }],
  });
  assert.equal(sites.length, 1);
  assert.equal(sites[0].kind, 'bench');
  for (const [x, z] of sites[0].footprint) {
    assert.ok(x >= input.bounds.minX && x <= input.bounds.maxX);
    assert.ok(z >= input.bounds.minZ && z <= input.bounds.maxZ);
  }
});

test('bench placement requires both a qualifying component and a pedestrian path', () => {
  const large = raster(20, 20);
  assert.deepEqual(planUrbanA13GapAmenities('large-no-path', large), []);

  const small = raster(8, 8);
  const sites = planUrbanA13GapAmenities('small-with-path', small, {
    pathSegments: [{ a: [0, 4], b: [8, 4], width: 1.5 }],
  });
  assert.deepEqual(sites, [], 'a connected open patch under the 100 m² threshold is not an A13 gap');
});

test('fine path-side search reaches a narrow amenity gap in the known ec33d09d envelope', () => {
  // The static face bounds are the bounds of the known 284 m² gap. Its open
  // component is represented as a narrow, path-adjacent strip so this fixture
  // catches candidate searches that sample only a handful of BFS-ordered cells.
  const columns = 100, rows = 23, open = new Uint8Array(columns * rows);
  for (let column = 0; column < columns; column += 1) {
    for (let row = 10; row <= 12; row += 1) open[row * columns + column] = 1;
  }
  const input = {
    open, columns, rows,
    bounds: { minX: 699, minZ: 1287.8, maxX: 799, maxZ: 1310.8 },
    cellSizeM: 1,
  };
  const path = { a: [699, 1302.8], b: [799, 1302.8], width: 2 };
  const obstacle = { kind: 'tree', blocksMovement: true, footprint: [[744, 1298.5], [746, 1298.5],
    [746, 1300.5], [744, 1300.5]] };
  const first = planUrbanA13GapAmenities('urban-block-ec33d09d', input, {
    pathSegments: [path], existingFeatures: [obstacle],
  });
  const second = planUrbanA13GapAmenities('urban-block-ec33d09d', input, {
    pathSegments: [path], existingFeatures: [obstacle],
  });
  assert.deepEqual(first, second, 'path sampling and candidate choice must remain deterministic');
  assert.equal(first.length, 1, 'the 300 m² open strip should receive one accessible amenity');
  assert.equal(first[0].kind, 'bench');
  assert.equal(overlap(first[0].footprint, obstacle.footprint), false);
  assert.ok(first[0].position.x < 743 || first[0].position.x > 747,
    'fine path sampling should find a valid place outside the hard obstacle');
  const footprintBounds = first[0].footprint.reduce((bounds, [x, z]) => ({
    minX: Math.min(bounds.minX, x), maxX: Math.max(bounds.maxX, x),
    minZ: Math.min(bounds.minZ, z), maxZ: Math.max(bounds.maxZ, z),
  }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
  assert.ok(footprintBounds.minX >= input.bounds.minX && footprintBounds.maxX <= input.bounds.maxX);
  assert.ok(footprintBounds.minZ >= input.bounds.minZ && footprintBounds.maxZ <= input.bounds.maxZ);
  const centerlineToBenchEdgeM = path.a[1] - footprintBounds.maxZ - path.width / 2;
  assert.ok(centerlineToBenchEdgeM >= .4 - 1e-6,
    'the full bench footprint must preserve 0.4 m clearance beyond the rendered path width');
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    if (open[row * columns + column]) continue;
    const x = input.bounds.minX + column, z = input.bounds.minZ + row;
    const cell = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
    assert.equal(overlap(first[0].footprint, cell), false,
      'a placed bench may not cross the boundary of its open component');
  }
});

test('bench footprints stay inside their connected open component and avoid blocking props', () => {
  const input = raster();
  const treeFootprint = [[2.5, 21.5], [5.5, 21.5], [5.5, 24.5], [2.5, 24.5]];
  const sites = planUrbanA13GapAmenities('face-b', input, {
    pathSegments: [{ a: [0, 20], b: [40, 20], width: 2 }],
    existingFeatures: [{ kind: 'tree', blocksMovement: true, footprint: treeFootprint }],
  });
  assert.equal(sites.length, 1);
  assert.ok(Math.abs(sites[0].position.x - 4) > 2,
    'the candidate must move away from the occupied tree footprint');
  assert.equal(overlap(sites[0].footprint, treeFootprint), false);
  for (const [x, z] of sites[0].footprint) {
    const column = Math.floor(x), row = Math.floor(z);
    assert.ok(column >= 0 && column < input.columns && row >= 0 && row < input.rows);
    assert.equal(input.open[row * input.columns + column], 1);
  }
});

test('existing nearby seating suppresses duplicates while distant gaps get separate seats', () => {
  const open = new Uint8Array(80 * 40);
  for (let row = 0; row < 40; row += 1) for (let column = 0; column < 80; column += 1) {
    if (column < 20 || column >= 60) open[row * 80 + column] = 1;
  }
  const input = raster(80, 40, open);
  const paths = [
    { a: [0, 20], b: [20, 20], width: 1.8 },
    { a: [60, 20], b: [80, 20], width: 1.8 },
  ];
  const withoutSeat = planUrbanA13GapAmenities('face-c', input, { pathSegments: paths });
  assert.equal(withoutSeat.length, 2);
  const withSeat = planUrbanA13GapAmenities('face-c', input, {
    pathSegments: paths,
    existingFeatures: [{ kind: 'bench', blocksMovement: true, position: { x: 10, z: 19 }, width: 2, depth: 1 }],
  });
  assert.equal(withSeat.length, 1, 'only the distant component should receive another bench');
  assert.ok(withSeat[0].position.x >= 60);
});

test('amenity planner validates malformed bounds, paths, and limits', () => {
  assert.throws(() => planUrbanA13GapAmenities('face', { open: [], columns: 1, rows: 1,
    bounds: { minX: 0, minZ: 0, maxX: 1, maxZ: 1 }, cellSizeM: 1 }), TypeError);
  assert.throws(() => planUrbanA13GapAmenities('face', raster(), {
    pathSegments: [{ a: [0, 0], b: [NaN, 1] }],
  }), TypeError);
  assert.throws(() => planUrbanA13GapAmenities('face', raster(), { maxAmenities: 65 }), TypeError);
});
