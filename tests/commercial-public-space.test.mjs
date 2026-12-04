import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_PARCELS, parcelIntersectsRoads } from '../src/world/buildings.mjs';
import { createNeonMileForecourt } from '../src/world/storefront-planters.mjs';
import { createCommercialPublicSpacePlan } from '../src/world/commercial-public-space.mjs';
import { blocksWalking } from '../src/world/building-collision.mjs';
import { renderedLocalOffsetToWorld } from '../src/world/map-geometry.mjs';

const KITS = ['art-deco', 'midrise-commercial', 'office-tower'];

function urbanParcels() {
  return BUILDING_PARCELS.filter(parcel => ['downtown', 'neon-mile'].includes(parcel.hub)
    && KITS.includes(parcel.kit));
}

test('commercial frontage plans are deterministic, chunk-ready, and immutable', () => {
  const parcels = urbanParcels();
  assert.ok(parcels.length > 300);
  const planned = parcels.map(parcel => [parcel, createCommercialPublicSpacePlan(parcel)])
    .filter(([, plan]) => plan);
  assert.ok(planned.length > 50, 'eligible urban parcels should receive varied public-space plans');
  assert.ok(planned.some(([parcel]) => parcel.hub === 'downtown'));
  assert.ok(planned.some(([parcel]) => parcel.hub === 'neon-mile'));
  assert.ok(new Set(planned.map(([, plan]) => plan.variant)).size >= 3);

  for (const [parcel, plan] of planned) {
    assert.deepEqual(plan, createCommercialPublicSpacePlan(parcel));
    assert.equal(plan.parcelId, parcel.id);
    assert.deepEqual(plan.center, parcel.center);
    assert.equal(plan.rotation, parcel.rotation);
    for (const field of ['outline', 'boundarySegments', 'paths', 'beds', 'trees', 'benches', 'lamps', 'gates', 'colliders']) {
      assert.ok(Array.isArray(plan[field]), `${field} is part of the courtyard renderer contract`);
      assert.ok(Object.isFrozen(plan[field]), `${field} must be immutable`);
    }
    assert.ok(Object.isFrozen(plan) && Object.isFrozen(plan.bounds) && Object.isFrozen(plan.plaza));
    assert.equal(plan.paths.length, 1);
    assert.equal(plan.paths[0].width, 1.6);
    assert.deepEqual(plan.paths[0].points[0], [0, parcel.depth / 2]);
    assert.deepEqual(plan.paths[0].points[1], [0, parcel.depth / 2 + 3.2]);
    assert.equal(plan.beds.length, 1);
    assert.equal(plan.benches.length, 1);
    assert.ok(plan.boundarySegments.length >= 4);
    assert.equal(plan.fountain, undefined, 'ordinary frontage courts do not add a fountain');
  }
});

test('commercial courts with any road-facing obstruction are omitted as a whole', () => {
  let retained = 0;
  for (const parcel of urbanParcels()) {
    const plan = createCommercialPublicSpacePlan(parcel);
    if (!plan) continue;
    retained += 1;
    for (const feature of plan.colliders) {
      const offset = renderedLocalOffsetToWorld(parcel.rotation, feature.x, feature.z);
      const center = [parcel.center[0] + offset.x, parcel.center[1] + offset.z];
      assert.equal(parcelIntersectsRoads({
        center,
        width: feature.width,
        depth: feature.depth,
        rotation: parcel.rotation - (feature.yaw ?? 0),
      }, undefined, .5), false, `${feature.id} must remain clear of every paved road`);
    }
  }
  assert.ok(retained > 50, 'road clearance should preserve most planned urban frontage courts');
});

test('plans stay in the setback, clear storefront entries and sidewalk, and do not cover lots uniformly', () => {
  for (const parcel of urbanParcels()) {
    const plan = createCommercialPublicSpacePlan(parcel);
    if (!plan) continue;
    const front = parcel.depth / 2;
    const sidewalkEdge = front + plan.depth;
    const featureLimit = sidewalkEdge - plan.bounds.sidewalkClearance;
    const halfWidth = plan.width / 2;
    const pathHalf = plan.bounds.entryPathWidth / 2;
    const bed = plan.beds[0];
    const bedHalfWidth = bed.width / 2;
    assert.ok(Math.abs(bed.x) - bedHalfWidth >= pathHalf + 0.2,
      `${parcel.id} must keep the planted bed clear of the central entry route`);
    assert.ok(bed.z - bed.depth / 2 >= front);
    assert.ok(bed.z + bed.depth / 2 <= featureLimit);
    assert.ok(Math.abs(bed.x) + bedHalfWidth <= halfWidth);
    assert.ok(plan.plaza.z - plan.plaza.radius >= front);
    assert.ok(plan.plaza.z + plan.plaza.radius <= featureLimit,
      `${parcel.id} court must stop before the sidewalk clearance strip`);
    assert.ok(Math.abs(plan.plaza.x) - plan.plaza.radius >= pathHalf + 0.2,
      `${parcel.id} court must not pinch the storefront path`);
    assert.ok(plan.paths[0].points[1][1] === sidewalkEdge,
      'the only feature that crosses the sidewalk-clearance strip is the clear entry path');
    const pathLength = Math.hypot(
      plan.paths[0].points[1][0] - plan.paths[0].points[0][0],
      plan.paths[0].points[1][1] - plan.paths[0].points[0][1],
    );
    const pavedArea = Math.PI * plan.plaza.radius ** 2 + plan.paths[0].width * pathLength;
    assert.ok(pavedArea < plan.width * plan.depth * 0.4,
      `${parcel.id} should retain planted/open frontage instead of uniformly paving the setback`);
  }
});

