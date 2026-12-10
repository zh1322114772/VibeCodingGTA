import test from 'node:test';
import assert from 'node:assert/strict';
import { measureUrbanA13OpenComponents } from '../src/world/urban-a13-audit-mask.mjs';
import { planUrbanA13GapConnectors } from '../src/world/urban-a13-gap-connectors.mjs';

function pocketRaster() {
  const columns = 130, rows = 30, open = new Uint8Array(columns * rows);
  const pockets = [
    { minX: 10, minZ: 6, width: 10, baseHeight: 10, extra: 3 },
    { minX: 40, minZ: 6, width: 10, baseHeight: 10, extra: 18 },
    { minX: 70, minZ: 6, width: 10, baseHeight: 10, extra: 3 },
    { minX: 100, minZ: 6, width: 10, baseHeight: 10, extra: 3 },
  ];
  for (const pocket of pockets) {
    for (let z = pocket.minZ; z < pocket.minZ + pocket.baseHeight; z += 1) {
      for (let x = pocket.minX; x < pocket.minX + pocket.width; x += 1) open[z * columns + x] = 1;
    }
    for (let x = pocket.minX; x < pocket.minX + pocket.extra; x += 1)
      open[(pocket.minZ + pocket.baseHeight) * columns + x] = 1;
  }
  // These blocked raster cells represent the already-rendered route surfaces
  // from which each new spur must begin.
  for (const pocket of pockets) for (let z = pocket.minZ - 2; z < pocket.minZ; z += 1) {
    for (let x = pocket.minX - 1; x <= pocket.minX + pocket.width + pocket.extra; x += 1)
      open[z * columns + x] = 0;
  }
  return {
    raster: { open, columns, rows, bounds: { minX: 0, minZ: 0, maxX: columns, maxZ: rows }, cellSizeM: 1 },
    pockets,
    paths: pockets.map(pocket => ({
      a: [pocket.minX, pocket.minZ - 1.5],
      b: [pocket.minX + pocket.width + pocket.extra, pocket.minZ - 1.5],
      width: 1.8,
    })),
  };
}

function labelOriginalComponents(raster) {
  const labels = new Int32Array(raster.open.length); labels.fill(-1);
  let id = 0;
  for (let start = 0; start < raster.open.length; start += 1) {
    if (!raster.open[start] || labels[start] >= 0) continue;
    const queue = [start]; labels[start] = id;
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head], row = Math.floor(index / raster.columns), column = index % raster.columns;
      const neighbors = [column ? index - 1 : -1, column + 1 < raster.columns ? index + 1 : -1,
        row ? index - raster.columns : -1, row + 1 < raster.rows ? index + raster.columns : -1];
      for (const next of neighbors) if (next >= 0 && raster.open[next] && labels[next] < 0) {
        labels[next] = id; queue.push(next);
      }
    }
    id += 1;
  }
  return labels;
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function postRouteRaster(raster, routes) {
  const open = raster.open.slice();
  for (let row = 0; row < raster.rows; row += 1) for (let column = 0; column < raster.columns; column += 1) {
    const index = row * raster.columns + column;
    if (!open[index]) continue;
    const center = [raster.bounds.minX + (column + .5) * raster.cellSizeM,
      raster.bounds.minZ + (row + .5) * raster.cellSizeM];
    if (routes.some(route => route.quads.some(quad => pointInPolygon(center, quad)))) open[index] = 0;
  }
  return { ...raster, open };
}

function overlap(a, b) {
  const axes = polygon => polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return [-(next[1] - point[1]), next[0] - point[0]];
  });
  for (const axis of [...axes(a), ...axes(b)]) {
    const first = a.map(([x, z]) => x * axis[0] + z * axis[1]);
    const second = b.map(([x, z]) => x * axis[0] + z * axis[1]);
    if (Math.max(...first) <= Math.min(...second) + 1e-7
        || Math.max(...second) <= Math.min(...first) + 1e-7) return false;
  }
  return true;
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1,
    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function polygonDistance(a, b) {
  if (overlap(a, b)) return 0;
  let distance = Infinity;
  for (let index = 0; index < a.length; index += 1) for (let other = 0; other < b.length; other += 1) {
    distance = Math.min(distance,
      pointSegmentDistance(a[index], b[other], b[(other + 1) % b.length]),
      pointSegmentDistance(b[other], a[index], a[(index + 1) % a.length]));
  }
  return distance;
}

