import test from 'node:test';
import assert from 'node:assert/strict';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { MARQUEE_SQUARE_FACE_ID, planUrbanPublicSurfaceTiles } from '../src/world/urban-public-surface.mjs';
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

function parcelFootprint(parcel) {
  const rotation = parcel.rotation ?? 0, cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * parcel.width / 2, z = sz * parcel.depth / 2;
    return [parcel.center[0] + cosine * x + sine * z, parcel.center[1] - sine * x + cosine * z];
  });
}

function polygonsOverlap(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const axisX = -(b[1] - a[1]), axisZ = b[0] - a[0];
      const project = points => points.map(point => point[0] * axisX + point[1] * axisZ);
      const firstProjection = project(first), secondProjection = project(second);
      if (Math.max(...firstProjection) < Math.min(...secondProjection) - 1e-8
          || Math.max(...secondProjection) < Math.min(...firstProjection) - 1e-8) return false;
    }
  }
  return true;
}

function polygonBounds(polygon) {
  return {
    minX: Math.min(...polygon.map(point => point[0])), maxX: Math.max(...polygon.map(point => point[0])),
    minZ: Math.min(...polygon.map(point => point[1])), maxZ: Math.max(...polygon.map(point => point[1])),
  };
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
      const requiredClearance = road.pavedWidthM / 2 + (road.sidewalk ? 2.5 : 0) + .1;
        assert.ok(segmentDistance(a, b, roadA, roadB) >= requiredClearance - 1e-6,
          `${road.id} paver edge clears pavement and sidewalk`);
      }
    }
  }
});

test('paver planner accepts only explicit public or service hardscape uses', () => {
  for (const use of ['forecourt', 'ground-hardscape', 'civic', 'service']) {
    assert.ok(planUrbanPublicSurfaceTiles({ ...marqueeSquare, use }).length > 0, `${use} should receive pavers`);
  }
  for (const use of ['building', 'park', 'vacant-land', undefined]) {
    assert.equal(planUrbanPublicSurfaceTiles({ ...marqueeSquare, use }).length, 0, `${use} must not receive pavers`);
  }
});

test('explicit-use pavers cover forecourts while building faces are not tiled wholesale', () => {
  const neonForecourt = faces.filter(candidate => candidate.regionId === 'neon-mile'
    && candidate.use === 'forecourt' && candidate.parcelCount > 0)
    .map(face => ({ face, tiles: planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS }).length }))
    .filter(candidate => candidate.tiles > 100)
    .sort((a, b) => b.tiles - a.tiles)[0]?.face;
  const downtownBuilding = faces.find(candidate => candidate.regionId === 'downtown'
    && candidate.use === 'building' && candidate.parcelCount > 0);
  const targets = [
    neonForecourt,
    downtownBuilding,
  ];
  assert.deepEqual(targets.map(face => face?.use), ['forecourt', 'building']);
  assert.deepEqual(targets.map(face => face?.regionId), ['neon-mile', 'downtown']);
  for (const face of targets) {
    assert.ok(face.parcelCount > 0, 'the sampled block has building lots');
    const tiles = planUrbanPublicSurfaceTiles(face, { parcels: BUILDING_PARCELS });
    if (face.use === 'building') {
      assert.equal(tiles.length, 0, 'building-programmed lot residuals must not become a blanket paver field');
      continue;
    }
    assert.ok(tiles.length > 100, `${face.id} should receive broad paver coverage, got ${tiles.length} tiles`);
    const faceBounds = polygonBounds(face.polygon);
    const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)
      .map(parcel => ({ parcel, footprint: parcelFootprint(parcel) }))
      .filter(({ footprint }) => {
        const bounds = polygonBounds(footprint);
        return bounds.minX <= faceBounds.maxX && bounds.maxX >= faceBounds.minX
          && bounds.minZ <= faceBounds.maxZ && bounds.maxZ >= faceBounds.minZ;
      });
    for (const tile of tiles) {
      for (const { parcel, footprint } of parcels) {
        assert.equal(polygonsOverlap(tile, footprint), false,
          `${parcel.id} building footprint remains clear of pavers`);
      }
      for (const segment of face.boundarySegments) for (const road of segment.roads) {
        const requiredClearance = road.pavedWidthM / 2 + (road.sidewalk ? 2.5 : 0) + .1;
        for (let edge = 0; edge < tile.length; edge += 1) {
          assert.ok(segmentDistance(tile[edge], tile[(edge + 1) % tile.length], segment.a, segment.b)
            >= requiredClearance - 1e-6, `${face.id} surface clears ${road.id}`);
        }
      }
    }
  }
});

test('authored plaza access points already begin beyond the sidewalk and road corridor', () => {
  for (const access of marqueeSquare.plan.accessPoints) {
    const road = marqueeSquare.boundarySegments.flatMap(segment => segment.roads)
      .find(candidate => candidate.id === access.roadId);
    const required = road.pavedWidthM / 2 + (road.sidewalk ? 2.5 : 0) + .65;
    const distance = Math.min(...marqueeSquare.boundarySegments
      .filter(segment => segment.roads.some(candidate => candidate.id === road.id))
      .map(segment => pointSegmentDistance(access.point, segment.a, segment.b)));
    assert.ok(distance >= required - .12, `${road.id} access point starts inside the sidewalk edge`);
    assert.ok(access.point.every(Number.isFinite));
  }
});

test('invalid or unaligned public faces do not produce an overlay surface', () => {
  assert.throws(() => planUrbanPublicSurfaceTiles(null), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles({ ...marqueeSquare, boundarySegments: [] }), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles({ ...marqueeSquare, polygon: [] }), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles(marqueeSquare, { parcels: [{ hub: 'neon-mile', center: [0], width: 10, depth: 8 }] }), TypeError);
});
