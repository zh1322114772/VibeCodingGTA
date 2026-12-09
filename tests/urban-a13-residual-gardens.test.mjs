import test from 'node:test';
import assert from 'node:assert/strict';
import { planUrbanA13ResidualGardenBeds } from '../src/world/urban-a13-residual-gardens.mjs';

const square = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const mask = (x0, z0, x1, z1) => [{ points: square(x0, z0, x1, z1), areaM2: (x1 - x0) * (z1 - z0) }];
const pointInPolygon = ([x, z], polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [ax, az] = polygon[j], [bx, bz] = polygon[i];
    const dx = bx - ax, dz = bz - az, lengthSquared = dx * dx + dz * dz;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSquared)) : 0;
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= 1e-7) return true;
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
};

function openComponents(quads, beds, cellSize = 2) {
  const polygons = quads.map(quad => quad.points), bedPolygons = beds.map(bed => bed.footprint);
  const minX = Math.min(...polygons.flat().map(point => point[0]));
  const maxX = Math.max(...polygons.flat().map(point => point[0]));
  const minZ = Math.min(...polygons.flat().map(point => point[1]));
  const maxZ = Math.max(...polygons.flat().map(point => point[1]));
  const columns = Math.ceil((maxX - minX) / cellSize), rows = Math.ceil((maxZ - minZ) / cellSize);
  const open = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const point = [minX + (column + .5) * cellSize, minZ + (row + .5) * cellSize];
    if (polygons.some(polygon => pointInPolygon(point, polygon))
        && !bedPolygons.some(polygon => pointInPolygon(point, polygon))) open[row * columns + column] = 1;
  }
  const visited = new Uint8Array(open.length), components = [];
  for (let start = 0; start < open.length; start += 1) {
    if (!open[start] || visited[start]) continue;
    const queue = [start]; visited[start] = 1;
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head], row = Math.floor(index / columns), column = index % columns;
      for (const [nextRow, nextColumn] of [[row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]]) {
        if (nextRow < 0 || nextRow >= rows || nextColumn < 0 || nextColumn >= columns) continue;
        const next = nextRow * columns + nextColumn;
        if (open[next] && !visited[next]) { visited[next] = 1; queue.push(next); }
      }
    }
    components.push(queue.length * cellSize ** 2);
  }
  return components;
}

const edgeDistance = (a, b, c, d) => {
  const distance = (point, start, end) => {
    const dx = end[0] - start[0], dz = end[1] - start[1];
    const t = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(point[0] - start[0] - dx * t, point[1] - start[1] - dz * t);
  };
  return Math.min(distance(a, c, d), distance(b, c, d), distance(c, a, b), distance(d, a, b));
};
const polygonDistance = (first, second) => Math.min(...first.flatMap((point, index) => {
  const next = first[(index + 1) % first.length];
  return second.map((other, edge) => edgeDistance(point, next, other, second[(edge + 1) % second.length]));
}));

test('residual garden beds are deterministic and remain full-footprint inside the safe mask', () => {
  const safeMask = mask(0, 0, 60, 60);
  const first = planUrbanA13ResidualGardenBeds('large-face', safeMask, { seed: 'stable-garden' });
  const second = planUrbanA13ResidualGardenBeds('large-face', safeMask, { seed: 'stable-garden' });
  assert.deepEqual(first, second);
  assert.ok(first.length > 0);
  assert.ok(Object.isFrozen(first) && first.every(bed => Object.isFrozen(bed) && Object.isFrozen(bed.footprint)));
  for (const bed of first) {
    assert.equal(bed.kind, 'landscapeBed');
    assert.ok(bed.width >= 2.5 - 1e-8 && bed.width <= 12 + 1e-8);
    assert.ok(bed.depth >= 1.5 && bed.depth <= 5);
    assert.ok(bed.footprint.every(point => pointInPolygon(point, safeMask[0].points)));
  }
});

test('path-oriented beds keep full clearance from paths and existing furnishing union', () => {
  const safeMask = mask(-40, -40, 40, 40);
  const path = square(-2, -40, 2, 40);
  const existingBed = square(18, 18, 28, 25);
  const beds = planUrbanA13ResidualGardenBeds('path-face', safeMask, {
    pathObstacles: [path], existingFeatures: [{ footprint: existingBed }], seed: 'path-aligned',
  });
  assert.ok(beds.length > 0);
  for (const bed of beds) {
    for (const point of bed.footprint) assert.ok(pointInPolygon(point, safeMask[0].points));
    assert.ok(!polygonsOverlap(bed.footprint, path));
    assert.ok(!polygonsOverlap(bed.footprint, existingBed));
    assert.ok(polygonDistance(bed.footprint, path) >= .2 - 1e-7,
      `${bed.id} path clearance was ${polygonDistance(bed.footprint, path)}`);
    assert.ok(polygonDistance(bed.footprint, existingBed) >= .2 - 1e-7,
      `${bed.id} furnishing clearance was ${polygonDistance(bed.footprint, existingBed)}`);
  }
  for (let index = 0; index < beds.length; index += 1) for (let other = 0; other < index; other += 1) {
    assert.ok(!polygonsOverlap(beds[index].footprint, beds[other].footprint), 'new beds do not overlap one another');
  }
  assert.ok(beds.some(bed => bed.role === 'u-band' && Math.abs(Math.abs(bed.rotation) - Math.PI / 2) < .1),
    'one family of bed ribbons should follow the long path axis');
});

