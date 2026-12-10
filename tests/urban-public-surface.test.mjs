import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import {
  DOWNTOWN_A13_INTERIOR_PATH_SPACING,
  NEON_MILE_A13_INTERIOR_PATH_SPACING,
  DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
  MARQUEE_SQUARE_FACE_ID,
  planUrbanPublicAccessPaths,
  planUrbanPublicSurfaceTiles,
  URBAN_A13_LANDSCAPE_FACE_IDS,
} from '../src/world/urban-public-surface.mjs';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import { ROAD_EDGES, worldElevation } from '../src/world/manifest.mjs';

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

function orientedRect(center, width, depth, rotation = 0) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center[0] + cosine * x + sine * z, center[1] - sine * x + cosine * z];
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

function boundsOverlap(first, second) {
  return first.minX <= second.maxX && first.maxX >= second.minX
    && first.minZ <= second.maxZ && first.maxZ >= second.minZ;
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index], b = polygon[previous];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS, designAccessibleEmptyFaces: true });
const marqueeSquare = faces.find(face => face.id === MARQUEE_SQUARE_FACE_ID);

test('public path planner keeps its serialized routes and quads for large review faces', () => {
  const expectedDigests = new Map([
    ['urban-block-5d560900', '5ec222965514cb002a861862272120bacc5a509f6caf832d1d4a51ca6a876ea6'],
    ['urban-block-0d0eec0c', 'fcd86073f5ec5a1da0ccb01c6ebbbc180e93b9f679091e8bf8e93a165bcb5f93'],
  ]);
  for (const [faceId, expectedDigest] of expectedDigests) {
    const face = faces.find(candidate => candidate.id === faceId);
    assert.ok(face, `${faceId} remains in the public path review fixtures`);
    const plan = planUrbanPublicAccessPaths(face, { parcels: BUILDING_PARCELS });
    const digest = createHash('sha256').update(JSON.stringify(plan)).digest('hex');
    assert.equal(digest, expectedDigest, `${faceId} routes, network segments, sites, and quads stay byte-for-byte stable`);
  }
});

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

