import assert from 'node:assert/strict';
import { isWorldLand, worldElevation, worldElevationOnLand } from '../src/world/manifest.mjs';

const landCoordinates = [
  { name: 'legacy city core', x: 1000, z: 1300 },
  { name: 'eastern coast edge', x: 4495, z: 0 },
  { name: 'main mountain peak', x: 120, z: -3500 },
  { name: 'Starfish Key', x: 4000, z: 3800 },
];

for (const { name, x, z } of landCoordinates) {
  assert.equal(isWorldLand(x, z), true, `${name} test coordinate must remain land`);
  assert.equal(worldElevationOnLand(x, z), worldElevation(x, z), `${name} elevation differs`);
}

assert.equal(worldElevation(5000, 0), 0, 'worldElevation must retain its non-land result');
console.log('Land-only world elevation matches the checked API on representative land coordinates.');
