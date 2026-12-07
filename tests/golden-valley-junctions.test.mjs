import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalTrafficGraph } from '../src/world/local-traffic.mjs';
import { createRuralStopPlan, ruralStopSignPlacement } from '../src/world/intersection-controls.mjs';
import { ROAD_EDGES } from '../src/world/manifest.mjs';

const ruralRegions = ['golden-valley', 'redstone', 'silver-lake', 'pinewood', 'northern-range', 'west-cape', 'palm-heights'];
const ruralRoads = ROAD_EDGES.filter(edge => ruralRegions.includes(edge.from) || ruralRegions.includes(edge.to));
const { nodes } = createLocalTrafficGraph(ruralRoads);
const stopPlan = createRuralStopPlan(ruralRoads, { regionIds: ruralRegions });

test('Golden Valley field lanes branch from the farmstead loop at separate T junctions', () => {
  const oldCluster = nodes.get('-2780,-360');
  assert.equal(oldCluster?.edges.length, 2, 'the tight four-approach knot is now an ordinary bend');
  assert.equal(stopPlan.some(control => control.x === -2780 && control.z === -360), false,
    'the ordinary bend must not receive an intersection control');

  const branchNodes = ['01', '02'].map(index => {
    const road = ruralRoads.find(edge => edge.id === `local-golden-valley-field-lane-${index}`);
    assert.ok(road, `field lane ${index} remains connected to the regional graph`);
    const [x, z] = road.points[0];
    const node = [...nodes.values()].find(candidate => Math.hypot(candidate.x - x, candidate.z - z) < 0.01);
    assert.equal(node?.edges.length, 3, `field lane ${index} meets the loop as a three-approach junction`);
    assert.ok(stopPlan.some(control => Math.hypot(control.x - x, control.z - z) < 0.01),
      `field lane ${index} receives rural stop control`);
    return { x, z };
  });
  assert.ok(Math.hypot(branchNodes[0].x - branchNodes[1].x, branchNodes[0].z - branchNodes[1].z) >= 140,
    'farm access junctions remain visibly separated along the loop');
});

test('rural stop signs sit outside the paved edge on the approaching driver’s right', () => {
  const control = stopPlan.find(item => item.x === -2780 && item.z === -360)
    ?? stopPlan.find(item => Math.hypot(item.x + 2795, item.z + 475) < 2);
  assert.ok(control, 'a controlled Golden Valley T junction is available');
  for (const approach of control.approaches) {
    const placement = ruralStopSignPlacement(control, approach);
    assert.ok(placement.lateralOffset > approach.halfWidthM,
      'the sign pole clears the edge of the paved carriageway');
    const length = Math.hypot(approach.outward.x, approach.outward.z);
    const outwardX = approach.outward.x / length;
    const outwardZ = approach.outward.z / length;
    const offsetX = placement.x - control.x;
    const offsetZ = placement.z - control.z;
    assert.ok(Math.abs(offsetX * outwardX + offsetZ * outwardZ - placement.setbackMeters) < 1e-6,
      'the sign remains upstream of its junction');
    const rightX = outwardZ, rightZ = -outwardX;
    assert.ok(Math.abs(offsetX * rightX + offsetZ * rightZ - placement.lateralOffset) < 1e-6,
      'the sign uses the incoming driver’s right shoulder');
  }
});
