import test from 'node:test';
import assert from 'node:assert/strict';
import { planUrbanBlockFurnishings } from '../src/world/urban-block-furnishings.mjs';
import { extractUrbanBlockFaces } from '../src/world/urban-block-faces.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous], b = polygon[index];
    if ((a[1] > point[1]) !== (b[1] > point[1])
        && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function orientedRect(center, width, depth, rotation = 0) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center[0] + cosine * x - sine * z, center[1] + sine * x + cosine * z];
  });
}

function segmentDistance(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const crosses = orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
  if (crosses) return 0;
  const pointDistance = (p, x, y) => {
    const dx = y[0] - x[0], dz = y[1] - x[1];
    const t = Math.max(0, Math.min(1, ((p[0] - x[0]) * dx + (p[1] - x[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p[0] - x[0] - t * dx, p[1] - x[1] - t * dz);
  };
  return Math.min(pointDistance(a, c, d), pointDistance(b, c, d), pointDistance(c, a, b), pointDistance(d, a, b));
}

const concaveFace = {
  id: 'synthetic-concave-park',
  regionId: 'neon-mile',
  program: 'park',
  use: 'park',
  area: 1_258,
  centroid: [9, 22.5],
  polygon: [[0, 0], [50, 0], [50, 14], [18, 14], [18, 45], [0, 45]],
  parcelCount: 0,
  boundarySegments: [],
  plan: { accessPoints: [] },
};

test('actual extracted public faces receive deterministic bounded world-space features', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const options = { parcels: BUILDING_PARCELS, groundHeightAt: (x, z) => (x + z) / 10_000 };
  const features = planUrbanBlockFurnishings(faces, options);
  assert.ok(features.length > 0, 'unoccupied public faces should receive some furnishings');
  assert.deepEqual(features, planUrbanBlockFurnishings(faces, options));
  assert.equal(new Set(features.map(feature => feature.id)).size, features.length);
  for (const feature of features) {
    const face = faces.find(candidate => candidate.id === feature.id.split(':furnishing:')[0]);
    assert.ok(face && face.parcelCount === 0);
    assert.ok(['park', 'civic-plaza', 'forecourt'].includes(face.program)
      || (face.program === 'vacant-land' && face.id === 'urban-block-91ea5533'));
    assert.ok(Number.isInteger(feature.seed) && feature.seed >= 0);
    assert.deepEqual(feature.position, {
      x: feature.footprint.reduce((sum, point) => sum + point[0], 0) / 4,
      y: (feature.position.x + feature.position.z) / 10_000,
      z: feature.footprint.reduce((sum, point) => sum + point[1], 0) / 4,
    });
    assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)), `${feature.id} footprint must fit its block`);
    for (const segment of face.boundarySegments) for (const road of segment.roads) {
      for (let edge = 0; edge < feature.footprint.length; edge += 1) {
        assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], segment.a, segment.b)
          >= road.pavedWidthM / 2 + .25 - 1e-8, `${feature.id} must clear shared road pavement`);
      }
    }
  }
  const countByFace = new Map();
  for (const feature of features) {
    const id = feature.id.split(':furnishing:')[0];
    countByFace.set(id, (countByFace.get(id) ?? 0) + 1);
  }
  assert.ok([...countByFace.values()].every(count => count <= 10), 'per-face counts remain bounded');
});

test('vacant hardscape only receives detail where a full lamp footprint clears roads and access', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS });
  const targets = ['urban-block-91ea5533', 'urban-block-cbf89bc4'].map(id => faces.find(face => face.id === id));
  assert.ok(targets.every(Boolean));
  assert.deepEqual(targets.map(face => face.program), ['vacant-land', 'vacant-land'],
    'furnishing details must not relabel vacant land as a civic program');
  assert.deepEqual(targets.map(face => face.area), [1281.7823499998776, 1037.1531499999692]);

  const features = planUrbanBlockFurnishings(targets, { parcels: BUILDING_PARCELS });
  assert.equal(features.length, 1, 'only the face with a collision-free full-size lamp is detailed');
  const feature = features[0], face = targets[0];
  assert.equal(feature.kind, 'lamp');
  assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)));
  for (const segment of face.boundarySegments) for (const road of segment.roads) {
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], segment.a, segment.b)
        >= road.pavedWidthM / 2 + .25 - 1e-8, 'lamp clears the full road pavement buffer');
    }
  }
  for (const access of face.plan.accessPoints) {
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], access.point, face.centroid)
        >= 1.15 - 1e-8, 'the full public access walk and buffer remain clear');
    }
  }
  assert.deepEqual(planUrbanBlockFurnishings([targets[1]], { parcels: BUILDING_PARCELS }), [],
    'the smaller face remains empty when its road buffers leave no safe furnishing pocket');
});

test('concave faces keep complete feature footprints inside and occupied faces are skipped', () => {
  const features = planUrbanBlockFurnishings([concaveFace]);
  assert.ok(features.length > 0, 'a concave public face with a usable interior should receive detail');
  for (const feature of features) {
    assert.ok(feature.footprint.every(point => pointInPolygon(point, concaveFace.polygon)));
    assert.ok(!feature.footprint.some(([x, z]) => x > 18 && z > 14), 'no footprint may enter the concave notch');
  }
  assert.deepEqual(planUrbanBlockFurnishings([{ ...concaveFace, parcelCount: 1 }]), [],
    'occupied faces get no furnishings');
  assert.deepEqual(planUrbanBlockFurnishings([concaveFace], { excludedFaceIds: [concaveFace.id] }), [],
    'faces with an already-authored landscape plan can be excluded to prevent duplicate furnishings');
});

test('features avoid existing oriented parcel footprints and access walks', () => {
  const face = {
    ...concaveFace,
    id: 'synthetic-access-plaza',
    regionId: 'downtown',
    program: 'civic-plaza',
    use: 'civic',
    area: 2_500,
    centroid: [25, 7],
    polygon: [[0, 0], [50, 0], [50, 30], [0, 30]],
    plan: { accessPoints: [{ point: [5, 15] }] },
  };
  const parcel = { hub: 'downtown', center: [25, 7], width: 7, depth: 5, rotation: .4 };
  const features = planUrbanBlockFurnishings([face], { parcels: [parcel] });
  assert.ok(features.length > 0);
  const parcelFootprint = orientedRect(parcel.center, parcel.width, parcel.depth, parcel.rotation);
  for (const feature of features) {
    assert.ok(!feature.footprint.some(point => pointInPolygon(point, parcelFootprint)));
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length], [5, 15], face.centroid)
        >= 1.15 - 1e-8, 'the 1.6 m access walk and its buffer remain clear');
    }
  }
});

test('planner validates its bounded inputs', () => {
  assert.throws(() => planUrbanBlockFurnishings(null), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { maxFeaturesPerFace: 33 }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([], { excludedFaceIds: [null] }), TypeError);
  assert.throws(() => planUrbanBlockFurnishings([{}]), TypeError);
});
