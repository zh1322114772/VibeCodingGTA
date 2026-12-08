import assert from 'node:assert/strict';
import { selectVisibleTrafficSignals } from '../src/world/traffic-signal-culling.mjs';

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
