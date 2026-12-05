import test from 'node:test';
import assert from 'node:assert/strict';
import { createJunctionClearance } from '../src/world/road-markings.mjs';
import { BRIDGE_MARKING_LIFT, BRIDGE_DECK_OFFSET, ROAD_MARKING_LIFT, ROAD_SURFACE_LIFT, roadHalfWidth, roadSurfaceOffsets } from '../src/world/road-surface.mjs';
import { generateSidewalkStreetlights, isClearOfStreetlightTrees } from '../src/world/street-furniture.mjs';

test('junction clearance detects same-grade roads and ignores bridges and the road itself', () => {
  const east = { id: 'east', points: [[-50, 0], [50, 0]] };
  const north = { id: 'north', points: [[0, -50], [0, 50]] };
  const bridge = { id: 'bridge', bridge: true, points: [[30, -50], [30, 50]] };
  const near = createJunctionClearance([east, north, bridge], 14);
  assert.equal(near(east, 5, 0), true);
  assert.equal(near(east, 20, 0), false);
  assert.equal(near(bridge, 0, 0), false);
  assert.equal(createJunctionClearance([east])(east, 0, 0), false);
});

test('junction clearance spatial index matches the exhaustive predicate at boundaries and overflow ranges', () => {
  const roads = [
    { id: 'east', points: [[-900, -17], [900, -17]] },
    { id: 'north', points: [[250, -900], [250, 900]] },
    { id: 'diagonal', points: [[-1600, -1600], [1600, 1600]] },
    { id: 'wide', points: [[-1000, 725], [1000, 725]] },
    { id: 'bridge', bridge: true, points: [[-900, 400], [900, 400]] },
    { id: 'large-coordinate', points: [[1e19, 1e19], [1e19 + 4096, 1e19]] },
  ];
  const clearanceFor = road => road.id === 'wide' ? 60_000 : road.id === 'large-coordinate' ? 3_000 : 14;
  const indexed = createJunctionClearance(roads, clearanceFor);
  const segments = roads.flatMap(road => {
    const clearance = clearanceFor(road);
    return road.points.slice(1).flatMap(([bx, bz], index) => {
      const [ax, az] = road.points[index], dx = bx - ax, dz = bz - az, length2 = dx * dx + dz * dz;
      return length2 ? [{ road, id: road.id, bridge: Boolean(road.bridge), ax, az, dx, dz, length2, clearance,
        minX: Math.min(ax, bx) - clearance, maxX: Math.max(ax, bx) + clearance,
        minZ: Math.min(az, bz) - clearance, maxZ: Math.max(az, bz) + clearance }] : [];
    });
  });
  const exhaustive = (road, x, z) => segments.some(segment => {
    if (segment.id === road.id || segment.bridge !== Boolean(road.bridge)
      || x < segment.minX || x > segment.maxX || z < segment.minZ || z > segment.maxZ) return false;
    const t = Math.max(0, Math.min(1, ((x - segment.ax) * segment.dx + (z - segment.az) * segment.dz) / segment.length2));
    return Math.hypot(x - segment.ax - t * segment.dx, z - segment.az - t * segment.dz) < segment.clearance;
  });
  const points = [[1e19 + 2048, 1e19], [Number.NaN, 0], [Number.POSITIVE_INFINITY, 0]];
  for (let x = -1000; x <= 1000; x += 125) {
    for (let z = -1000; z <= 1000; z += 125) points.push([x, z]);
  }
  for (const road of roads) {
    for (const [x, z] of points) {
      assert.equal(indexed(road, x, z), exhaustive(road, x, z), `${road.id} at ${x}, ${z}`);
    }
  }
});

test('sidewalk junction cutoff follows each crossing road width', () => {
  const sidewalkRoad = { id: 'sidewalk', points: [[-40, 0], [40, 0]] };
  const localCrossing = { id: 'local', pavedWidthM: 7.6, points: [[0, -40], [0, 40]] };
  const localClearance = createJunctionClearance([sidewalkRoad, localCrossing], edge => roadHalfWidth(edge) + .1);
  assert.equal(localClearance(sidewalkRoad, 3.8, 5.2), true, 'trim the sidewalk inside the local carriageway');
  assert.equal(localClearance(sidewalkRoad, 4, 5.2), false, 'resume before the corner apron ends');

  const arterialCrossing = { id: 'arterial', pavedWidthM: 15.2, points: [[0, -40], [0, 40]] };
  const arterialClearance = createJunctionClearance([sidewalkRoad, arterialCrossing], edge => roadHalfWidth(edge) + .1);
  assert.equal(arterialClearance(sidewalkRoad, 7.6, 9), true, 'wider road needs a wider carriageway trim');
  assert.equal(arterialClearance(sidewalkRoad, 7.8, 9), false);
});

