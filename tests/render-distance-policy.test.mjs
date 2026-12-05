import assert from 'node:assert/strict';
import { chooseFogDistances, chooseRenderCameraFar } from '../src/world/render-distance-policy.mjs';

assert.deepEqual(chooseFogDistances({ activeRadius: 1000, daylight: 1 }), { near: 614.4, far: 1280 },
  'ground haze fully hides content at the active chunk boundary');
const titleFog = chooseFogDistances({ activeRadius: 800, daylight: 1 });
assert.equal(titleFog.far, 1150, 'title-screen fog follows its smaller active content ring');
assert.ok(Math.abs(titleFog.near - 552) < 1e-9);
const fastGroundFog = chooseFogDistances({ activeRadius: 1750, daylight: 1 });
assert.equal(fastGroundFog.far, 2030, 'fast travel fog covers its larger active ring');
assert.ok(Math.abs(fastGroundFog.near - 974.4) < 1e-9);
const lowFlightFog = chooseFogDistances({ mode: 'flight', activeRadius: 1500, altitude: 0, daylight: 1 });
assert.equal(lowFlightFog.far, 2150, 'aircraft fog preserves an extended low-altitude horizon');
assert.ok(Math.abs(lowFlightFog.near - 1204) < 1e-9);
const highFlightFog = chooseFogDistances({ mode: 'flight', activeRadius: 1750, altitude: 7000, daylight: 0 });
assert.equal(highFlightFog.far, 2530, 'flight visibility scales with altitude but stays within its active coverage buffer');
assert.ok(Math.abs(highFlightFog.near - 1416.8) < 1e-9);

assert.equal(chooseRenderCameraFar({ fogFar: 1280, activeRadius: 1000 }), 1350,
  'ground camera retains active chunk coverage but trims geometry beyond opaque fog');
assert.equal(chooseRenderCameraFar({ fogFar: 1150, activeRadius: 800 }), 1170,
  'title camera keeps a small guard beyond its fog horizon');
assert.equal(chooseRenderCameraFar({ fogFar: 2030, activeRadius: 1750 }), 2100,
  'fast travel keeps its active chunk edge inside the frustum');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 2150, activeRadius: 1500, altitude: 0 }), 2170,
  'flight retains its extended horizon with a small fog guard');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 2530, activeRadius: 1750, altitude: 7000 }), 2550,
  'high altitude extends the fogged horizon without submitting distant invisible geometry');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: -1, activeRadius: Number.NaN, altitude: Infinity }), 1000,
  'invalid inputs remain finite and bounded');

console.log('render distance policy tests passed');
