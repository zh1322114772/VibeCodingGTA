import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { planPortYardDetails } from '../src/world/port-yard-details.mjs';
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

function rect(center, width, depth, rotation = 0) {
  const cosine = Math.cos(rotation), sine = Math.sin(rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
    const x = sx * width / 2, z = sz * depth / 2;
    return [center[0] + cosine * x - sine * z, center[1] + sine * x + cosine * z];
  });
}

function orient(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
function onSegment(p, a, b) {
  return Math.abs(orient(a, b, p)) < 1e-7 && p[0] >= Math.min(a[0], b[0]) - 1e-7 && p[0] <= Math.max(a[0], b[0]) + 1e-7
    && p[1] >= Math.min(a[1], b[1]) - 1e-7 && p[1] <= Math.max(a[1], b[1]) + 1e-7;
}
function segmentsIntersect(a, b, c, d) {
  const first = orient(a, b, c), second = orient(a, b, d), third = orient(c, d, a), fourth = orient(c, d, b);
  return first * second < 0 && third * fourth < 0
    || onSegment(c, a, b) || onSegment(d, a, b) || onSegment(a, c, d) || onSegment(b, c, d);
}
function polygonsOverlap(a, b) {
  for (let i = 0; i < a.length; i += 1) for (let j = 0; j < b.length; j += 1) {
    if (segmentsIntersect(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])) return true;
  }
  return pointInPolygon(a[0], b) || pointInPolygon(b[0], a);
}
function pointSegmentDistance(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}
function segmentDistance(a, b, c, d) {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d), pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}
function parcelFootprint(parcel) { return rect(parcel.center, parcel.width, parcel.depth, parcel.rotation ?? 0); }

function assertFootprintInside(feature, face) {
  assert.ok(feature.footprint.every(point => pointInPolygon(point, face.polygon)), `${feature.id} corners should fit its yard`);
  for (let edge = 0; edge < feature.footprint.length; edge += 1) {
    const a = feature.footprint[edge], b = feature.footprint[(edge + 1) % feature.footprint.length];
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5);
    for (let step = 1; step < steps; step += 1) {
      const t = step / steps;
      assert.ok(pointInPolygon([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], face.polygon),
        `${feature.id} edges should stay inside its yard`);
    }
  }
}

function assertClearances(feature, face, parcels) {
  const expanded = rect([feature.position.x, feature.position.z], feature.widthM + .8, feature.depthM + .8, feature.rotation);
  for (const parcel of parcels) {
    if (parcel.hub !== face.regionId) continue;
    assert.ok(!polygonsOverlap(expanded, parcelFootprint(parcel)), `${feature.id} must clear parcel ${parcel.id ?? 'footprint'}`);
  }
  for (const boundary of face.boundarySegments ?? []) for (const road of boundary.roads ?? []) {
    for (let edge = 0; edge < expanded.length; edge += 1) {
      assert.ok(segmentDistance(expanded[edge], expanded[(edge + 1) % expanded.length], boundary.a, boundary.b)
        >= road.pavedWidthM / 2 + .6 - 1e-8, `${feature.id} should clear road ${road.id}`);
    }
  }
  for (const access of face.plan?.accessPoints ?? []) for (let edge = 0; edge < expanded.length; edge += 1) {
    assert.ok(segmentDistance(expanded[edge], expanded[(edge + 1) % expanded.length], access.point, face.centroid)
      >= 3.25 + .4 - 1e-8, `${feature.id} should leave a service lane to access ${access.roadId}`);
  }
}

const concaveYard = {
  id: 'synthetic-port-yard-concave',
  regionId: 'port-azure',
  program: 'service-yard',
  use: 'service',
  area: 5_100,
  centroid: [15, 50],
  polygon: [[0, 0], [100, 0], [100, 30], [30, 30], [30, 100], [0, 100]],
  parcelCount: 1,
  boundarySegments: [],
  plan: { accessPoints: [{ roadId: 'yard-gate', point: [5, 75] }] },
};

