import test from 'node:test';
import assert from 'node:assert/strict';
import { createIntersectionAprons } from '../src/world/intersection-aprons.mjs';
import { createJunctionClearance } from '../src/world/road-markings.mjs';
import { ROAD_EDGES, isWorldLand } from '../src/world/manifest.mjs';
import { roadHalfWidth } from '../src/world/road-surface.mjs';

function pointToSegmentDistance(point, start, end) {
  const dx = end[0] - start[0], dz = end[1] - start[1];
  const t = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(point[0] - start[0] - dx * t, point[1] - start[1] - dz * t);
}

function segmentDistance(firstStart, firstEnd, secondStart, secondEnd) {
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const onSegment = (a, b, point) => Math.abs(cross(a, b, point)) < 1e-8
    && point[0] >= Math.min(a[0], b[0]) - 1e-8 && point[0] <= Math.max(a[0], b[0]) + 1e-8
    && point[1] >= Math.min(a[1], b[1]) - 1e-8 && point[1] <= Math.max(a[1], b[1]) + 1e-8;
  const firstA = cross(firstStart, firstEnd, secondStart), firstB = cross(firstStart, firstEnd, secondEnd);
  const secondA = cross(secondStart, secondEnd, firstStart), secondB = cross(secondStart, secondEnd, firstEnd);
  if (firstA * firstB < 0 && secondA * secondB < 0
      || onSegment(firstStart, firstEnd, secondStart) || onSegment(firstStart, firstEnd, secondEnd)
      || onSegment(secondStart, secondEnd, firstStart) || onSegment(secondStart, secondEnd, firstEnd)) return 0;
  return Math.min(pointToSegmentDistance(firstStart, secondStart, secondEnd),
    pointToSegmentDistance(firstEnd, secondStart, secondEnd),
    pointToSegmentDistance(secondStart, firstStart, firstEnd),
    pointToSegmentDistance(secondEnd, firstStart, firstEnd));
}

function sidewalkStripsNear(roads, center, maxDistance = 25) {
  const nearJunction = createJunctionClearance(roads, edge => roadHalfWidth(edge) + .1);
  const strips = [];
  for (const edge of roads) {
    if (!edge.sidewalk || edge.bridge) continue;
    const points = [];
    for (let index = 1; index < edge.points.length; index += 1) {
      const [ax, az] = edge.points[index - 1], [bx, bz] = edge.points[index];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4));
      for (let step = 0; step < steps; step += 1) points.push([ax + (bx - ax) * step / steps, az + (bz - az) * step / steps]);
    }
    points.push(edge.points.at(-1));
    const halfWidth = roadHalfWidth(edge);
    for (let index = 1; index < points.length; index += 1) {
      const midpoint = [(points[index - 1][0] + points[index][0]) / 2, (points[index - 1][1] + points[index][1]) / 2];
      if (Math.hypot(midpoint[0] - center[0], midpoint[1] - center[1]) > maxDistance
          || nearJunction(edge, midpoint[0], midpoint[1])) continue;
      const previous = points[Math.max(0, index - 1)], next = points[Math.min(points.length - 1, index + 1)];
      const dx = next[0] - previous[0], dz = next[1] - previous[1], length = Math.hypot(dx, dz) || 1;
      const nx = -dz / length, nz = dx / length;
      for (const side of [-1, 1]) {
        const offsetPoint = (point, offset) => [point[0] + nx * offset * side, point[1] + nz * offset * side];
        const quad = [offsetPoint(points[index - 1], halfWidth + .15), offsetPoint(points[index - 1], halfWidth + 2.15),
          offsetPoint(points[index], halfWidth + 2.15), offsetPoint(points[index], halfWidth + .15)];
        if (quad.every(point => isWorldLand(...point))) strips.push({ edgeId: edge.id, quad });
      }
    }
  }
  return strips;
}

function apronSidewalkGap(apron, strips) {
  let nearest = Infinity;
  for (const strip of strips) {
    if (!apron.roadIds.includes(strip.edgeId)) continue;
    for (let corner = 0; corner < apron.corners.length; corner += 1) {
      for (let edge = 0; edge < strip.quad.length; edge += 1) {
        nearest = Math.min(nearest, segmentDistance(apron.corners[corner], apron.corners[(corner + 1) % apron.corners.length],
          strip.quad[edge], strip.quad[(edge + 1) % strip.quad.length]));
      }
    }
  }
  return nearest;
}

const crossRoads = [
  { id: 'east', sidewalk: true, points: [[-40, 0], [40, 0]] },
  { id: 'north', sidewalk: true, points: [[0, -40], [0, 40]] },
];

