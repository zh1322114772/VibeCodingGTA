import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFacadePanelGeometryData, createBuildingFacadePanels } from '../src/world/facade-panels.mjs';

test('Art Deco parcels receive four grounded facade panels with district-scale UV repeats', () => {
  const parcel = { x: 40, y: 3, z: -12, width: 24, depth: 18, height: 24, rotation: Math.PI / 2, style: 'artdeco', kit: 'art-deco' };
  const panels = createBuildingFacadePanels(parcel);
  assert.equal(panels.length, 4);
  assert.deepEqual(panels.map(panel => panel.width), [24, 24, 18, 18]);
  assert.ok(panels.every(panel => Math.abs(panel.y - 15) < 1e-9 && panel.height === 23.74));

  const geometry = buildFacadePanelGeometryData(panels);
  assert.equal(geometry.positions.length, 4 * 4 * 3);
  assert.equal(geometry.uvs.length, 4 * 4 * 2);
  assert.equal(geometry.indices.length, 4 * 6);
  assert.equal(Math.max(...geometry.uvs.filter((_, index) => index % 2 === 0)), 3);
  assert.ok(Math.max(...geometry.uvs.filter((_, index) => index % 2 === 1)) > 1.9);
});

test('regional non Art Deco buildings keep the shared facade material', () => {
  assert.deepEqual(createBuildingFacadePanels({ style: 'urban', kit: 'office-tower' }), []);
  assert.deepEqual(createBuildingFacadePanels({ style: 'desert', kit: 'art-deco' }), []);
});

test('facade panel geometry rejects invalid dimensions and offsets', () => {
  assert.throws(() => createBuildingFacadePanels({ style: 'artdeco', kit: 'art-deco', x: 0, y: 0, z: 0, width: 8, depth: 8, height: 10, rotation: 0 }, -0.1), RangeError);
  assert.throws(() => buildFacadePanelGeometryData([{ x: 0, y: 0, z: 0, yaw: 0, width: 8, height: -1 }]), RangeError);
});
