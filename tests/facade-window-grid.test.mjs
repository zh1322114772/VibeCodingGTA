import test from 'node:test';
import assert from 'node:assert/strict';
import { facadeWindowGrid } from '../src/world/facade-window-grid.mjs';

test('dense urban commercial facades use a tighter, more complete window rhythm', () => {
  const parcel = { hub: 'neon-mile', kit: 'midrise-commercial', width: 20, depth: 18, height: 24, palette: 2 };
  const grid = facadeWindowGrid(parcel);
  assert.deepEqual(grid, facadeWindowGrid(parcel));
  assert.equal(grid.dense, true);
  assert.ok(grid.columns >= 6, '20 m street fronts get at least six bays');
  assert.ok(grid.depthColumns >= 5, 'side walls keep a regular window rhythm');
  assert.equal(grid.floors, 7);
});

test('small and regional buildings retain scale-appropriate window spacing', () => {
  const cottage = facadeWindowGrid({ hub: 'palm-heights', kit: 'detached-house', width: 13, depth: 14, height: 7, palette: 1 });
  assert.equal(cottage.dense, false);
  assert.ok(cottage.columns <= 3);
  const tower = facadeWindowGrid({ hub: 'downtown', kit: 'office-tower', width: 30, depth: 28, height: 40, palette: 0 });
  assert.equal(tower.columns, 9);
  assert.equal(tower.depthColumns, 9);
  assert.equal(tower.floors, 8);
});

test('invalid dimensions and palettes are rejected', () => {
  assert.throws(() => facadeWindowGrid({ width: 0, depth: 12, height: 8 }), RangeError);
  assert.throws(() => facadeWindowGrid({ width: 12, depth: 12, height: 8, palette: 1.5 }), RangeError);
});
