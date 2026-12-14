import assert from 'node:assert/strict';
import { chooseFogDistances, chooseRenderCameraFar, chooseRenderCameraNear } from '../src/world/render-distance-policy.mjs';

const standardChunkDiagonal = Math.SQRT2 * 125;
const fogAt750 = chooseFogDistances({ activeRadius: 750, daylight: 1 });
assert.ok(Math.abs(fogAt750.near - 500) < 1e-9 && Math.abs(fogAt750.far - (750 + standardChunkDiagonal + 50)) < 1e-9,
  'ground fog ends just past the active ring and the square chunks\' half-diagonal');
const fogAt1250 = chooseFogDistances({ activeRadius: 1250, daylight: 1 });
assert.ok(Math.abs(fogAt1250.near - 708.8528137423857) < 1e-9 && Math.abs(fogAt1250.far - (1250 + standardChunkDiagonal + 50)) < 1e-9,
  'higher speed tiers scale the fog horizon to their larger active coverage');
const fogAt1000 = chooseFogDistances({ activeRadius: 1000, daylight: 1 });
assert.ok(Math.abs(fogAt1000.near - 588.8528137423857) < 1e-9 && Math.abs(fogAt1000.far - (1000 + standardChunkDiagonal + 50)) < 1e-9,
  'ground haze fully hides content at the active chunk boundary');
const titleFog = chooseFogDistances({ activeRadius: 800, daylight: 1 });
assert.ok(Math.abs(titleFog.far - (800 + standardChunkDiagonal + 50)) < 1e-9, 'title-screen fog follows its smaller active content ring');
assert.equal(titleFog.near, 500);
const lowSpeedGroundFog = chooseFogDistances({ mode: 'ground', activeRadius: 250, daylight: 1 });
assert.deepEqual(lowSpeedGroundFog, { near: 217.60000000000002, far: 320 },
  'low-speed ground fog trims the far render horizon while preserving the nearby streaming ring');
assert.equal(chooseFogDistances({ mode: 'ground', activeRadius: 800, daylight: 1 }).far, titleFog.far,
  'the title vista keeps the larger authored content horizon');
const fastGroundFog = chooseFogDistances({ activeRadius: 1750, daylight: 1 });
assert.ok(Math.abs(fastGroundFog.far - (1750 + standardChunkDiagonal + 50)) < 1e-9, 'fast travel fog covers its larger active ring');
assert.ok(Math.abs(fastGroundFog.near - 948.8528137423857) < 1e-9);
const lowFlightFog = chooseFogDistances({ mode: 'flight', activeRadius: 1500, altitude: 0, daylight: 1 });
assert.equal(lowFlightFog.far, 2150, 'aircraft fog preserves an extended low-altitude horizon');
assert.ok(Math.abs(lowFlightFog.near - 1204) < 1e-9);
const highFlightFog = chooseFogDistances({ mode: 'flight', activeRadius: 1750, altitude: 7000, daylight: 0 });
assert.ok(Math.abs(highFlightFog.far - (1750 + standardChunkDiagonal + 530)) < 1e-9, 'flight visibility scales with altitude but stays within its active coverage buffer');
assert.ok(Math.abs(highFlightFog.near - highFlightFog.far * 0.56) < 1e-9);
const customChunkFog = chooseFogDistances({ activeRadius: 100, chunkSize: 400, contentPadding: 12 });
assert.ok(Math.abs(customChunkFog.far - (100 + Math.SQRT2 * 200 + 12 + 20)) < 1e-9,
  'fog coverage derives from the supplied chunk footprint and content padding');
assert.ok(Math.abs(chooseRenderCameraFar({ activeRadius: 100, fogFar: 400, chunkSize: 400, contentPadding: 12 }) -
  (100 + Math.SQRT2 * 200 + 12 + 40)) < 1e-9,
  'camera keeps custom chunk geometry inside the view when fog coverage is shorter');
const invalidGroundFog = chooseFogDistances({ activeRadius: Number.NaN, daylight: Infinity });
assert.ok(Number.isFinite(invalidGroundFog.near) && Number.isFinite(invalidGroundFog.far));
assert.ok(invalidGroundFog.near < invalidGroundFog.far, 'invalid ground range keeps a valid fog interval');

assert.equal(chooseRenderCameraFar({ fogFar: 1050, activeRadius: 750 }), 1070,
  'on-foot camera covers active content with a minimal fog guard');
assert.equal(chooseFogDistances({ activeRadius: 250 }).far, lowSpeedGroundFog.far,
  'default low-speed ground view uses the same compact horizon');
assert.equal(chooseRenderCameraFar({ fogFar: lowSpeedGroundFog.far, activeRadius: 250 }), 340,
  'low-speed ground frustum stops just beyond its visible fog horizon');
assert.equal(chooseRenderCameraFar({ fogFar: 1300, activeRadius: 1000 }), 1320,
  'ground camera retains active chunk coverage but trims geometry beyond opaque fog');
assert.equal(chooseRenderCameraFar({ fogFar: 1100, activeRadius: 800 }), 1120,
  'title camera keeps a small guard beyond its fog horizon');
assert.equal(chooseRenderCameraFar({ fogFar: 2050, activeRadius: 1750 }), 2070,
  'fast travel keeps its active chunk edge inside the frustum');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: 2150, activeRadius: 1500, altitude: 0 }), 2170,
  'flight retains its extended horizon with a small fog guard');
assert.ok(Math.abs(chooseRenderCameraFar({ mode: 'flight', fogFar: highFlightFog.far, activeRadius: 1750, altitude: 7000 }) - (highFlightFog.far + 20)) < 1e-9,
  'high altitude extends the fogged horizon without submitting distant invisible geometry');
assert.equal(chooseRenderCameraFar({ mode: 'flight', fogFar: -1, activeRadius: Number.NaN, altitude: Infinity }), 1000,
  'invalid inputs remain finite and bounded');

console.log('render distance policy tests passed');

assert.equal(chooseRenderCameraNear({ mode:'ground', altitude:900 }), .1);
assert.equal(chooseRenderCameraNear({ mode:'flight', altitude:20 }), .1);
assert.equal(chooseRenderCameraNear({ mode:'flight', altitude:NaN }), .1);
const cruiseNear = chooseRenderCameraNear({ mode:'flight', altitude:552 });
assert.ok(chooseRenderCameraNear({ mode:'flight', altitude:120 }) < cruiseNear);
assert.ok(cruiseNear <= 5);
assert.equal(cruiseNear, chooseRenderCameraNear({ mode:'flight', altitude:1100 }));
// Project two surfaces 6 cm apart at the observed bay view into 24-bit depth.
const depth = (distance, near, far=2300) =>
  Math.round(0xffffff * (far/(far-near)) * (1-near/distance));
assert.ok(depth(1300.06,cruiseNear) > depth(1300,cruiseNear));
