import assert from 'node:assert/strict';
import { selectVisibleTrafficSignals } from '../src/world/traffic-signal-culling.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import { createTrafficSignalPlan } from '../src/world/intersection-controls.mjs';
import { planTrafficSignalSites } from '../src/world/traffic-signal-sites.mjs';
import { isRoadCorridorClear } from '../src/world/road-surface.mjs';

const signals = [
  { id: 'visible-a', visible: true },
  { id: 'hidden', visible: false },
  { id: 'visible-b', visible: true },
];
const visible = selectVisibleTrafficSignals(signals, signal => signal.visible);
assert.deepEqual(visible, [signals[0], signals[2]]);
assert.throws(() => selectVisibleTrafficSignals({}, () => true), TypeError);
assert.throws(() => selectVisibleTrafficSignals(signals, true), TypeError);
console.log('traffic signal culling: ok');

const controls=createTrafficSignalPlan(ROAD_EDGES,{regionIds:['downtown','neon-mile','port-azure','westbrook']});
const approaches=controls.flatMap(c=>c.approaches);
const sites=planTrafficSignalSites(controls,ROAD_EDGES);
assert.equal(sites.length,approaches.length);
for(const [i,site] of sites.entries()){
  const {x,z,control,approach}=site;
  assert.equal(approach,approaches[i]);
  assert.ok(control.approaches.includes(approach));
  // Exhaustive check independent of the spatial index used for placement.
  assert.ok(isRoadCorridorClear(ROAD_EDGES,x,z,.45),control.key);
  assert.ok(Math.hypot(x-control.x,z-control.z)<20,control.key);
  for(let j=0;j<i;j++) assert.ok(Math.hypot(sites[j].x-x,sites[j].z-z)>=1.5);
}
console.log('Urban traffic signal supports clear all road corridors:',sites.length);
