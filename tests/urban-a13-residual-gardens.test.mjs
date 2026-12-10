import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  planUrbanA13ResidualGardenBeds,
  planUrbanA13ResidualGardenPlan,
} from '../src/world/urban-a13-residual-gardens.mjs';
import { analyzeUrbanA13GapComponents } from '../src/world/urban-a13-gap-dividers.mjs';
import { buildUrbanA13AuditMask } from '../src/world/urban-a13-audit-mask.mjs';
import { pointInPolygon as fastPointInPolygon } from '../src/world/polygon-contains-point.mjs';

const square = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const mask = (x0, z0, x1, z1) => [{ points: square(x0, z0, x1, z1), areaM2: (x1 - x0) * (z1 - z0) }];
const serializedPlanSha256 = plan => createHash('sha256').update(JSON.stringify(plan)).digest('hex');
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

test('bounded edge checks preserve polygon interior, exterior, concave-notch, and boundary classifications', () => {
  const polygons = [
    square(-3, -2, 5, 7),
    [...square(-3, -2, 5, 7)].reverse(),
    [[0, 0], [9, 0], [9, 9], [6, 9], [6, 3], [3, 3], [3, 9], [0, 9]],
    [[-5, -1], [4, -1], [4, 0], [4, 4], [-5, 4]],
  ];

  for (const polygon of polygons) {
    for (let x = -6; x <= 10; x += .125) for (let z = -3; z <= 10; z += .125) {
      const point = [x, z];
      assert.equal(fastPointInPolygon(point, polygon), pointInPolygon(point, polygon),
        `polygon classification mismatch at (${x}, ${z})`);
    }
  }
  assert.equal(fastPointInPolygon([.5, -1 + .5e-7], square(0, -1, 2, 1)), true,
    'a point within the inclusive edge tolerance remains on the polygon');
  assert.equal(fastPointInPolygon([.5, -1 - 2e-7], square(0, -1, 2, 1)), false,
    'a point beyond the edge tolerance remains outside');
});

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

