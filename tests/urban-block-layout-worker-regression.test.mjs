import { createRoadCorridorIndex, isRoadCorridorClear } from '../src/world/road-surface.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { ROAD_EDGES, legacyToWorld, worldToLegacy } from '../src/world/manifest.mjs';
import { createDowntownCivicPlazaPlan } from '../src/world/downtown-civic-plaza.mjs';
import { createNeonMileGardenPlan } from '../src/world/urban-courtyard-park.mjs';
import { createDowntownMarketCommonsPlan } from '../src/world/downtown-market-commons.mjs';
import { MARQUEE_SQUARE_FACE_ID } from '../src/world/urban-public-surface.mjs';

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
const fixtures = layout.urbanBlockFurnishingPlan;
const roads = ROAD_EDGES.filter(road => !road.bridge);
const index = createRoadCorridorIndex(roads);
const clear = ([x,z]) => isRoadCorridorClear(roads,x,z,0,index);
assert.equal(new Set(fixtures.map(f=>f.id)).size,fixtures.length,'unique fixture IDs');
assert.equal(new Set(fixtures.map(f=>[f.kind,f.position.x,f.position.z].join())).size,fixtures.length,
  'one instance per kind at each location');
for(const item of fixtures){
  assert.ok(clear([item.position.x,item.position.z]),item.id);
  if(item.footprint)assert.ok(item.footprint.every(clear),item.id);
}
for(const plan of layout.urbanPublicSurfacePlans){
  for(const tile of [...plan.tiles,...plan.pathQuads,...plan.landscapeQuads.map(q=>q.points)]){
    assert.equal(tile.length,4);
    assert.ok(tile.every(clear),plan.faceId+' covers road pavement');
  }
}
assert.equal(fixtures.length,8_430);
assert.equal(layout.urbanPublicSurfacePlans.length, 58);
assert.equal(layout.portYardDetailPlan.length, 212);
const marqueeFeatures = layout.urbanBlockFurnishingPlan.filter(feature => feature.id.startsWith(`${MARQUEE_SQUARE_FACE_ID}:`));
assert.ok(marqueeFeatures.some(feature => feature.kind === 'landscapeBed'),
  'Marquee Square runs its A13 bed pass after the fixture-aware promenade');
assert.ok(marqueeFeatures.some(feature => feature.kind === 'flowerCluster'),
  'Marquee Square receives layered low planting after its original fixtures are planned');
const marqueeSurfacePlan = layout.urbanPublicSurfacePlans.find(plan => plan.faceId === MARQUEE_SQUARE_FACE_ID);
assert.ok(marqueeSurfacePlan?.pathRoutes.some(route => route.role === 'interior-promenade'),
  'the worker surfaces the same connected promenade that the A13 face pass uses');

const hash = createHash('sha256').update(JSON.stringify(canonicalize(layout))).digest('hex');
assert.equal(hash, 'fe4b86e342f6af450f53fa8ed7b3cd5be6c05cdb44e733f675f3ce8ecdd872d2');
console.log(`urban block worker output matches deterministic baseline (${hash})`);