test('production Port Azure faces get deterministic container rows and service features', () => {
  const faces = extractUrbanBlockFaces(ROAD_EDGES, { parcels: BUILDING_PARCELS })
    .filter(face => face.regionId === 'port-azure' && face.program === 'service-yard');
  const options = { parcels: BUILDING_PARCELS, groundHeightAt: (x, z) => (x - z) / 20_000 };
  const planned = planPortYardDetails(faces, options);
  assert.ok(planned.length > 0);
  assert.deepEqual(planned, planPortYardDetails(faces, options));
  assert.equal(planned.length, 212);
  assert.equal(
    createHash('sha256').update(JSON.stringify(planned)).digest('hex'),
    '26de28005fb952a49d0b570a28467e125e6cb2f415b22b53d51a661fb47a18cd',
    'AABB prefilters and incremental container counts must preserve the canonical planned output',
  );
  assert.equal(new Set(planned.map(item => item.id)).size, planned.length);
  assert.ok(planned.some(item => item.kind === 'containerStack'));
  assert.ok(planned.some(item => item.kind !== 'containerStack'), 'some yards should receive a loading or crane feature');
  const countByFace = new Map();
  for (const feature of planned) {
    const face = faces.find(candidate => feature.id.startsWith(`${candidate.id}:yard:`));
    assert.ok(face);
    assert.equal(feature.position.y, (feature.position.x - feature.position.z) / 20_000);
    assert.ok(Number.isInteger(feature.seed));
    assertFootprintInside(feature, face);
    assertClearances(feature, face, BUILDING_PARCELS.filter(parcel => parcel.hub === 'port-azure'));
    countByFace.set(face.id, (countByFace.get(face.id) ?? 0) + 1);
    if (feature.kind === 'containerStack') {
      assert.ok([6.06, 12.19].includes(feature.containerLengthM));
      assert.equal(feature.containerWidthM, 2.44);
      assert.equal(feature.containerHeightM, 2.59);
      assert.ok(feature.stackCount >= 1 && feature.stackCount <= 3);
      assert.equal(feature.heightM, feature.stackCount * feature.containerHeightM);
      assert.match(feature.paintColor, /^#[0-9a-f]{6}$/i);
      assert.ok(feature.wear >= 0 && feature.wear <= .25);
    }
  }
  assert.ok([...countByFace.values()].every(count => count <= 35));
});

test('concave occupied service yards pack only safe footprints and honor access lanes', () => {
  const parcel = { id: 'existing-shed', hub: 'port-azure', center: [18, 18], width: 14, depth: 12, rotation: .25 };
  const features = planPortYardDetails([concaveYard], { parcels: [parcel] });
  assert.ok(features.length > 0, 'an occupied yard may still use its clear remaining area');
  const parcelShape = parcelFootprint(parcel);
  for (const feature of features) {
    assertFootprintInside(feature, concaveYard);
    assert.ok(!polygonsOverlap(rect([feature.position.x, feature.position.z], feature.widthM + .8, feature.depthM + .8, feature.rotation), parcelShape));
    assert.ok(!feature.footprint.some(([x, z]) => x > 30 && z > 30), 'no detail may enter the concave notch');
    for (let edge = 0; edge < feature.footprint.length; edge += 1) {
      assert.ok(segmentDistance(feature.footprint[edge], feature.footprint[(edge + 1) % feature.footprint.length],
        [5, 75], concaveYard.centroid) >= 3.25 + (feature.kind === 'containerStack' ? .4 : .35) - 1e-8);
    }
  }
});

test('yard planner ignores other districts and validates limits', () => {
  assert.deepEqual(planPortYardDetails([{ ...concaveYard, regionId: 'downtown' }]), []);
  assert.deepEqual(planPortYardDetails([concaveYard], { maxContainersPerFace: 0 }), []);
  assert.throws(() => planPortYardDetails(null), TypeError);
  assert.throws(() => planPortYardDetails([], { maxContainersPerFace: 97 }), TypeError);
});