test('large rectangular residual masks are partitioned into no more than 100 m² open components', () => {
  const safeMask = mask(0, 0, 60, 60);
  const beds = planUrbanA13ResidualGardenBeds('partition-face', safeMask, { seed: 'partition' });
  const components = openComponents(safeMask, beds);
  assert.ok(beds.length >= 40, 'garden bands should form actual rooms rather than isolated beds');
  assert.ok(components.length > 0);
  assert.ok(Math.max(...components) <= 100, `largest open room was ${Math.max(...components)} m²`);
});

test('fragmented broad residual components each receive deterministic ribbon beds', () => {
  const safeMask = [
    { points: square(0, 0, 30, 20), areaM2: 600 },
    { points: square(45, 5, 75, 25), areaM2: 600 },
  ];
  const beds = planUrbanA13ResidualGardenBeds('fragmented-face', safeMask, { seed: 'fragmented-ribbons' });
  assert.ok(beds.length >= 12);
  for (const polygon of safeMask.map(item => item.points)) {
    const localBeds = beds.filter(bed => bed.footprint.every(point => pointInPolygon(point, polygon)));
    assert.ok(localBeds.length >= 4, `expected beds in component at ${polygon[0].join(',')}`);
    assert.ok(localBeds.every(bed => bed.role === 'ribbon' || bed.role.includes('band') || bed.role === 'junction'));
  }
});

test('narrow lawn remnants can use compact planted beds that fit inside their footprint', () => {
  const safeMask = mask(0, 0, 3, 48);
  const beds = planUrbanA13ResidualGardenBeds('narrow-remnant', safeMask, {
    cellSize: 1,
    maxOpenAreaM2: 64,
    seed: 'narrow-remnant',
  });
  assert.ok(beds.length > 0);
  assert.ok(beds.some(bed => bed.width <= 3 + 1e-8), 'at least one small bed should fit the 3 m wide remnant');
  assert.ok(beds.every(bed => bed.footprint.every(point => pointInPolygon(point, safeMask[0].points))));
});

test('1 m residual-mask planting reaches each world-aligned 12 m garden cell', () => {
  const safeMask = mask(0, 0, 72, 72);
  const beds = planUrbanA13ResidualGardenBeds('world-cell-coverage', safeMask, {
    cellSize: 1,
    maxOpenAreaM2: 64,
    seed: 'world-cell-coverage',
  });
  const cells = new Set(beds.map(bed => `${Math.floor(bed.x / 12)}:${Math.floor(bed.z / 12)}`));
  assert.ok(cells.size >= 36, `expected a planted anchor in every open 12 m cell, found ${cells.size}`);
  assert.ok(beds.every(bed => bed.footprint.every(point => pointInPolygon(point, safeMask[0].points))));
});

test('center-sampled residual candidates keep full beds inside face and clear parcel and road obstacles', () => {
  const facePolygon = square(0, 0, 60, 60);
  const beds = planUrbanA13ResidualGardenBeds('center-safe-face', [{
    points: square(0, 0, 60, 60), areaM2: 3600,
  }], {
    facePolygon,
    additionalObstacles: [{ center: [12, 12], width: 10, depth: 12, rotation: 0 }],
    roadEdges: [{ points: [[30, 0], [30, 60]], pavedWidthM: 8, sidewalk: true, sidewalkWidthM: 2.5 }],
    cellSize: 1,
    maxBeds: 120,
    maxOpenAreaM2: 64,
  });
  assert.ok(beds.length > 0);
  for (const bed of beds) {
    assert.ok(bed.footprint.every(([x, z]) => x >= -1e-6 && x <= 60 + 1e-6
        && z >= -1e-6 && z <= 60 + 1e-6),
      'each footprint stays inside the face boundary');
    assert.ok(!polygonsOverlap(bed.footprint, square(7, 6, 17, 18)), 'parcel clearances are preserved');
    const xs = bed.footprint.map(([x]) => x);
    assert.ok(Math.max(...xs) < 23.5 || Math.min(...xs) > 36.5,
      'beds stay outside the full road and sidewalk corridor');
  }
});

test('bed and obstacle bounds reject malformed, oversized, and nonphysical input', () => {
  const safeMask = mask(0, 0, 60, 60);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', [{ points: [[0, 0], [1, 0]], areaM2: 1 }]), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', safeMask, { maxBeds: 10_001 }), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', safeMask, { maxOpenAreaM2: .5 }), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', safeMask, { pathObstacles: [{}] }), TypeError);
});

function polygonsOverlap(first, second) {
  const axes = polygon => polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return [-(next[1] - point[1]), next[0] - point[0]];
  });
  for (const axis of [...axes(first), ...axes(second)]) {
    const a = first.map(point => point[0] * axis[0] + point[1] * axis[1]);
    const b = second.map(point => point[0] * axis[0] + point[1] * axis[1]);
    if (Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) <= 1e-7) return false;
  }
  return true;
}
