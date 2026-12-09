import test from 'node:test';
import assert from 'node:assert/strict';
import { planUrbanA13GroundcoverClusters } from '../src/world/urban-a13-groundcover-clusters.mjs';

const square = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const quad = (x0, z0, x1, z1) => ({ points: square(x0, z0, x1, z1), areaM2: (x1 - x0) * (z1 - z0) });
const pointInPolygon = ([x, z], polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [ax, az] = polygon[j], [bx, bz] = polygon[i];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
};
const distanceToPolygon = (point, polygon) => Math.min(...polygon.map((a, index) => {
  const b = polygon[(index + 1) % polygon.length], dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((point.x - a[0]) * dx + (point.z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(point.x - a[0] - dx * t, point.z - a[1] - dz * t);
}));

test('A13 flower sites are deterministic, immutable, and stay inside masked residual quads', () => {
  const cover = [quad(0, 0, 12, 12), quad(20, 0, 32, 12), quad(0, 20, 8, 28)];
  const first = planUrbanA13GroundcoverClusters('face-a', cover, { targetAreaPerSite: 30, minSpacing: 2.8 });
  const second = planUrbanA13GroundcoverClusters('face-a', cover, { targetAreaPerSite: 30, minSpacing: 2.8 });

  assert.deepEqual(first, second);
  assert.ok(first.length > 0);
  assert.ok(Object.isFrozen(first) && first.every(Object.isFrozen));
  const membersByGroup = new Map();
  for (const site of first) membersByGroup.set(site.groupId, (membersByGroup.get(site.groupId) ?? 0) + 1);
  assert.ok([...membersByGroup.values()].every(count => count >= 3 && count <= 8),
    'each emitted site group must form a visible clump with 3–8 members');
  const groupSites = new Map();
  for (const site of first) groupSites.set(site.groupId, [...(groupSites.get(site.groupId) ?? []), site]);
  assert.ok([...groupSites.values()].every(group => Math.max(...group.flatMap(site => group.map(other =>
    Math.hypot(site.x - other.x, site.z - other.z)))) <= 9.6 + 1e-8),
  'each clump stays within its local 4.8 m radius');
  for (let index = 0; index < first.length; index += 1) {
    const site = first[index], point = [site.x, site.z];
    const owner = cover.find(item => pointInPolygon(point, item.points));
    assert.ok(owner, `${site.id} remains inside an eligible meadow polygon`);
    const support = .9 + .15;
    for (const [dx, dz] of [[-support, -support], [support, -support], [support, support], [-support, support]]) {
      assert.ok(cover.some(item => pointInPolygon([site.x + dx, site.z + dz], item.points)),
        'the full flower cluster plus its border clearance stays inside the cover union');
    }
    assert.ok(Number.isInteger(site.seed) && site.seed > 0);
    assert.ok(site.id.startsWith(`${site.groupId}:`) && site.groupId.startsWith('face-a:groundcover-patch:'));
    for (let other = 0; other < index; other += 1) {
      assert.ok(Math.hypot(site.x - first[other].x, site.z - first[other].z) >= 2.8 - 1e-8,
        'flower clusters preserve their minimum separation');
    }
  }
});

test('existing furnishing footprints and their clearance are excluded', () => {
  const cover = [quad(0, 0, 24, 24)];
  const blocker = square(8, 8, 16, 16);
  const sites = planUrbanA13GroundcoverClusters('face-b', cover, {
    existingFeatures: [{ footprint: blocker }], targetAreaPerSite: 16, obstacleClearance: 2,
  });
  assert.ok(sites.length > 0);
  assert.ok(sites.every(site => distanceToPolygon(site, blocker) >= 2 - 1e-8));
});

test('clearance remains effective across spatial bucket boundaries', () => {
  const cover = [quad(0, 0, 60, 40)];
  const blocker = square(-10, -10, 23.9, 50);
  const sites = planUrbanA13GroundcoverClusters('face-bucket-edge', cover, {
    existingFeatures: [{ footprint: blocker }], targetAreaPerSite: 80, obstacleClearance: 2,
  });
  assert.ok(sites.length > 0);
  assert.ok(sites.every(site => distanceToPolygon(site, blocker) >= 2 - 1e-8));
});

test('per-face site cap is deterministic and malformed or oversized inputs are rejected', () => {
  const cover = [quad(-50, -50, 50, 50)];
  const limited = planUrbanA13GroundcoverClusters('face-c', cover, { maxSites: 7, targetAreaPerSite: 16 });
  assert.ok(limited.length <= 7);
  assert.ok(limited.length >= 3);
  const groupCounts = new Map();
  for (const site of limited) groupCounts.set(site.groupId, (groupCounts.get(site.groupId) ?? 0) + 1);
  assert.ok([...groupCounts.values()].every(count => count >= 3 && count <= 8));
  assert.deepEqual(limited, planUrbanA13GroundcoverClusters('face-c', cover, { maxSites: 7, targetAreaPerSite: 16 }));
  assert.throws(() => planUrbanA13GroundcoverClusters('face-c', cover, { maxSites: 2_001 }), TypeError);
  assert.throws(() => planUrbanA13GroundcoverClusters('face-c', [{ points: [[0, 0], [1, 0]], areaM2: 1 }]), TypeError);
  assert.throws(() => planUrbanA13GroundcoverClusters('face-c', cover, { targetAreaPerSite: 1 }), TypeError);
});

test('small or thin edge fragments are skipped instead of becoming isolated flowers', () => {
  const fragments = [quad(0, 0, 12, 2), quad(20, 0, 22, 2), quad(40, 0, 44, 4)];
  assert.deepEqual(planUrbanA13GroundcoverClusters('edge-face', fragments), []);
});
