import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUILDING_HUBS, BUILDING_PARCELS, districtLots, hasIndexedParcelOverlap,
  indexParcelFootprint, parcelSpatialCellKey,
} from '../src/world/buildings.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { worldYawToLegacy } from '../src/world/map-geometry.mjs';

function closestRoadTangent(anchor, road) {
  let closest = null;
  for (let index = 1; index < road.points.length; index += 1) {
    const a = road.points[index - 1], b = road.points[index];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const lengthSquared = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1,
      ((anchor[0] - a[0]) * dx + (anchor[1] - a[1]) * dz) / lengthSquared));
    const point = [a[0] + dx * t, a[1] + dz * t];
    const distance = Math.hypot(anchor[0] - point[0], anchor[1] - point[1]);
    if (!closest || distance < closest.distance) {
      const length = Math.sqrt(lengthSquared);
      closest = { distance, tangent: [dx / length, dz / length] };
    }
  }
  return closest;
}

test('rendered parcel frontage faces its source road and width follows straight and diagonal links', () => {
  const roadsById = new Map(ROAD_EDGES.map(road => [road.id, road]));
  let straightCount = 0;
  let diagonalCount = 0;
  let testedCount = 0;

  for (const hub of BUILDING_HUBS.filter(item => item.id === 'downtown' || item.id === 'neon-mile')) {
    const lots = districtLots(hub);
    const lotsByParcelId = new Map(lots.map(lot => [`parcel-v2-${lot.source}`, lot]));
    for (const lot of lots) {
      const road = roadsById.get(lot.roadId);
      assert.ok(road, `source road ${lot.roadId} exists`);
      const segment = closestRoadTangent(lot.roadAnchor, road);
      assert.ok(segment && segment.distance < 1e-7, `${lot.source} anchor lies on its source road`);

      // Parcel yaw is reflected for rendering. Convert the rendered local axes
      // back to source-world directions before comparing against the road.
      const renderedYaw = worldYawToLegacy(lot.rotation);
      const renderedFrontage = [Math.sin(renderedYaw), -Math.cos(renderedYaw)];
      const renderedWidth = [Math.cos(renderedYaw), Math.sin(renderedYaw)];
      const towardRoad = [-lot.offsetNormal[0], -lot.offsetNormal[1]];
      const frontageDot = renderedFrontage[0] * towardRoad[0] + renderedFrontage[1] * towardRoad[1];
      const widthDot = renderedWidth[0] * segment.tangent[0] + renderedWidth[1] * segment.tangent[1];

      assert.ok(frontageDot > 0.999999,
        `${lot.source} rendered +Z frontage should face toward its road (dot ${frontageDot})`);
      assert.ok(Math.abs(widthDot) > 0.999999,
        `${lot.source} rendered +X width should follow its road tangent (dot ${widthDot})`);

      const [nx, nz] = lot.offsetNormal;
      // Curved centerlines may retain a tiny tangent offset through a near-straight span.
      if (Math.min(Math.abs(nx), Math.abs(nz)) < 0.02) straightCount += 1;
      else diagonalCount += 1;
      testedCount += 1;
    }

    // Confirm generated parcels retain the authored frame after seeded yaw
    // jitter and any along-street clearance resampling.
    for (const parcel of BUILDING_PARCELS.filter(item => item.hub === hub.id)) {
      const lot = lotsByParcelId.get(parcel.id);
      assert.ok(lot, `${parcel.id} retains its source frontage frame`);
      const renderedYaw = worldYawToLegacy(parcel.rotation);
      const renderedFrontage = [Math.sin(renderedYaw), -Math.cos(renderedYaw)];
      const renderedWidth = [Math.cos(renderedYaw), Math.sin(renderedYaw)];
      const towardRoad = [-lot.offsetNormal[0], -lot.offsetNormal[1]];
      const road = roadsById.get(lot.roadId);
      const segment = closestRoadTangent(lot.roadAnchor, road);
      const frontageDot = renderedFrontage[0] * towardRoad[0] + renderedFrontage[1] * towardRoad[1];
      const widthDot = renderedWidth[0] * segment.tangent[0] + renderedWidth[1] * segment.tangent[1];
      assert.ok(frontageDot > 0.9998, `${parcel.id} generated frontage remains road-facing`);
      assert.ok(Math.abs(widthDot) > 0.9998, `${parcel.id} generated width remains road-aligned`);
    }
  }

  assert.ok(straightCount > 0, 'straight road segments were sampled');
  assert.ok(diagonalCount > 0, 'diagonal road segments were sampled');
  assert.ok(testedCount > 100, `expected representative urban frontage coverage, got ${testedCount}`);
});

test('resampled structural parcels are indexed at their final center across a cell edge', () => {
  const source = BUILDING_PARCELS.find(item => item.kit === 'detached-house');
  assert.ok(source, 'the seeded world keeps a structural parcel');
  const initialCenter = [49, source.center[1]];
  const parcel = { ...source, center: [54, source.center[1]] };
  assert.notEqual(parcelSpatialCellKey(initialCenter), parcelSpatialCellKey(parcel.center),
    'the simulated resampled position crosses a 50 m spatial-cell boundary');

  const index = new Map();
  const key = indexParcelFootprint(index, parcel);
  assert.equal(key, parcelSpatialCellKey(parcel.center), 'index key follows the final rendered center');
  const overlapping = { ...parcel, id: 'overlapping-regression-parcel' };
  assert.equal(hasIndexedParcelOverlap(index, overlapping), true,
    'the production neighborhood lookup finds a footprint at its resampled position');
});
