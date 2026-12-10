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
const siteFootprint = (site, edgeClearance = 0) => {
  const rotation = (site.seed / 0x7fffffff) * Math.PI * 2, cosine = Math.cos(rotation), sine = Math.sin(rotation);
  const minX = -.8, maxX = .784, minZ = -.64, maxZ = .676;
  const centerX = (minX + maxX) / 2, centerZ = (minZ + maxZ) / 2;
  const halfWidth = (maxX - minX) / 2 + edgeClearance;
  const halfDepth = (maxZ - minZ) / 2 + edgeClearance;
  const center = [site.x + cosine * centerX + sine * centerZ, site.z - sine * centerX + cosine * centerZ];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [
    center[0] + cosine * sx * halfWidth + sine * sz * halfDepth,
    center[1] - sine * sx * halfWidth + cosine * sz * halfDepth,
  ]);
};
const pointSegmentDistance = (point, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1,
    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0;
  return Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dz * t);
};
const polygonClearance = (first, second) => {
  if (first.some(point => pointInPolygon(point, second)) || second.some(point => pointInPolygon(point, first))) return 0;
  return Math.min(...first.flatMap((point, index) => [
    pointSegmentDistance(point, second[index % second.length], second[(index + 1) % second.length]),
    pointSegmentDistance(second[index % second.length], first[index], first[(index + 1) % first.length]),
  ]));
};
const maskContainsFootprint = (footprint, cover) => {
  const contains = point => cover.some(item => pointInPolygon(point, item.points));
  if (footprint.some(point => !contains(point))) return false;
  for (let edge = 0; edge < footprint.length; edge += 1) {
    const a = footprint[edge], b = footprint[(edge + 1) % footprint.length];
    for (let step = 1; step < 8; step += 1) {
      const t = step / 8;
      if (!contains([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false;
    }
  }
  const center = footprint.reduce((sum, point) => [sum[0] + point[0] / footprint.length, sum[1] + point[1] / footprint.length], [0, 0]);
  return contains(center);
};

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
  'each authored patch remains within its 4.8 m sampling radius');
  for (let index = 0; index < first.length; index += 1) {
    const site = first[index], point = [site.x, site.z];
    const owner = cover.find(item => pointInPolygon(point, item.points));
    assert.ok(owner, `${site.id} remains inside an eligible meadow polygon`);
    assert.deepEqual(site.renderedFootprint, siteFootprint(site),
      'the exported rendered footprint uses exact local mesh bounds X −0.8..0.784 and Z −0.64..0.676');
    assert.deepEqual(site.clearanceFootprint, siteFootprint(site, .15),
      'the exported clearance footprint adds exactly 0.15 m on every local side');
    assert.ok(Object.isFrozen(site.renderedFootprint) && site.renderedFootprint.every(Object.isFrozen)
      && Object.isFrozen(site.clearanceFootprint) && site.clearanceFootprint.every(Object.isFrozen));
    assert.ok(maskContainsFootprint(site.clearanceFootprint, cover),
      'the full flower cluster plus its border clearance stays inside the cover union');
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
  assert.ok(sites.every(site => polygonClearance(site.clearanceFootprint, blocker) >= 2 - 1e-8),
    'the complete flower footprint preserves the requested clearance from furnishings');
});

test('clearance remains effective across spatial bucket boundaries', () => {
  const cover = [quad(0, 0, 60, 40)];
  const blocker = square(-10, -10, 23.9, 50);
  const sites = planUrbanA13GroundcoverClusters('face-bucket-edge', cover, {
    existingFeatures: [{ footprint: blocker }], targetAreaPerSite: 80, obstacleClearance: 2,
  });
  assert.ok(sites.length > 0);
  assert.ok(sites.every(site => polygonClearance(site.clearanceFootprint, blocker) >= 2 - 1e-8),
    'the complete flower footprint preserves clearance at bucket boundaries');
});

test('nonblocking flower features do not become hard planting obstacles', () => {
  const cover = [quad(0, 0, 24, 24)];
  const flowerCluster = { kind: 'flowerCluster', blocksMovement: false, footprint: square(0, 0, 24, 24) };
  const sites = planUrbanA13GroundcoverClusters('flower-layering', cover, {
    existingFeatures: [flowerCluster], targetAreaPerSite: 80, seed: 'flower-layering',
  });
  assert.ok(sites.length > 0, 'existing groundcover remains layerable within its meadow mask');
});

test('tree canopy bounds do not overblock while trunk and other hard obstacles keep clearance', () => {
  const cover = [quad(0, 0, 40, 40)];
  const tree = {
    kind: 'tree', blocksMovement: true, position: { x: 20, z: 20 }, rotation: .37,
    width: 30, depth: 30, footprint: square(5, 5, 35, 35),
  };
  const sites = planUrbanA13GroundcoverClusters('tree-understory', cover, {
    existingFeatures: [tree], targetAreaPerSite: 80, seed: 'tree-understory',
  });
  const trunk = square(19.64, 19.64, 20.36, 20.36);
  assert.ok(sites.some(site => Math.hypot(site.x - 20, site.z - 20) < 10),
    'sites can use safe planting space under the canopy');
  assert.ok(sites.every(site => polygonClearance(site.clearanceFootprint, trunk) >= 1.4 - 1e-8),
    'the trunk retains the full 1.4 m clearance from the flower footprint');

  for (const kind of ['bench', 'lamp', 'sculpture', 'landscapeBed']) {
    const hardObstacle = { kind, blocksMovement: true, footprint: square(-5, -5, 45, 45) };
    assert.deepEqual(planUrbanA13GroundcoverClusters(`blocked-${kind}`, cover, {
      existingFeatures: [hardObstacle], targetAreaPerSite: 80, seed: kind,
    }), [], `${kind} keeps its authored full footprint as a planting obstacle`);
  }
  assert.deepEqual(planUrbanA13GroundcoverClusters('blocked-path', cover, {
    existingFeatures: [square(-5, -5, 45, 45)], targetAreaPerSite: 80,
  }), [], 'connected path polygons keep their complete hard clearance');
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

test('area sampling covers separated A13 meadows and valid narrow strips near the 80 m² target', () => {
  const cover = [];
  const patches = [
    { id: 'market', x: 0, z: 0, width: 30, depth: 22 },
    { id: 'north-court', x: 72, z: 8, width: 28, depth: 26 },
    { id: 'east-garden', x: 36, z: 72, width: 20, depth: 34 },
    { id: 'south-green', x: 112, z: 86, width: 30, depth: 26 },
    { id: 'narrow-walk', x: 180, z: 0, width: 60, depth: 6 },
  ];
  for (const patch of patches) {
    for (let x = patch.x; x < patch.x + patch.width; x += 2) {
      for (let z = patch.z; z < patch.z + patch.depth; z += 2) {
        const notch = (patch.id === 'market' && x < 8 && z < 8)
          || (patch.id === 'north-court' && x > 90 && z < 16)
          || (patch.id === 'east-garden' && x < 44 && z > 96);
        if (!notch) cover.push(quad(x, z, x + 2, z + 2));
      }
    }
  }
  const blocker = { footprint: square(10, 7, 17, 14) };
  const options = { existingFeatures: [blocker], targetAreaPerSite: 80, seed: 'fragmented-a13' };
  const first = planUrbanA13GroundcoverClusters('a13-fragmented-synthetic', cover, options);
  const second = planUrbanA13GroundcoverClusters('a13-fragmented-synthetic', cover, options);
  const targetCount = Math.floor(cover.length * 4 / options.targetAreaPerSite);

  assert.deepEqual(first, second, 'the sampled feature order stays deterministic');
  assert.ok(first.length >= Math.floor(targetCount * .75) && first.length <= targetCount,
    'fragmented meadows retain close to the intended average density without exceeding the area target');
  assert.ok(new Set(first.map(site => site.groupId)).size >= 6,
    'separated open areas receive independent irregular planting patches');
  for (const patch of patches) {
    const members = first.filter(site => site.x >= patch.x && site.x <= patch.x + patch.width
      && site.z >= patch.z && site.z <= patch.z + patch.depth);
    assert.ok(members.length >= 3, `${patch.id} gets a visible planting group`);
  }
  assert.ok(first.some(site => site.x >= 180 && site.z <= 6),
    'valid narrow meadow strips are sampled from their actual polygons');
  for (const site of first) {
    assert.ok(maskContainsFootprint(site.clearanceFootprint, cover), `${site.id} stays fully inside the meadow union`);
    assert.ok(polygonClearance(site.clearanceFootprint, blocker.footprint) >= 1.4 - 1e-8,
      `${site.id} maintains full-footprint obstacle clearance`);
  }
});
