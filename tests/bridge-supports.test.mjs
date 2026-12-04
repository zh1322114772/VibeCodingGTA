import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD_EDGES, isWorldLand, worldElevation } from '../src/world/manifest.mjs';
import { bridgeDeckHeightAtStation, isRoadCorridorClear } from '../src/world/road-surface.mjs';
import { bridgeSupportCollisionBound, layoutBridgeSupports } from '../src/world/bridge-supports.mjs';
import { blocksVehicle, blocksWalking } from '../src/world/building-collision.mjs';

const groundRoads = ROAD_EDGES.filter(edge => !edge.bridge);
const supports = layoutBridgeSupports(ROAD_EDGES, {
  groundRoads,
  isLand: isWorldLand,
  groundHeight: worldElevation,
});

function pointAtStation(points, station) {
  let walked = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [ax, az] = points[index - 1], [bx, bz] = points[index];
    const length = Math.hypot(bx - ax, bz - az);
    if (walked + length >= station) {
      const t = (station - walked) / length;
      return [ax + (bx - ax) * t, az + (bz - az) * t];
    }
    walked += length;
  }
  return points.at(-1);
}

test('overpass piers stay on land and outside all ground-level road corridors', () => {
  assert.ok(supports.length > 0, 'grade-separated roads receive visible structural support');
  assert.ok(supports.some(support => support.roadId === 'ocean-drive-starfish-causeway'),
    'the long water crossing receives visible support piers');
  for (const support of supports) {
    if (support.roadId !== 'ocean-drive-starfish-causeway') {
      assert.ok(isWorldLand(support.x, support.z), `${support.roadId} interchange pier sits on land`);
    }
    assert.ok(isRoadCorridorClear(groundRoads, support.x, support.z, support.width / 2 + 0.15),
      `${support.roadId} pier clears every ground-level road corridor`);
  }
});

test('pier bottoms and tops match rendered terrain and bridge-deck profile', () => {
  for (const support of supports) {
    const edge = ROAD_EDGES.find(road => road.id === support.roadId
      || (road.interchangeId === support.interchangeId && road.interchangeRole === 'overpass'));
    assert.ok(edge, `${support.roadId} resolves to an elevated deck`);
    const [centerX, centerZ] = pointAtStation(edge.points, support.stationM);
    const length = edge.points.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point[0] - edge.points[index][0], point[1] - edge.points[index][1]), 0);
    const deckY = bridgeDeckHeightAtStation(support.stationM, length,
      worldElevation(...edge.points[0]), worldElevation(...edge.points.at(-1)),
      edge.deckOffsetM ?? (edge.roadClass === 'causeway' ? 0 : 4.2), edge.rampLengthM ?? 120);
    assert.equal(support.y, worldElevation(support.x, support.z));
    assert.ok(Number.isFinite(centerX) && Number.isFinite(centerZ));
    assert.ok(Math.abs(support.deckY - deckY) < 1e-8);
    assert.ok(Math.abs(support.deckUndersideY - (deckY - 0.45)) < 1e-8);
    assert.ok(Math.abs(support.h - (support.deckUndersideY - support.y)) < 1e-8);
  }
});

test('collision bounds use the same box footprint and vertical extent as visible piers', () => {
  const toLocal = (x, z) => ({ x: x + 100, z: 200 - z });
  for (const support of supports) {
    const bound = bridgeSupportCollisionBound(support, toLocal);
    assert.equal(bound.x, support.x + 100);
    assert.equal(bound.z, 200 - support.z);
    assert.equal(bound.y, support.y);
    assert.equal(bound.h, support.h);
    assert.equal(bound.w, support.width);
    assert.equal(bound.d, support.depth);
    assert.equal(bound.width, support.width);
    assert.equal(bound.depth, support.depth);
    assert.equal(bound.rotation, -support.rotation,
      'collision and visible boxes use the same yaw after the world Z reflection');
    assert.ok(blocksWalking(bound, bound.x, bound.z, 0.1, { y: bound.y + 0.1, height: 1.8 }));
    assert.ok(blocksVehicle(bound, bound.x, bound.z, {}, 0, 0.1, { y: bound.y + 0.1, height: 2.2 }));
    assert.equal(blocksWalking(bound, bound.x, bound.z, 0.1, { y: support.deckY, height: 1.8 }), false,
      'an actor on the elevated deck does not collide with its support below');
  }
});
