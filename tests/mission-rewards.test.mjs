import test from 'node:test';
import assert from 'node:assert/strict';
import { MissionSystem } from '../src/systems/mission.js';

function element() {
  return { textContent: '', classList: { add() {} } };
}

test('activity completion grants its reward once and notifies the game', () => {
  const rewards = [];
  const mission = new MissionSystem({
    element: element(), state: element(), title: element(), detail: element(), distance: element(),
    onComplete: reward => rewards.push(reward),
  });
  mission.onTalk({ name: 'Harper Mills' });
  mission.update({ x: 286, z: 620 });
  mission.update({ x: 286, z: 620 });
  assert.deepEqual(rewards, [{ kind: 'coast', amount: 120 }]);
  assert.equal(mission.completed, true);
});