test('residual plan exposes a bounded immutable-resolution open-gap raster for public-space finishing', () => {
  const facePolygon = square(0, 0, 80, 80);
  const plan = planUrbanA13ResidualGardenPlan('gap-raster-face', mask(0, 0, 80, 80), {
    facePolygon,
    maxOpenAreaM2: 100,
    cellSize: 1,
  });
  assert.ok(plan.remainingGapRaster);
  assert.ok(plan.remainingGapRaster.open instanceof Uint8Array);
  assert.equal(plan.remainingGapRaster.cellSizeM, 1);
  assert.equal(plan.remainingGapRaster.open.length,
    plan.remainingGapRaster.columns * plan.remainingGapRaster.rows);
  assert.deepEqual(plan.remainingGapRaster.bounds, { minX: 0, minZ: 0, maxX: 80, maxZ: 80 });
  assert.ok(plan.remainingGapRaster.open.every(value => value === 0 || value === 1));
  assert.equal(planUrbanA13ResidualGardenPlan('empty-gap-raster', [], {}).remainingGapRaster, null);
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

test('face-local road indexing ignores distant roads while retaining identical residual beds', () => {
  const facePolygon = square(0, 0, 40, 40);
  const faceMask = mask(0, 0, 40, 40);
  const options = {
    facePolygon,
    maxBeds: 48,
    maxOpenAreaM2: 2_000,
    seed: 'face-local-road-index',
  };
  const baseline = planUrbanA13ResidualGardenPlan('face-local-road-index', faceMask, options);
  const distantRoad = planUrbanA13ResidualGardenPlan('face-local-road-index', faceMask, {
    ...options,
    roadEdges: [{ points: [[1_000, 1_000], [1_100, 1_000]], pavedWidthM: 8 }],
  });
  assert.deepEqual(distantRoad, baseline,
    'a road outside the face bounds cannot affect candidate safety or the exact gap mask');
});

test('expanded divider search measurably reduces a residual face while clearing parcel and street corridors', () => {
  const facePolygon = square(0, 0, 60, 60);
  const parcels = [square(8, 8, 14, 14), square(45, 40, 53, 48)];
  const roadCorridor = square(23.5, 0, 36.5, 60);
  const roadEdges = [{ points: [[30, 0], [30, 60]], pavedWidthM: 8,
    sidewalk: true, sidewalkWidthM: 2.5 }];
  const options = {
    facePolygon,
    additionalObstacles: parcels.map(footprint => ({ footprint })),
    roadEdges,
    cellSize: 1,
    maxOpenAreaM2: 100,
    seed: 'clearance-regression',
  };
  const meadow = [{ points: facePolygon, areaM2: 3_600 }];
  const plan = planUrbanA13ResidualGardenPlan('clearance-regression', meadow, options);
  const repeated = planUrbanA13ResidualGardenPlan('clearance-regression', meadow, options);
  assert.deepEqual(plan.beds, repeated.beds, 'divider selection is deterministic');
  assert.ok(plan.diagnostics.gapDividerRetryPasses > 0,
    'half-cell fallback searches alternate placements after exact obstacle rejection');

  const before = buildUrbanA13AuditMask({ polygon: facePolygon }, {
    cellSizeM: 1, blockingLayers: [parcels, [roadCorridor]],
  });
  const after = buildUrbanA13AuditMask({ polygon: facePolygon }, {
    cellSizeM: 1, blockingLayers: [parcels, [roadCorridor], plan.beds.map(bed => bed.footprint)],
  });
  const largestBefore = analyzeUrbanA13GapComponents(before.open, before)[0].areaM2;
  const largestAfter = analyzeUrbanA13GapComponents(after.open, after)[0].areaM2;
  assert.ok(largestAfter < largestBefore, `largest residual fell from ${largestBefore} to ${largestAfter} m²`);

  for (const bed of plan.beds) for (const obstacle of [...parcels, roadCorridor]) {
    assert.ok(!polygonsOverlapArea(bed.footprint, obstacle), `${bed.id} overlaps an authored obstacle`);
    assert.ok(polygonDistance(bed.footprint, obstacle) >= .2 - 1e-7,
      `${bed.id} is closer than the required clearance to an authored obstacle`);
  }
});

test('residual room cuts use exact open-mask gaps and create bounded deterministic 4-neighbor splits', () => {
  const facePolygon = square(0, 0, 60, 60);
  // Simulate compressed meadow coverage leaving open audit cells around its
  // perimeter. Room-cut fallback may plant these only where the exact audit
  // mask says the cells are open.
  const meadow = mask(10, 10, 50, 50);
  const options = { facePolygon, cellSize: 1, maxOpenAreaM2: 100, maxBeds: 500, seed: 'open-gap-room-cuts' };
  const plan = planUrbanA13ResidualGardenPlan('open-gap-room-cuts', meadow, options);
  const repeated = planUrbanA13ResidualGardenPlan('open-gap-room-cuts', meadow, options);
  assert.equal(serializedPlanSha256(plan), '7ac5e6cb5d09b3a7dee45757ef48e31ccbf4ef9f0d8088ea09b1f02936040d96',
    'the complete beds, routes, rasters, and diagnostics match the pre-optimization serialized plan');
  assert.deepEqual(plan.beds, repeated.beds, 'room cut placement is deterministic');
  assert.ok(plan.diagnostics.gapDividerBoundarySplits > 0, 'accepted room cuts split a connected open component');
  assert.ok(plan.diagnostics.gapDividerOpenMaskFallbackBeds > 0,
    'the exact-mask fallback fills audit-open gaps outside compressed cover quads');
  assert.ok(plan.diagnostics.gapDividerIterations <= 128, 'divider work remains under its fixed iteration bound');
  assert.ok(plan.diagnostics.gapDividerBeds <= plan.diagnostics.gapDividerIterations * 4,
    'each iteration stages no more than the component-count work bound');
  for (const bed of plan.beds) {
    assert.ok(bed.footprint.every(point => pointInPolygon(point, facePolygon)), 'beds stay inside the face');
  }
  const before = buildUrbanA13AuditMask({ polygon: facePolygon }, { cellSizeM: 1, blockingLayers: [] });
  const after = buildUrbanA13AuditMask({ polygon: facePolygon }, {
    cellSizeM: 1, blockingLayers: [plan.beds.map(bed => bed.footprint)],
  });
  assert.ok(analyzeUrbanA13GapComponents(after.open, after)[0].areaM2
    < analyzeUrbanA13GapComponents(before.open, before)[0].areaM2,
  'accepted cuts reduce the largest exact 1 m open component');
});

test('gap dividers retain tree and lamp clearance with spatially indexed embedded features', () => {
  const facePolygon = square(0, 0, 56, 56);
  const existingFeatures = Array.from({ length: 36 }, (_, index) => {
    const x = 4 + index % 6 * 9, z = 4 + Math.floor(index / 6) * 9;
    return {
      kind: index % 2 ? 'tree' : 'lamp',
      position: { x, z },
      footprint: square(x - .35, z - .35, x + .35, z + .35),
    };
  });
  const plan = planUrbanA13ResidualGardenPlan('embedded-feature-index', mask(0, 0, 56, 56), {
    facePolygon,
    existingFeatures,
    cellSize: 1,
    maxBeds: 180,
    maxOpenAreaM2: 64,
    seed: 'embedded-feature-index',
  });
  assert.ok(plan.beds.length > 0, 'the open face still receives residual beds');
  for (const bed of plan.beds) for (const feature of existingFeatures) {
    const center = [feature.position.x, feature.position.z];
    if (pointInPolygon(center, bed.footprint)) continue;
    assert.ok(polygonDistance(bed.footprint, feature.footprint) >= .2 - 1e-7,
      `${bed.id} is too close to ${feature.kind} at ${center.join(',')}`);
  }
});

test('bed and obstacle bounds reject malformed, oversized, and nonphysical input', () => {
  const safeMask = mask(0, 0, 60, 60);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', [{ points: [[0, 0], [1, 0]], areaM2: 1 }]), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', safeMask, { maxBeds: 10_001 }), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', safeMask, { maxOpenAreaM2: .5 }), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenBeds('bad', safeMask, { pathObstacles: [{}] }), TypeError);
  assert.throws(() => planUrbanA13ResidualGardenPlan('bad', safeMask, {
    pathNetworkSegments: [{ a: [0, 0], b: [1, 1], width: 0 }],
  }), TypeError);
});

test('connected residual plan joins both supplied paths and verifies exact mask reduction', () => {
  const facePolygon = square(0, 0, 50, 50);
  const pathObstacles = [square(8, 0, 15, 2), square(35, 48, 42, 50)];
  const pathNetworkSegments = [
    { a: [8, 1], b: [15, 1], width: 2 },
    { a: [35, 49], b: [42, 49], width: 2 },
  ];
  const plan = planUrbanA13ResidualGardenPlan('connector-face', [{ points: facePolygon, areaM2: 2_500 }], {
    facePolygon,
    pathObstacles,
    pathNetworkSegments,
    additionalObstacles: [{ footprint: square(23, 23, 27, 27) }],
    maxBeds: 0,
    maxOpenAreaM2: 100,
    cellSize: 1,
    seed: 'connector-face',
  });
  assert.equal(serializedPlanSha256(plan), '803f6d21807011fc5cfd300c74f6b1cfefcb55f70a4ab1f216f404dae4289dc5',
    'the complete beds, routes, rasters, and diagnostics match the pre-optimization serialized plan');
  assert.equal(plan.beds.length, 0, 'a zero bed budget remains honored independently from connector planning');
  assert.ok(plan.connectorRoutes.length > 0, `expected a path connector, diagnostics: ${JSON.stringify(plan.diagnostics)}`);
  assert.ok(plan.connectorQuads.length > 0 && plan.connectorSegments.length > 0);
  assert.equal(plan.diagnostics.connectorRoutesAccepted, plan.connectorRoutes.length);
  assert.ok(plan.diagnostics.connectorRouteLargestAfterM2 < plan.diagnostics.connectorRouteLargestBeforeM2);
  const rootedPathSurfaces = [...pathObstacles];
  for (const route of plan.connectorRoutes) {
    const startCap = square(route.points[0][0] - 1.2, route.points[0][1] - 1.2,
      route.points[0][0] + 1.2, route.points[0][1] + 1.2);
    const endPoint = route.points.at(-1);
    const endCap = square(endPoint[0] - 1.2, endPoint[1] - 1.2, endPoint[0] + 1.2, endPoint[1] + 1.2);
    assert.ok(rootedPathSurfaces.some(path => polygonsOverlapArea(startCap, path)), 'route start overlaps the rooted path network');
    assert.ok(rootedPathSurfaces.some(path => polygonsOverlapArea(endCap, path)), 'route end overlaps the rooted path network');
    for (const point of route.points) rootedPathSurfaces.push(square(point[0] - 1.2, point[1] - 1.2,
      point[0] + 1.2, point[1] + 1.2));
    for (let index = 1; index < route.points.length; index += 1) {
      const start = route.points[index - 1], end = route.points[index];
      const dx = end[0] - start[0], dz = end[1] - start[1], length = Math.hypot(dx, dz);
      const nx = -dz / length * route.width / 2, nz = dx / length * route.width / 2;
      rootedPathSurfaces.push([
        [start[0] + nx, start[1] + nz], [end[0] + nx, end[1] + nz],
        [end[0] - nx, end[1] - nz], [start[0] - nx, start[1] - nz],
      ]);
    }
  }
  for (const quad of plan.connectorQuads) {
    assert.ok(quad.every(point => pointInPolygon(point, facePolygon)), 'full corridor remains inside the face');
    assert.ok(!polygonsOverlapArea(quad, square(23, 23, 27, 27)),
      'connector quads avoid the synthetic central building blocker');
    assert.ok(polygonDistance(quad, square(23, 23, 27, 27)) >= .2 - 1e-7,
      'corridors retain the requested building clearance');
  }

  const raster = buildUrbanA13AuditMask({ polygon: facePolygon }, {
    blockingLayers: [
      [square(23, 23, 27, 27)],
      pathObstacles,
      plan.connectorQuads,
    ],
  });
  const measured = analyzeUrbanA13GapComponents(raster.open, raster)[0]?.areaM2 ?? 0;
  assert.equal(measured, plan.diagnostics.connectorRouteLargestAfterM2,
    'diagnostic improvement matches the authoritative cell-center audit mask');
  assert.ok(Object.isFrozen(plan) && Object.isFrozen(plan.connectorRoutes)
    && Object.isFrozen(plan.connectorQuads) && Object.isFrozen(plan.diagnostics));
});

test('connector endpoint separation uses meters at coarser raster sizes', () => {
  const facePolygon = square(0, 0, 40, 40);
  const pathObstacles = [square(5, 0, 7, 2), square(15, 38, 17, 40)];
  const pathNetworkSegments = [
    { a: [5, 1], b: [7, 1], width: 2 },
    { a: [15, 39], b: [17, 39], width: 2 },
  ];
  const plan = planUrbanA13ResidualGardenPlan('coarse-connector-face', [{
    points: facePolygon, areaM2: 1_600,
  }], {
    facePolygon,
    pathObstacles,
    pathNetworkSegments,
    maxBeds: 0,
    maxOpenAreaM2: 100,
    cellSize: 2,
    seed: 'coarse-connector-face',
  });
  assert.ok(plan.connectorRoutes.length > 0,
    `10 m-separated anchors should pass the 8 m minimum at 2 m cells: ${JSON.stringify(plan.diagnostics)}`);
});

test('unsafe path corridors are rejected and the beds-only API stays backward compatible', () => {
  const facePolygon = square(0, 0, 40, 40);
  const pathObstacles = [square(3, 0, 8, 2), square(32, 38, 37, 40)];
  const pathNetworkSegments = [
    { a: [3, 1], b: [8, 1], width: 2 },
    { a: [32, 39], b: [37, 39], width: 2 },
  ];
  const blockedFace = planUrbanA13ResidualGardenPlan('blocked-connector-face', [{
    points: facePolygon, areaM2: 1_600,
  }], {
    facePolygon,
    pathObstacles,
    pathNetworkSegments,
    additionalObstacles: [{ footprint: square(0, 18, 40, 22) }],
    maxBeds: 0,
    maxOpenAreaM2: 100,
    cellSize: 1,
  });
  assert.equal(blockedFace.connectorRoutes.length, 0, 'a full-width building blocker prevents an unsafe connection');
  assert.equal(blockedFace.diagnostics.connectorRoutesAccepted, 0);

  const safeMask = mask(-20, -20, 40, 40);
  const oldApi = planUrbanA13ResidualGardenBeds('legacy-face', safeMask, { seed: 'legacy' });
  const newPlan = planUrbanA13ResidualGardenPlan('legacy-face', safeMask, { seed: 'legacy' });
  assert.ok(Array.isArray(oldApi) && Object.isFrozen(oldApi));
  assert.deepEqual(oldApi, newPlan.beds);
  assert.equal(oldApi.length, newPlan.beds.length);
});

function polygonsOverlapArea(first, second) {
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