test('four way junction aprons connect the sidewalk bands outside both road corridors', () => {
  const aprons = createIntersectionAprons(crossRoads, { roadHalfWidth: edge => edge.id === 'east' ? 4 : 5 });
  assert.equal(aprons.length, 4);
  assert.deepEqual(aprons, createIntersectionAprons(crossRoads, { roadHalfWidth: edge => edge.id === 'east' ? 4 : 5 }));
  for (const apron of aprons) {
    assert.deepEqual(apron.center, [0, 0]);
    assert.equal(apron.corners.length, 4);
    assert.ok(apron.corners.every(([x, z]) => Math.abs(x) >= 5.15 - 1e-8 && Math.abs(z) >= 4.15 - 1e-8));
  }
});

test('angled aprons meet the true sidewalk offsets at unequal-width road edges', () => {
  const roads = [
    { id: 'wide-east-west', sidewalk: true, points: [[-40, 0], [40, 0]] },
    { id: 'narrow-diagonal', sidewalk: true, points: [[-34.641016, -20], [34.641016, 20]] },
  ];
  const halfWidths = new Map([['wide-east-west', 6], ['narrow-diagonal', 3.5]]);
  const aprons = createIntersectionAprons(roads, { roadHalfWidth: edge => halfWidths.get(edge.id) });
  assert.equal(aprons.length, 2);
  for (const apron of aprons) {
    assert.deepEqual(apron, createIntersectionAprons(roads, { roadHalfWidth: edge => halfWidths.get(edge.id) })
      .find(candidate => candidate.id === apron.id));
    for (const roadId of apron.roadIds) {
      const edge = roads.find(road => road.id === roadId);
      const [a, b] = edge.points;
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      const offsets = [halfWidths.get(roadId) + .15, halfWidths.get(roadId) + 2.15];
      for (const [x, z] of apron.corners) {
        const lateralDistance = Math.abs(dx * (z - apron.center[1]) - dz * (x - apron.center[0])) / length;
        assert.ok(offsets.some(offset => Math.abs(lateralDistance - offset) < 1e-6),
          `${apron.id} corner should sit on a sidewalk band boundary for ${roadId}`);
        assert.ok(lateralDistance >= halfWidths.get(roadId) + .15 - 1e-8,
          `${apron.id} must stay clear of the ${roadId} carriageway`);
      }
    }
  }
});

test('a branch at a shared polyline vertex receives corner returns from both through-road arms', () => {
  const roads = [
    { id: 'through', sidewalk: true, points: [[-40, 0], [0, 0], [40, 0]] },
    { id: 'branch', sidewalk: true, points: [[0, 0], [0, 40]] },
  ];
  const aprons = createIntersectionAprons(roads, { roadHalfWidth: () => 4 });
  assert.equal(aprons.length, 2, 'the T junction should have a paved return on each side of the branch');
  assert.ok(aprons.every(apron => apron.center[0] === 0 && apron.center[1] === 0));
  assert.ok(aprons.every(apron => apron.roadIds.includes('through') && apron.roadIds.includes('branch')));
  for (const apron of aprons) {
    assert.ok(apron.corners.every(([x, z]) => Math.abs(x) >= 4.15 - 1e-8 && z >= 4.15 - 1e-8),
      'returns must stay beyond both road edges so they do not cover carriageway');
  }
});

test('a bent through street keeps its same-road corner return at a three-arm junction', () => {
  const roads = [
    { id: 'bent-through', sidewalk: true, points: [[40, 0], [0, 0], [-20, 34.641016]] },
    { id: 'branch', sidewalk: true, points: [[0, 0], [-20, -34.641016]] },
  ];
  const aprons = createIntersectionAprons(roads, { roadHalfWidth: () => 4 });
  const sameRoadReturn = aprons.filter(apron => apron.roadIds.length === 1
    && apron.roadIds[0] === 'bent-through');
  assert.equal(aprons.length, 3, 'all three sidewalk corners should be paved');
  assert.equal(sameRoadReturn.length, 1, 'the inside bend should keep one continuous curb return');
  assert.ok(sameRoadReturn[0].corners.every(([x, z]) => Math.hypot(x, z) > 4.15),
    'the bend return stays beyond the road edge');
});

test('sidewalk returns account for a crossing road that has no sidewalk strip', () => {
  const roads = [
    { id: 'major-road', sidewalk: false, pavedWidthM: 14.4, points: [[-40, 0], [0, 0], [40, 0]] },
    { id: 'side-street', sidewalk: true, pavedWidthM: 7.6, points: [[0, 0], [0, 40]] },
  ];
  const aprons = createIntersectionAprons(roads, {
    includeRoad: () => true,
    includeCorner: (first, second) => first.hasSidewalk || second.hasSidewalk,
    roadHalfWidth: edge => edge.pavedWidthM / 2,
  });
  assert.equal(aprons.length, 2, 'both sidewalk corners should turn against the major-road curb');
  assert.ok(aprons.every(apron => apron.roadIds.includes('major-road') && apron.roadIds.includes('side-street')));
  assert.ok(aprons.every(apron => apron.corners.every(([, z]) => Math.abs(z) >= 7.35 - 1e-8)));
});

