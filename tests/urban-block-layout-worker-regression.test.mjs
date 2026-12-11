import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { legacyToWorld, worldToLegacy } from '../src/world/manifest.mjs';
import { createDowntownCivicPlazaPlan } from '../src/world/downtown-civic-plaza.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';
import { createDowntownMarketCommonsPlan } from '../src/world/downtown-market-commons.mjs';

const marketCommonsCenter = worldToLegacy(627.1261623835549, 696.0544373099686);
const marketCommonsEntrances = [
  worldToLegacy(759.0353711617465, 583.6444007612652),
  worldToLegacy(746.0929015337616, 701.1736516993677),
].map(point => [point.x - marketCommonsCenter.x, point.z - marketCommonsCenter.z]);
const courtyardWorldCenters = [
  createDowntownCivicPlazaPlan(),
  createNeonMileGardenPlan(),
  createDowntownMarketCommonsPlan({
    center: [marketCommonsCenter.x, marketCommonsCenter.z],
    entrances: marketCommonsEntrances,
  }),
].map(park => {
  const center = legacyToWorld(park.center[0], park.center[1]);
  return [center.x, center.z];
});

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort()
    .filter(key => key !== 'planningMetrics')
    .map(key => [key, canonicalize(value[key])]));
}

let onMessage;
globalThis.self = {
  addEventListener(type, listener) {
    assert.equal(type, 'message');
    onMessage = listener;
  },
  postMessage(value) {
    globalThis.workerResult = value;
  },
};
await import(pathToFileURL(resolve('src/world/urban-block-layout.worker.mjs')));

await onMessage({ data: { courtyardCenters: courtyardWorldCenters } });
const layout = globalThis.workerResult;
assert.equal(layout?.error, undefined, layout?.error);
assert.equal(layout.urbanBlockFaces.length, 67);
assert.equal(layout.urbanBlockFurnishingPlan.length, 8_367);
assert.equal(layout.urbanPublicSurfacePlans.length, 57);
assert.equal(layout.portYardDetailPlan.length, 212);

const hash = createHash('sha256').update(JSON.stringify(canonicalize(layout))).digest('hex');
assert.equal(hash, '8c6cee0e7b17d46ed5366934b38c6c7f9270247d8888203b6ad9057686a4454b');
console.log(`urban block worker output matches deterministic baseline (${hash})`);
