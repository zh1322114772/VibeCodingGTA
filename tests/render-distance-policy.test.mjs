import assert from 'node:assert/strict';
import { chooseRenderCameraFar } from '../src/world/render-distance-policy.mjs';

assert.equal(chooseRenderCameraFar({ fogFar: 3000, activeRadius: 1750 }), 3250,
  'ground camera stays just beyond the full fog horizon');
assert.equal(chooseRenderCameraFar({ fogFar: 2200, activeRadius: 2750 }), 3100,
  'fast travel keeps the active chunk ring inside the frustum');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 3000, activeRadius: 2500, altitude: 0 }), 4500,
  'flight retains more view range than ground mode');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 3000, activeRadius: 2750, altitude: 8000 }), 8100,
  'high altitude increases the horizon but remains below the previous 11 km far plane');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: -1, activeRadius: Number.NaN, altitude: Infinity }), 4500,
  'invalid inputs remain finite and bounded');

console.log('render distance policy tests passed');