test('regional road ribbons use explicit widths, with non-authored compatibility defaults', () => {
  assert.equal(roadHalfWidth({ roadClass: 'local', pavedWidthM: 7.6 }), 3.8);
  assert.equal(roadHalfWidth({ roadClass: 'highway', pavedWidthM: 13.6 }), 6.8);
  assert.equal(roadHalfWidth({ roadClass: 'rural', pavedWidthM: 8.4 }), 4.2);
  assert.equal(roadHalfWidth({ roadClass: 'industrial', pavedWidthM: 10.4 }), 5.2);
  assert.equal(roadHalfWidth({ id: 'anonymous', bridge: true }), 4.8);
  assert.equal(roadHalfWidth({ id: 'anonymous', kind: 'local' }), 3.8);
  assert.equal(roadHalfWidth({ id: 'ring-unknown' }), 4.2, 'road names do not decide ribbon width');
  assert.throws(() => roadHalfWidth({ roadClass: 'highway', pavedWidthM: 0 }), RangeError);
  assert.ok(ROAD_SURFACE_LIFT < 0.05, 'paved road should follow terrain closely');
  assert.ok(ROAD_MARKING_LIFT > ROAD_SURFACE_LIFT && ROAD_MARKING_LIFT - ROAD_SURFACE_LIFT < 0.03);
  assert.ok(BRIDGE_MARKING_LIFT < 0.03, `lane markings should sit close to the ${BRIDGE_DECK_OFFSET} m bridge deck`);
});

test('road surface tessellation keeps lateral terrain samples within three metres', () => {
  const offsets = roadSurfaceOffsets(7.8);
  assert.equal(offsets[0], 7.8);
  assert.equal(offsets.at(-1), -7.8);
  assert.ok(offsets.slice(1).every((offset, index) => Math.abs(offsets[index] - offset) <= 3));
  assert.throws(() => roadSurfaceOffsets(0), RangeError);
});

test('streetlights follow sidewalk roads at stable spacing and clear junctions and obstructions', () => {
  const roads = [
    { id: 'palm-contour', kind: 'local', sidewalk: true, points: [[0, 0], [60, 0], [120, 0]] },
    { id: 'local-westbrook-main', kind: 'local', points: [[0, 20], [120, 20]] },
    { id: 'farm-track', kind: 'local', points: [[0, 40], [120, 40]] },
    { id: 'bridge-sidewalk', kind: 'local', sidewalk: true, bridge: true, points: [[0, 60], [120, 60]] },
  ];
  const options = {
    spacing: 40,
    roadHalfWidth: () => 3.8,
    nearJunction: (_edge, x) => x === 60,
    isLand: (_x, z) => z < 25,
    isClear: (_x, _z, edge, _station, side) => !(edge.id === 'palm-contour' && side === -1),
  };
  const sites = generateSidewalkStreetlights(roads, options);
  assert.equal(sites.length, 6);
  assert.ok(sites.every(site => site.edgeId !== 'farm-track' && site.edgeId !== 'bridge-sidewalk'));
  assert.ok(sites.every(site => site.station !== 60));
  assert.equal(new Set(sites.map(site => site.id)).size, sites.length);
  for (const site of sites) {
    const centerlineZ = site.edgeId === 'palm-contour' ? 0 : 20;
    assert.ok(Math.abs(Math.abs(site.z - centerlineZ) - 4.95) < 1e-9);
  }
});

test('streetlight tree-grid clearance matches exhaustive radius checks across negative cells', () => {
  const cellSize = 24;
  const trees = [
    { center: [-24.1, 0], radius: 6 },
    { center: [250, 254], radius: 80 },
  ];
  const grid = new Map();
  for (const tree of trees) {
    const cellX = Math.floor(tree.center[0] / cellSize), cellZ = Math.floor(tree.center[1] / cellSize);
    const key = `${cellX}:${cellZ}`, bucket = grid.get(key) ?? [];
    bucket.push(tree);
    grid.set(key, bucket);
  }
  const cellRange = Math.ceil(Math.max(...trees.map(tree => tree.radius * .8 + 1.5)) / cellSize);
  const indexedClear = (x, z) => isClearOfStreetlightTrees(grid, x, z, { cellSize, cellRange });
  const exhaustiveClear = (x, z) => trees.every(tree => Math.hypot(x - tree.center[0], z - tree.center[1]) >= tree.radius * .8 + 1.5);

  for (let x = -100; x <= 350; x += 12) {
    for (let z = -72; z <= 360; z += 12) {
      assert.equal(indexedClear(x, z), exhaustiveClear(x, z), `${x}, ${z}`);
    }
  }
  assert.equal(indexedClear(Number.NaN, 0), true);
  assert.equal(indexedClear(Number.POSITIVE_INFINITY, 0), true);
  assert.equal(indexedClear(-24.1 + 6.3, 0), exhaustiveClear(-24.1 + 6.3, 0), 'the original strict radius cutoff is preserved');
});