test('large occupied blocks and public parks get connected, collision-clear pedestrian paths', () => {
  const targets = ['urban-block-1cbeeaab', 'urban-block-233f6db3', 'urban-block-04fcbdb0',
    'urban-block-5d560900', 'urban-block-0cc5127a']
    .map(id => faces.find(face => face.id === id));
  assert.ok(targets.every(Boolean));
  const downtownBuilding = targets.find(face => face.id === 'urban-block-5d560900');
  assert.equal(downtownBuilding.use, 'building');
  assert.ok(downtownBuilding.parcelCount > 0);
  assert.ok(downtownBuilding.area - downtownBuilding.parcelFootprintAreaM2 >= 6_000);
  assert.ok(downtownBuilding.plan.accessPoints.length >= 2);
  const downtownPark = targets.find(face => face.id === 'urban-block-0cc5127a');
  assert.equal(downtownPark.use, 'park');
  assert.ok(downtownPark.area - downtownPark.parcelFootprintAreaM2 >= 6_000);
  assert.ok(downtownPark.plan.accessPoints.length >= 2);

  assert.equal(planUrbanPublicAccessPaths({ ...downtownBuilding, parcelCount: 0 }, { parcels: BUILDING_PARCELS }).routes.length, 0,
    'an unoccupied face tagged as a building must not receive occupied-block paths');
  assert.equal(planUrbanPublicAccessPaths({
    ...downtownBuilding,
    area: downtownBuilding.parcelFootprintAreaM2 + 5_999,
  }, { parcels: BUILDING_PARCELS }).routes.length, 0,
  'small building residuals remain unchanged');
  assert.equal(planUrbanPublicAccessPaths({
    ...downtownBuilding,
    plan: { ...downtownBuilding.plan, accessPoints: [] },
  }, { parcels: BUILDING_PARCELS }).routes.length, 0,
  'building residuals without multiple sidewalk approaches remain unchanged');
  assert.equal(planUrbanPublicAccessPaths({
    ...downtownPark,
    area: 5_999,
  }, { parcels: BUILDING_PARCELS }).routes.length, 0,
  'small parks remain unchanged');
  assert.equal(planUrbanPublicAccessPaths({
    ...downtownPark,
    plan: { ...downtownPark.plan, accessPoints: [] },
  }, { parcels: BUILDING_PARCELS }).routes.length, 0,
  'parks without multiple sidewalk approaches remain unchanged');

  for (const face of targets) {
    const options = { parcels: BUILDING_PARCELS };
    const plan = planUrbanPublicAccessPaths(face, options);
    assert.deepEqual(plan, planUrbanPublicAccessPaths(face, options), `${face.id} path plan must be deterministic`);
    assert.ok(plan.routes.length >= 2, `${face.id} needs paths from multiple street approaches`);
    assert.ok(new Set(plan.routes.map(route => route.roadId)).size >= 2,
      `${face.id} paths must connect distinct sidewalk approaches`);
    assert.ok(plan.quads.length > 0, `${face.id} needs visible path geometry`);
    for (const route of plan.routes) {
      assert.ok(route.points.length >= 1, `${route.id} needs a clear link to an accessible plaza hub`);
      assert.deepEqual(route.points.at(-1), route.hub, `${route.id} must meet its accessible plaza hub`);
      const access = face.plan.accessPoints.find(candidate => candidate.roadId === route.roadId);
      assert.ok(access, `${route.id} must begin at a known street approach`);
      assert.ok(Math.min(...route.points.map(point => Math.hypot(point[0] - access.point[0], point[1] - access.point[1]))) <= 45,
        `${route.id} must stay near its sidewalk approach`);
    }

    const faceBounds = polygonBounds(face.polygon);
    const features = planUrbanBlockFurnishings([face], {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 56,
      pathPlansByFace: new Map([[face.id, plan]]),
    });
    const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)
      .map(parcel => ({ parcel, footprint: parcelFootprint(parcel) }))
      .filter(({ footprint }) => {
        const bounds = polygonBounds(footprint);
        return bounds.minX <= faceBounds.maxX && bounds.maxX >= faceBounds.minX
          && bounds.minZ <= faceBounds.maxZ && bounds.maxZ >= faceBounds.minZ;
      });
    for (const quad of plan.quads) {
      assert.ok(quad.every(point => point.every(Number.isFinite) && pointInPolygon(point, face.polygon)),
        `${face.id} path tiles must remain inside the road-bounded face`);
      for (const { parcel, footprint } of parcels) {
        assert.equal(polygonsOverlap(quad, footprint), false,
          `${parcel.id} building footprint remains clear of public paths`);
      }
      for (const segment of face.boundarySegments) for (const road of segment.roads) {
        for (let edge = 0; edge < quad.length; edge += 1) {
          assert.ok(segmentDistance(quad[edge], quad[(edge + 1) % quad.length], segment.a, segment.b)
            >= road.pavedWidthM / 2 + .15 - 1e-6,
          `${face.id} path surface clears the ${road.id} carriageway`);
        }
      }
    }
    const pathQuads = plan.quads.map(quad => ({ quad, bounds: polygonBounds(quad) }));
    for (const feature of features) {
      const clearanceFootprint = orientedRect([feature.position.x, feature.position.z],
        feature.width + .85, feature.depth + .85, feature.rotation);
      const clearanceBounds = polygonBounds(clearanceFootprint);
      for (const { quad: pathQuad, bounds } of pathQuads) {
        if (!boundsOverlap(clearanceBounds, bounds)) continue;
        assert.equal(polygonsOverlap(clearanceFootprint, pathQuad), false,
          `${feature.id} must leave the connected pedestrian path clear`);
      }
    }
  }
});

