import assert from 'node:assert/strict';
import test from 'node:test';
import { ROAD_EDGES } from '../src/world/manifest.mjs';
import {
  createLocalTrafficGraph,
  createRegionalTrafficAssignments,
} from '../src/world/local-traffic.mjs';

test('seeded urban routed traffic cannot enter the Starfish causeway', () => {
  const urbanSignalRegions = ['downtown', 'neon-mile', 'port-azure', 'westbrook'];
  const cityTrafficRegions = urbanSignalRegions.slice(0, 3);
  const citySignalRoads = ROAD_EDGES.filter(edge => urbanSignalRegions.includes(edge.from));
  const cityTrafficGraph = createLocalTrafficGraph(citySignalRoads);
  const causeway = ROAD_EDGES.find(edge => edge.id === 'ocean-drive-starfish-causeway');

  assert.ok(causeway?.bridge, 'the Starfish route is an authored bridge');
  assert.ok(!citySignalRoads.includes(causeway), 'the bridge is outside the urban traffic graph');
  assert.ok(!cityTrafficGraph.segments.some(segment => segment.roadId === causeway.id),
    'urban traffic graph contains no Starfish causeway spans');

  const cityTrafficByRegion = new Map(cityTrafficRegions.map(region => [region,
    cityTrafficGraph.segments.filter(segment => segment.roadId.startsWith(`local-${region}-`)
      && segment.length > 30)]));
  const assignments = createRegionalTrafficAssignments(cityTrafficByRegion, 27, 24);
  assert.equal(assignments.length, 81);
  assert.ok(assignments.every(item => item.segment.roadId.startsWith(`local-${item.regionId}-`)));
});