test('1.8 m connected spurs reduce four exact 103/118 m² pockets under the unchanged 100 m² limit', () => {
  const { raster, paths } = pocketRaster();
  const labels = labelOriginalComponents(raster);
  const before = measureUrbanA13OpenComponents(raster, { minimumAreaM2: 100, maxComponents: 10 });
  assert.deepEqual(before.components.map(component => component.areaM2).sort((a, b) => a - b), [103, 103, 103, 118]);

  const plan = planUrbanA13GapConnectors(raster, { pathSegments: paths, pathWidthM: 1.8,
    minimumComponentAreaM2: 100, maximumTargetComponentAreaM2: 150, maxConnectors: 4 });
  const repeated = planUrbanA13GapConnectors(raster, { pathSegments: paths, pathWidthM: 1.8,
    minimumComponentAreaM2: 100, maximumTargetComponentAreaM2: 150, maxConnectors: 4 });
  assert.deepEqual(plan, repeated, 'anchor selection, pathfinding and route geometry are deterministic');
  assert.equal(plan.routes.length, 4, 'each qualifying component receives one connector');
  assert.equal(plan.diagnostics.accepted, 4);
  assert.ok(plan.routes.every(route => route.width === 1.8));
  assert.deepEqual(plan.routes.map(route => route.sourceComponentAreaM2).sort((a, b) => a - b), [103, 103, 103, 118]);

  for (const route of plan.routes) {
    assert.ok(route.points.length >= 2);
    assert.ok(route.networkSegments.length > 0 && route.quads.length > 0);
    assert.deepEqual(route.networkSegments[0].a, route.points[0], 'rendered geometry begins at the attached source point');
    const joinedPath = route.joinedPathSegment;
    const source = route.points[0];
    const cross = (source[0] - joinedPath.a[0]) * (joinedPath.b[1] - joinedPath.a[1])
      - (source[1] - joinedPath.a[1]) * (joinedPath.b[0] - joinedPath.a[0]);
    assert.ok(Math.abs(cross) < 1e-6, 'spur start lies on a reachable existing network segment');
    assert.ok(route.cells.every(cell => labels[cell] >= 0), 'every route grid cell lies in an original open pocket');
    for (const quad of route.quads) {
      assert.ok(quad.every(([x, z]) => x >= raster.bounds.minX && x <= raster.bounds.maxX
        && z >= raster.bounds.minZ && z <= raster.bounds.maxZ), 'full rendered footprint stays in face bounds');
      for (let row = 0; row < raster.rows; row += 1) for (let column = 0; column < raster.columns; column += 1) {
        const index = row * raster.columns + column;
        if (!raster.open[index]) continue;
        const center = [column + .5, row + .5];
        if (pointInPolygon(center, quad)) assert.equal(labels[index], labels[route.cells[0]],
          'rendered path covers only cells in its source component');
      }
    }
  }

  const after = measureUrbanA13OpenComponents(postRouteRaster(raster, plan.routes), {
    minimumAreaM2: 0, maxComponents: Infinity,
  });
  assert.ok(after.components.every(component => component.areaM2 <= 100),
    `all post-route components must meet 100 m², got ${after.components.map(component => component.areaM2)}`);
  assert.equal(plan.diagnostics.maxOpenComponentAfterM2, Math.max(0, ...after.components.map(component => component.areaM2)));
});

test('connector paths preserve explicit obstacle clearance and refuse disconnected no-path plans', () => {
  const { raster, paths } = pocketRaster();
  const obstacle = [[14, 11], [16, 11], [16, 13], [14, 13]];
  const plan = planUrbanA13GapConnectors(raster, { pathSegments: paths, hardObstacles: [obstacle],
    minimumComponentAreaM2: 100, maximumTargetComponentAreaM2: 150, maxConnectors: 4, clearanceM: .2 });
  assert.ok(plan.routes.length > 0);
  assert.ok(plan.routes.every(route => route.quads.every(quad => polygonDistance(quad, obstacle) >= .2 - 1e-7)),
    'rendered corridors preserve the explicit clearance from hard building/road/planting obstacles');

  const noPath = planUrbanA13GapConnectors(raster, { pathSegments: [], maxConnectors: 4 });
  assert.equal(noPath.routes.length, 0, 'a spur without a connected source path is invalid');
});

test('planner declines components outside its bounded target size and validates malformed input', () => {
  const { raster } = pocketRaster();
  const noTargets = planUrbanA13GapConnectors(raster, {
    pathSegments: [{ a: [0, 2], b: [20, 2], width: 2 }], maximumTargetComponentAreaM2: 102,
  });
  assert.equal(noTargets.routes.length, 0, 'large or off-target open fields are not cut by this pocket planner');
  assert.throws(() => planUrbanA13GapConnectors({ ...raster, open: [] }), TypeError);
  assert.throws(() => planUrbanA13GapConnectors(raster, {
    pathSegments: [{ a: [0, 0], b: [Number.NaN, 1] }],
  }), TypeError);
  assert.throws(() => planUrbanA13GapConnectors(raster, { maxConnectors: 5 }), TypeError);
});

test('explicit audited component bounds constrain connector placement', () => {
  const { raster, paths, pockets } = pocketRaster();
  const targetComponentBounds = pockets.map(({ minX, minZ, width, baseHeight, extra }) => ({
    minX,
    maxX: minX + Math.max(width, extra),
    minZ,
    maxZ: minZ + baseHeight + 1,
  }));
  const plan = planUrbanA13GapConnectors(raster, { pathSegments: paths, targetComponentBounds,
    minimumComponentAreaM2: 100, maximumTargetComponentAreaM2: 150, maxConnectors: 4 });
  assert.equal(plan.routes.length, 4);
  assert.deepEqual(plan.routes.map(route => route.sourceComponentBounds), targetComponentBounds);

  const mismatch = planUrbanA13GapConnectors(raster, { pathSegments: paths,
    targetComponentBounds: [{ minX: 0, maxX: 5, minZ: 0, maxZ: 5 }],
    minimumComponentAreaM2: 100, maximumTargetComponentAreaM2: 150, maxConnectors: 4 });
  assert.equal(mismatch.routes.length, 0, 'unmatched bounds never route a neighboring component');
});