test('Neon Mile plans yield to existing forecourts and ineligible parcels are omitted', () => {
  let forecourtCount = 0;
  let plannedNeonCount = 0;
  for (const parcel of urbanParcels().filter(item => item.hub === 'neon-mile')) {
    const forecourt = createNeonMileForecourt(parcel);
    const plan = createCommercialPublicSpacePlan(parcel);
    if (forecourt) {
      forecourtCount += 1;
      assert.equal(plan, null, `${parcel.id} already has a Neon Mile stone court`);
    } else if (plan) {
      plannedNeonCount += 1;
    }
  }
  assert.ok(forecourtCount > 50);
  assert.ok(plannedNeonCount > 10);
  assert.equal(createCommercialPublicSpacePlan({ hub: 'westbrook', kit: 'art-deco' }), null);
  assert.equal(createCommercialPublicSpacePlan({ hub: 'downtown', kit: 'apartment' }), null);
  assert.throws(() => createCommercialPublicSpacePlan({
    id: 'bad-parcel', hub: 'downtown', kit: 'office-tower', center: [0, 0],
    width: 0, depth: 16, rotation: 0,
  }), RangeError);
});

test('seeded selection changes while parcel identity remains stable', () => {
  const parcel = urbanParcels().find(item => item.hub === 'downtown'
    && ['office-tower', 'midrise-commercial', 'art-deco'].includes(item.kit)
    && createCommercialPublicSpacePlan(item, 17)
    && createCommercialPublicSpacePlan(item, 18));
  const first = createCommercialPublicSpacePlan(parcel, 17);
  const repeat = createCommercialPublicSpacePlan(parcel, 17);
  const otherSeed = createCommercialPublicSpacePlan(parcel, 18);
  assert.deepEqual(first, repeat);
  assert.equal(first.id, otherSeed.id);
  assert.notDeepEqual(first, otherSeed);
});

test('bike-rack collider follows its thin visible profile and leaves the approach clear', () => {
  const plan = urbanParcels().flatMap(parcel => [17, 18, 19, 20, 21, 22, 23, 24]
    .map(seed => createCommercialPublicSpacePlan(parcel, seed)))
    .find(item => item?.furnishing.kind === 'bike-rack');
  assert.ok(plan, 'a deterministic bike-rack frontage variant is available');
  const collider = plan.colliders.find(item => item.id.endsWith('-public-furnishing'));
  assert.ok(collider);
  assert.ok(collider.width >= 0.81 && collider.width <= 0.95,
    'collider covers the 0.81 m rendered rack width with a small tolerance');
  assert.ok(collider.depth >= 0.09 && collider.depth <= 0.15,
    'collider stays close to the 0.09 m rendered rack thickness');
  assert.ok(collider.height >= 0.405 && collider.height <= 0.5,
    'collider covers the rendered rack height without an oversized invisible wall');

  const yaw = plan.rotation + (collider.yaw || 0);
  const cos = Math.cos(plan.rotation), sin = Math.sin(plan.rotation);
  const centerX = plan.center[0] + cos * collider.x + sin * collider.z;
  const centerZ = plan.center[1] - sin * collider.x + cos * collider.z;
  const sideDistance = collider.depth / 2 + 0.1 + 0.08;
  const pointX = centerX + Math.sin(yaw) * sideDistance;
  const pointZ = centerZ + Math.cos(yaw) * sideDistance;
  const renderedBounds = {
    x: centerX, z: centerZ, width: collider.width, depth: collider.depth,
    rotation: yaw, y: 0, h: collider.height,
  };
  assert.equal(blocksWalking(renderedBounds, pointX, pointZ, 0.1), false,
    'a pedestrian can pass 8 cm beyond the visible rack plus actor radius');
});