test('an apron is rejected when land sampling finds water inside its paving', () => {
  const aprons = createIntersectionAprons(crossRoads, {
    roadHalfWidth: () => 4,
    isLand: (x, z) => !(x > 5.5 && x < 6.5 && z > 5.5 && z < 6.5),
  });
  assert.ok(!aprons.some(apron => apron.corners.every(([x, z]) => x > 0 && z > 0)),
    'the northeast apron should be dropped when its interior is not land');
});

test('crossings, bridges, and excluded roads do not create pedestrian aprons', () => {
  const roads = [
    ...crossRoads,
    { id: 'bridge', sidewalk: true, bridge: true, points: [[0, -40], [0, 40]] },
  ];
  assert.equal(createIntersectionAprons(roads, { roadHalfWidth: () => 4, includeRoad: edge => edge.id === 'bridge' }).length, 0);
  assert.equal(createIntersectionAprons(roads, { roadHalfWidth: () => 4, includeRoad: () => false }).length, 0);
  assert.equal(createIntersectionAprons([
    { id: 'one', sidewalk: true, points: [[-40, 0], [40, 0]] },
  ], { roadHalfWidth: () => 4 }).length, 0);
});

test('urban district junctions receive deterministic corner paving on land', () => {
  const neonRoads = ROAD_EDGES.filter(edge => edge.from === 'neon-mile' || edge.to === 'neon-mile');
  const aprons = createIntersectionAprons(neonRoads, { roadHalfWidth, isLand: isWorldLand });
  assert.ok(aprons.length >= 40, 'Neon Mile should dress its shared street junctions');
  assert.ok(aprons.every(apron => apron.corners.every(point => isWorldLand(...point))));
  assert.ok(aprons.some(apron => Math.hypot(apron.center[0] - 2000, apron.center[1] - 2000) < 1));
  assert.ok(aprons.some(apron => Math.hypot(apron.center[0] - 2430, apron.center[1] - 2030) < .1
    && apron.roadIds.length === 1 && apron.roadIds[0] === 'local-neon-mile-neon-crescent-east'),
  'the bent Neon Crescent keeps its inside sidewalk return at the Neon Mile junction');

  const portAprons = createIntersectionAprons(ROAD_EDGES, {
    includeRoad: () => true,
    includeCorner: (first, second) => first.hasSidewalk || second.hasSidewalk,
    roadHalfWidth,
    sidewalkWidth: 3.5,
    isLand: isWorldLand,
  });
  const arterialHubAprons = portAprons.filter(apron => Math.hypot(apron.center[0], apron.center[1] - 3300) < 0.1);
  assert.equal(arterialHubAprons.length, 0,
    'the three-road arterial hub should stay clear of overlapping terminal sidewalk islands');
  const customsGateAprons = portAprons.filter(apron => Math.hypot(apron.center[0] + 170, apron.center[1] - 3280) < 0.1);
  assert.ok(customsGateAprons.length >= 2, 'the separate customs access junction should keep its sidewalk returns');
  assert.ok(customsGateAprons.some(apron => apron.roadIds.includes('local-port-azure-yard-cross-street')
    && apron.roadIds.includes('port-azure-west-cape')),
  'the customs curb return should account for the crossing arterial without sidewalks');
  const customsGateStrips = sidewalkStripsNear(ROAD_EDGES, [-170, 3280]);
  assert.ok(customsGateAprons.every(apron => apronSidewalkGap(apron, customsGateStrips) <= .25),
    'every customs corner panel should touch a rendered sidewalk on one of its own streets');
});

test('Downtown west approach meets the civic circle as one pedestrian junction', () => {
  const aprons = createIntersectionAprons(ROAD_EDGES, {
    includeRoad: () => true,
    includeCorner: (first, second) => first.hasSidewalk || second.hasSidewalk,
    roadHalfWidth,
    sidewalkWidth: 3.5,
    isLand: isWorldLand,
  }).filter(apron => Math.hypot(apron.center[0] - 928, apron.center[1] - 1300) < 20);
  const centers = new Set(aprons.map(apron => apron.center.map(value => value.toFixed(1)).join(':')));
  const roadIds = new Set(aprons.flatMap(apron => apron.roadIds));
  const sidewalkStrips = sidewalkStripsNear(ROAD_EDGES, [928, 1300]);
  const sidewalkGaps = aprons.map(apron => apronSidewalkGap(apron, sidewalkStrips));
  assert.equal(aprons.length, 2, 'the three-arm west entry should create its two proper sidewalk corners');
  assert.equal(centers.size, 1, 'closely spaced approaches should not create separate corner paving centers');
  assert.ok(sidewalkGaps.every(gap => gap <= 0.25),
    'both civic-circle corners should touch their contributing sidewalk strips');
  assert.ok(roadIds.has('westbrook-downtown-arterial'));
  assert.ok(roadIds.has('local-downtown-civic-roundabout'));
  assert.ok(!roadIds.has('local-downtown-city-hall-crescent'));
  assert.ok(!roadIds.has('local-downtown-harbor-market-avenue'));
});
