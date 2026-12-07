import test from 'node:test';
import assert from 'node:assert/strict';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { insetUrbanPublicAccessStart, MARQUEE_SQUARE_FACE_ID, planUrbanPublicSurfaceTiles } from '../src/world/urban-public-surface.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
}

function segmentDistance(a, b, c, d) {
  const cross = (x, y, z) => (y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]);
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
const marqueeSquare = faces.find(face => face.id === MARQUEE_SQUARE_FACE_ID);

test('Marquee Square pavers cover a broad, collision-clear public area', () => {
  const tiles = planUrbanPublicSurfaceTiles(marqueeSquare);
  assert.ok(tiles.length >= 100, `expected broad public paving, got ${tiles.length} tiles`);
  assert.ok(tiles.length * 25 >= 2_500, 'the paved zone should read as a designed plaza');
  const roads = marqueeSquare.boundarySegments.flatMap(segment => segment.roads.map(road => ({
    a: segment.a, b: segment.b, road,
  })));
  for (const tile of tiles) {
    assert.ok(tile.every(point => point.every(Number.isFinite)));
    for (let edge = 0; edge < tile.length; edge += 1) {
      const a = tile[edge], b = tile[(edge + 1) % tile.length];
      for (const { a: roadA, b: roadB, road } of roads) {
        const requiredClearance = road.pavedWidthM / 2 + (road.sidewalk ? 1.8 : 0) + .1;
        assert.ok(segmentDistance(a, b, roadA, roadB) >= requiredClearance - 1e-6,
          `${road.id} paver edge clears pavement and sidewalk`);
      }
    }
  }
});

test('plaza entry paths begin at the sidewalk inner edge and retain their authored road', () => {
  for (const access of marqueeSquare.plan.accessPoints) {
    const start = insetUrbanPublicAccessStart(marqueeSquare, access);
    const road = marqueeSquare.boundarySegments.flatMap(segment => segment.roads)
      .find(candidate => candidate.id === access.roadId);
    const required = road.pavedWidthM / 2 + (road.sidewalk ? 1.8 : 0);
    const distance = Math.min(...marqueeSquare.boundarySegments
      .filter(segment => segment.roads.some(candidate => candidate.id === road.id))
      .map(segment => pointSegmentDistance(start, segment.a, segment.b)));
    assert.ok(distance >= required - .12, `${road.id} access path starts inside the sidewalk edge`);
    assert.ok(start.every(Number.isFinite));
  }
});

test('invalid or unaligned public faces do not produce an overlay surface', () => {
  assert.throws(() => planUrbanPublicSurfaceTiles(null), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles({ ...marqueeSquare, boundarySegments: [] }), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles({ ...marqueeSquare, polygon: [] }), TypeError);
});