test('Downtown and Neon Mile A13 faces get connected, collision-clear interior garden paths', () => {
  const targets = URBAN_A13_LANDSCAPE_FACE_IDS.map(id => faces.find(face => face.id === id));
  assert.ok(targets.every(Boolean), 'all eight Downtown and Neon Mile review faces remain mapped');
  for (const face of targets) {
    const options = {
      parcels: BUILDING_PARCELS,
      interiorSpacing: face.regionId === 'neon-mile'
        ? NEON_MILE_A13_INTERIOR_PATH_SPACING : DOWNTOWN_A13_INTERIOR_PATH_SPACING,
      interiorPathWidth: DOWNTOWN_A13_INTERIOR_PATH_WIDTH,
    };
    const plan = planUrbanPublicAccessPaths(face, options);
    assert.deepEqual(plan, planUrbanPublicAccessPaths(face, options), `${face.id} interior paths remain deterministic`);
    assert.ok(plan.routes.length >= 2, `${face.id} retains multiple street access routes`);
    assert.ok(plan.networkSegments.length >= 10,
      `${face.id} needs a compact connected interior loop beyond its access-to-hub paths`);
    assert.ok(plan.landscapeSites.length >= 8,
      `${face.id} needs connected path cells for planted garden infill`);
    assert.ok(plan.quads.length <= 1_800,
      `${face.id} garden circulation must remain within the chunk-batched mesh budget`);

    const key = point => `${point[0].toFixed(2)}:${point[1].toFixed(2)}`;
    const neighbors = new Map();
    for (const segment of plan.networkSegments) {
      const first = key(segment.a), second = key(segment.b);
      neighbors.set(first, [...(neighbors.get(first) ?? []), second]);
      neighbors.set(second, [...(neighbors.get(second) ?? []), first]);
    }
    const unvisited = new Set(neighbors.keys()), accessHubs = new Set(plan.routes.map(route => key(route.hub)));
    while (unvisited.size) {
      const root = unvisited.values().next().value, component = new Set([root]), queue = [root];
      unvisited.delete(root);
      for (let head = 0; head < queue.length; head += 1) {
        for (const next of neighbors.get(queue[head]) ?? []) {
          if (component.has(next)) continue;
          component.add(next);
          unvisited.delete(next);
          queue.push(next);
        }
      }
      assert.ok([...accessHubs].some(hub => component.has(hub)),
        `${face.id} every separate garden network connects to a sidewalk hub`);
    }
    assert.ok(plan.networkSegments.length >= neighbors.size,
      `${face.id} path networks include loops in addition to connected street spurs`);

    const featurePlan = planUrbanBlockFurnishings([face], {
      parcels: BUILDING_PARCELS,
      roadEdges: ROAD_EDGES,
      groundHeightAt: worldElevation,
      includeOccupiedResiduals: true,
      maxFeaturesPerFace: 128,
      pathPlansByFace: new Map([[face.id, plan]]),
    });
    const landscapeCounts = ['landscapeBed', 'tree', 'flowerCluster']
      .map(kind => featurePlan.filter(feature => feature.kind === kind).length);
    assert.ok(landscapeCounts.reduce((sum, count) => sum + count, 0) >= 8
        && landscapeCounts.filter(count => count > 0).length >= 2,
    `${face.id} needs layered planting across its accessible garden spaces`);
    const faceBounds = polygonBounds(face.polygon);
    const parcels = BUILDING_PARCELS.filter(parcel => parcel.hub === face.regionId)
      .map(parcel => ({ parcel, footprint: parcelFootprint(parcel) }))
      .filter(({ footprint }) => {
        const bounds = polygonBounds(footprint);
        return bounds.minX <= faceBounds.maxX && bounds.maxX >= faceBounds.minX
          && bounds.minZ <= faceBounds.maxZ && bounds.maxZ >= faceBounds.minZ;
      });
    for (const quad of plan.quads) {
      const winding = quad.reduce((area, [x, z], index) => {
        const [nextX, nextZ] = quad[(index + 1) % quad.length];
        return area + x * nextZ - nextX * z;
      }, 0);
      assert.ok(winding > 0,
        `${face.id} path geometry keeps upward-facing winding after world-to-legacy Z reflection`);
      assert.ok(quad.every(point => point.every(Number.isFinite) && pointInPolygon(point, face.polygon)),
        `${face.id} interior path quads stay in their road-bounded public face`);
      for (const { parcel, footprint } of parcels) assert.equal(polygonsOverlap(quad, footprint), false,
        `${parcel.id} remains clear of ${face.id} interior paths`);
    }
    const pathQuads = plan.quads.map(quad => ({ quad, bounds: polygonBounds(quad) }));
    for (const feature of featurePlan) {
      const clearanceFootprint = orientedRect([feature.position.x, feature.position.z],
        feature.width + .85, feature.depth + .85, feature.rotation);
      const clearanceBounds = polygonBounds(clearanceFootprint);
      for (const { quad: pathQuad, bounds } of pathQuads) {
        if (!boundsOverlap(clearanceBounds, bounds)) continue;
        assert.equal(polygonsOverlap(clearanceFootprint, pathQuad), false,
          `${feature.id} leaves the interior public path network clear`);
      }
    }
  }
});

test('invalid or unaligned public faces do not produce an overlay surface', () => {
  assert.throws(() => planUrbanPublicSurfaceTiles(null), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles({ ...marqueeSquare, boundarySegments: [] }), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles({ ...marqueeSquare, polygon: [] }), TypeError);
  assert.throws(() => planUrbanPublicSurfaceTiles(marqueeSquare, { parcels: [{ hub: 'neon-mile', center: [0], width: 10, depth: 8 }] }), TypeError);
});
