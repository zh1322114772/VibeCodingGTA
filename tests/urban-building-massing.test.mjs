import test from 'node:test';
import { BUILDING_PARCELS } from '../src/world/buildings.mjs';
import assert from 'node:assert/strict';
import {
  urbanBuildingDimensionsAt,
  urbanBuildingShellGeometryData,
  urbanBuildingProfile,
  urbanBuildingShellTriangles,
  urbanBuildingVariantForParcel,
} from '../src/world/urban-building-massing.mjs';

const CITY_KITS = ['office-tower', 'art-deco', 'midrise-commercial', 'apartment'];

test('core city kits use distinct, deterministic stepped massing profiles', () => {
  const signatures = new Set();
  for (const kit of CITY_KITS) {
    const profile = urbanBuildingProfile(kit);
    assert.ok(profile.length >= 3);
    assert.deepEqual(profile, urbanBuildingProfile(kit));
    assert.equal(profile[0].start, 0);
    assert.equal(profile.at(-1).end, 1);
    for (let index = 1; index < profile.length; index += 1) {
      assert.equal(profile[index - 1].end, profile[index].start);
      assert.ok(profile[index].width > 0 && profile[index].width <= 1);
      assert.ok(profile[index].depth > 0 && profile[index].depth <= 1);
    }
    assert.equal(urbanBuildingDimensionsAt(kit, 0).width, 1);
    assert.ok(urbanBuildingDimensionsAt(kit, .999).width < 1);
    const triangles = urbanBuildingShellTriangles(kit);
    const geometry = urbanBuildingShellGeometryData(kit);
    assert.deepEqual(triangles, urbanBuildingShellTriangles(kit));
    assert.deepEqual(geometry.positions, triangles);
    assert.equal(geometry.uvs.length, triangles.length / 3 * 2);
    assert.ok(geometry.uvs.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    assert.ok(triangles.length >= 72 && triangles.length % 9 === 0);
    assert.ok(triangles.every(Number.isFinite));
    for (let index = 0; index < triangles.length; index += 3) {
      const [x, y, z] = triangles.slice(index, index + 3);
      assert.ok(Math.abs(x) <= .5 && Math.abs(z) <= .5);
      assert.ok(y >= -.5 && y <= .5);
    }
    for (let index = 0; index < triangles.length; index += 9) {
      const a = triangles.slice(index, index + 3);
      const b = triangles.slice(index + 3, index + 6);
      const c = triangles.slice(index + 6, index + 9);
      const u = b.map((value, axis) => value - a[axis]);
      const v = c.map((value, axis) => value - a[axis]);
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      assert.ok(Math.hypot(...normal) > 1e-8, `${kit} must not contain degenerate faces`);
      if (Math.abs(normal[1]) <= 1e-8) assert.ok(normal[0] * (a[0] + b[0] + c[0]) + normal[2] * (a[2] + b[2] + c[2]) > 0,
        `${kit} facade faces point outwards`);
      const uv = geometry.uvs.slice(index / 3 * 2, index / 3 * 2 + 6);
      const uvArea = Math.abs((uv[2] - uv[0]) * (uv[5] - uv[1]) - (uv[3] - uv[1]) * (uv[4] - uv[0]));
      assert.ok(uvArea > 1e-10, `${kit} shell faces need non-degenerate texture coordinates`);
    }
    signatures.add(profile.map(section => `${section.width}:${section.depth}`).join('|'));
  }
  assert.equal(signatures.size, CITY_KITS.length);
});

test('each core kit exposes four distinct stable silhouettes', () => {
  for (const kit of CITY_KITS) {
    const profiles = [0, 1, 2, 3].map(variant => urbanBuildingProfile(kit, variant));
    const signatures = profiles.map(profile => profile.map(section => `${section.start}:${section.end}:${section.width}:${section.depth}`).join('|'));
    assert.equal(new Set(signatures).size, 4, `${kit} needs four visibly distinct profiles`);
  }
  const id = 'parcel-v2-local-neon-mile-test-17';
  assert.equal(urbanBuildingVariantForParcel(id), urbanBuildingVariantForParcel(id));
  assert.equal(urbanBuildingVariantForParcel({ id }), urbanBuildingVariantForParcel({ id }));
  assert.ok([0, 1, 2, 3].includes(urbanBuildingVariantForParcel(id)));
  assert.equal(urbanBuildingVariantForParcel({}), 0);
  assert.equal(urbanBuildingVariantForParcel({ id, kit: 'industrial' }), 0);
});

test('urban frontage neighbors alternate silhouettes by road station', () => {
  for (const roadId of ['downtown-main-avenue', 'neon-mile-loop-road']) {
    for (const side of [-1, 1]) {
      const first = { id: `parcel-v2-${roadId}-21-${side}`, kit: 'office-tower' };
      const next = { id: `parcel-v2-${roadId}-22-${side}`, kit: 'office-tower' };
      const firstVariant = urbanBuildingVariantForParcel(first);
      const nextVariant = urbanBuildingVariantForParcel(next);
      assert.notEqual(firstVariant, nextVariant,
        `${roadId} side ${side} neighboring frontage slots should differ`);
      assert.equal(urbanBuildingVariantForParcel(first), firstVariant);
      assert.equal(urbanBuildingVariantForParcel(next), nextVariant);
    }
  }

  const withStation = station => urbanBuildingVariantForParcel({
    id: `parcel-v2-explicit-road-${station}-1`,
    kit: 'art-deco',
    roadId: 'explicit-road',
    frontageStation: station,
    frontageSide: 1,
  });
  assert.notEqual(withStation(8), withStation(9));
  assert.equal(withStation(8), withStation(8));
});

test('generated Downtown and Neon Mile same-kit frontage neighbors do not repeat silhouettes', () => {
  const frontages = new Map();
  const idPattern = /^parcel-v2-(.+)-([0-9]+)-(-?1)$/;
  for (const parcel of BUILDING_PARCELS) {
    if (!['downtown', 'neon-mile'].includes(parcel.hub)) continue;
    const match = idPattern.exec(parcel.id);
    if (!match) continue;
    const frontageKey = `${match[1]}:${match[3]}`;
    const slots = frontages.get(frontageKey) ?? new Map();
    slots.set(Number(match[2]), parcel);
    frontages.set(frontageKey, slots);
  }

  let adjacentSameKitPairs = 0;
  for (const slots of frontages.values()) for (const [station, parcel] of slots) {
    const neighbor = slots.get(station + 1);
    if (!neighbor || neighbor.kit !== parcel.kit) continue;
    adjacentSameKitPairs += 1;
    assert.notEqual(urbanBuildingVariantForParcel(parcel), urbanBuildingVariantForParcel(neighbor),
      `${parcel.id} and ${neighbor.id} share a road frontage, side and kit`);
  }
  assert.ok(adjacentSameKitPairs >= 100,
    `the generated Downtown/Neon frontage sample should cover enough adjacent buildings (got ${adjacentSameKitPairs})`);
});

test('core city kits include slab, tower, podium, and compact block silhouettes', () => {
  const officeSlab = urbanBuildingProfile('office-tower', 1)[1];
  const officeTowerTop = urbanBuildingProfile('office-tower', 2).at(-2);
  const artDecoPodium = urbanBuildingProfile('art-deco', 3)[0];
  const lowCommercial = urbanBuildingProfile('midrise-commercial', 0);
  const apartmentSlab = urbanBuildingProfile('apartment', 0)[1];
  const apartmentCompact = urbanBuildingProfile('apartment', 3).at(-2);

  assert.ok(officeSlab.width / officeSlab.depth >= 1.8,
    'an office tower profile should read as a broad boulevard slab');
  assert.ok(officeTowerTop.width <= .3 && officeTowerTop.depth <= .36,
    'another office profile should taper to a slender skyline tower');
  assert.ok(artDecoPodium.end >= .28,
    'Art Deco variants should retain a visible street-scale podium before stepping upward');
  assert.ok(lowCommercial[0].end >= .3,
    'mid-rise commercial should include a low, broad street-wall form');
  assert.ok(apartmentSlab.width / apartmentSlab.depth >= 2.2,
    'apartment profiles should include elongated slab housing');
  assert.ok(apartmentCompact.width <= .4 && apartmentCompact.depth <= .4,
    'apartment profiles should also include compact stepped blocks');
});

test('urban parcels distribute across profiles with meaningful occupied-mass variation', () => {
  const hubs = ['downtown', 'neon-mile', 'port-azure'];
  for (const hub of hubs) for (const kit of CITY_KITS) {
    const counts = [0, 0, 0, 0];
    for (let index = 0; index < 400; index += 1) {
      const parcel = { id: `parcel-v2-${hub}-massing-sample-${index}`, kit };
      const variant = urbanBuildingVariantForParcel(parcel);
      counts[variant] += 1;
      assert.equal(urbanBuildingVariantForParcel({ id: parcel.id, kit }), variant);
    }
    assert.ok(counts.every(count => count >= 60 && count <= 140),
      `${hub} ${kit} should use every silhouette across a 400-parcel sample: ${counts}`);

    // Compare the integrated visible shell area (normalized by parcel area and
    // height), not just the existence of different profile arrays.
    const occupiedMass = [0, 1, 2, 3].map(variant =>
      urbanBuildingProfile(kit, variant).reduce((total, section) =>
        total + (section.end - section.start) * section.width * section.depth, 0));
    assert.ok(Math.max(...occupiedMass) - Math.min(...occupiedMass) >= .12,
      `${kit} variants should produce a visible massing range: ${occupiedMass}`);
  }
});

test('every profile variant has valid stepped tiers, shell bounds, UVs and normals', () => {
  for (const kit of CITY_KITS) for (let variant = 0; variant < 4; variant += 1) {
    const profile = urbanBuildingProfile(kit, variant);
    assert.equal(profile[0].start, 0);
    assert.equal(profile.at(-1).end, 1);
    for (let index = 0; index < profile.length; index += 1) {
      const section = profile[index];
      assert.ok([section.start, section.end, section.width, section.depth].every(Number.isFinite));
      assert.ok(section.width > 0 && section.width <= 1 && section.depth > 0 && section.depth <= 1);
      if (index) {
        const previous = profile[index - 1];
        assert.equal(previous.end, section.start);
        assert.equal(section.width > previous.width, section.depth > previous.depth,
          `${kit} variant ${variant} tier transitions should stay nested in both axes`);
      }
    }
    const { positions, uvs } = urbanBuildingShellGeometryData(kit, variant);
    assert.deepEqual(positions, urbanBuildingShellTriangles(kit, variant));
    assert.equal(uvs.length, positions.length / 3 * 2);
    assert.ok(uvs.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    for (let index = 0; index < positions.length; index += 9) {
      const a = positions.slice(index, index + 3), b = positions.slice(index + 3, index + 6), c = positions.slice(index + 6, index + 9);
      const u = b.map((value, axis) => value - a[axis]), v = c.map((value, axis) => value - a[axis]);
      const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
      assert.ok(Math.hypot(...normal) > 1e-8, `${kit} variant ${variant} has a degenerate face`);
      if (Math.abs(normal[1]) > 1e-8) {
        if (normal[1] < 0) {
          const soffit = profile.slice(1).some((section, sectionIndex) => {
            const previous = profile[sectionIndex];
            return section.width > previous.width && section.depth > previous.depth &&
              Math.abs(a[1] - (previous.end - .5)) < 1e-8;
          });
          assert.ok(soffit, `${kit} variant ${variant} has an unexpected downward-facing surface`);
        }
      } else assert.ok(normal[0] * (a[0] + b[0] + c[0]) + normal[2] * (a[2] + b[2] + c[2]) > 0);
      const faceUVs = uvs.slice(index / 3 * 2, index / 3 * 2 + 6);
      const uvArea = Math.abs((faceUVs[2] - faceUVs[0]) * (faceUVs[5] - faceUVs[1]) - (faceUVs[3] - faceUVs[1]) * (faceUVs[4] - faceUVs[0]));
      assert.ok(uvArea > 1e-10, `${kit} variant ${variant} face needs non-degenerate UVs`);
    }
    assert.ok(positions.every(Number.isFinite));
    for (let index = 0; index < positions.length; index += 3) {
      assert.ok(Math.abs(positions[index]) <= .5 && Math.abs(positions[index + 2]) <= .5);
      assert.ok(positions[index + 1] >= -.5 && positions[index + 1] <= .5);
    }
  }
});

test('selected urban silhouettes use restrained projecting crown tiers', () => {
  for (const [kit, variant] of [['office-tower', 0], ['art-deco', 3], ['midrise-commercial', 3], ['apartment', 3]]) {
    const profile = urbanBuildingProfile(kit, variant);
    const crown = profile.at(-1), shoulder = profile.at(-2);
    assert.ok(crown.width > shoulder.width && crown.depth > shoulder.depth,
      `${kit} crown should project beyond its upper shaft`);
    assert.ok(crown.width - shoulder.width <= .020001 && crown.depth - shoulder.depth <= .020001,
      `${kit} crown overhang should stay compact so the roof does not read as a floating slab`);
    assert.deepEqual(urbanBuildingDimensionsAt(kit, .999, variant), { width: crown.width, depth: crown.depth });
    const triangles = urbanBuildingShellTriangles(kit, variant);
    let soffitDown = false, roofUp = false;
    for (let index = 0; index < triangles.length; index += 9) {
      const a = triangles.slice(index, index + 3), b = triangles.slice(index + 3, index + 6), c = triangles.slice(index + 6, index + 9);
      const u = b.map((value, axis) => value - a[axis]), v = c.map((value, axis) => value - a[axis]);
      const normalY = u[2] * v[0] - u[0] * v[2];
      if (Math.abs(a[1] - (shoulder.end - .5)) < 1e-8 && normalY < 0) soffitDown = true;
      if (Math.abs(a[1] - .5) < 1e-8 && normalY > 0) roofUp = true;
    }
    assert.ok(soffitDown, `${kit} crown should have a downward-facing soffit`);
    assert.ok(roofUp, `${kit} crown roof should face upward`);
  }
});

test('unsupported building kits retain the standard rectangular shell', () => {
  assert.equal(urbanBuildingProfile('detached-house'), null);
  assert.deepEqual(urbanBuildingDimensionsAt('detached-house', .75), { width: 1, depth: 1 });
  assert.deepEqual(urbanBuildingShellTriangles('detached-house'), []);
  assert.deepEqual(urbanBuildingShellGeometryData('detached-house'), { positions: [], uvs: [] });
});

test('massing height lookup clamps to the profile and rejects invalid heights', () => {
  assert.deepEqual(urbanBuildingDimensionsAt('office-tower', -1), urbanBuildingDimensionsAt('office-tower', 0));
  assert.deepEqual(urbanBuildingDimensionsAt('office-tower', 2), urbanBuildingDimensionsAt('office-tower', 1));
  assert.throws(() => urbanBuildingDimensionsAt('office-tower', Number.NaN), RangeError);
});
