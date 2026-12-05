import assert from 'node:assert/strict';
import { chooseFogDistances, chooseRenderCameraFar } from '../src/world/render-distance-policy.mjs';

assert.deepEqual(chooseFogDistances({ activeRadius: 1500, daylight: 1 }), { near: 854.4, far: 1780 },
  'ground haze fully hides content at the active chunk boundary');
const titleFog = chooseFogDistances({ activeRadius: 800, daylight: 1 });
assert.equal(titleFog.far, 1330, 'title-screen fog does not extend far beyond its smaller active content ring');
assert.ok(Math.abs(titleFog.near - 638.4) < 1e-9);
const fastGroundFog = chooseFogDistances({ activeRadius: 2250, daylight: 1 });
assert.equal(fastGroundFog.far, 2530, 'fast travel fog covers its larger active ring');
assert.ok(Math.abs(fastGroundFog.near - 1214.4) < 1e-9);
const lowFlightFog = chooseFogDistances({ mode: 'flight', activeRadius: 2000, altitude: 0, daylight: 1 });
assert.equal(lowFlightFog.far, 2280, 'aircraft fog covers the larger low-altitude active ring');
assert.ok(Math.abs(lowFlightFog.near - 1276.8) < 1e-9);
const highFlightFog = chooseFogDistances({ mode: 'flight', activeRadius: 2250, altitude: 7000, daylight: 0 });
assert.equal(highFlightFog.far, 3030, 'flight visibility scales with altitude but remains within a bounded extension of active content');
assert.ok(Math.abs(highFlightFog.near - 1696.8) < 1e-9);

assert.equal(chooseRenderCameraFar({ fogFar: 1780, activeRadius: 1500 }), 1940,
  'ground camera stops shortly beyond the fully fogged horizon');
assert.equal(chooseRenderCameraFar({ fogFar: 2530, activeRadius: 2250 }), 2690,
  'fast travel keeps its active chunk edge inside the frustum');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 2280, activeRadius: 2000, altitude: 0 }), 2440,
  'flight retains more view range than ground mode');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 3030, activeRadius: 2250, altitude: 7000 }), 3190,
  'high altitude extends the fogged horizon without submitting distant invisible geometry');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: -1, activeRadius: Number.NaN, altitude: Infinity }), 1000,
  'invalid inputs remain finite and bounded');

console.log('render distance policy tests passed');
