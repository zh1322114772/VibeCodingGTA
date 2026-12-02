import test from 'node:test';
import assert from 'node:assert/strict';
import { MissionSystem } from '../src/systems/mission.js';

function makeMission(onComplete = () => {}) {
  return new MissionSystem({
    element: { classList: { add() {} } },
    state: { textContent: '' }, title: { textContent: '' }, detail: { textContent: '' }, distance: { textContent: '' },
    onComplete,
  });
}

test('foot trial starts its clock in foot mode and can be replayed for a new time/reward', () => {
  const rewards = [], mission = makeMission(result => rewards.push(result));
  mission.onTalk({ name: 'Nico Flores' });
  mission.update({ x: 0, z: 0 }, { now: 10 });
  mission.update({ x: -150, z: 270 }, { now: 25 });
  assert.equal(mission.completed, true);
  assert.equal(mission.elapsedSeconds, 15);
  mission.onTalk({ name: 'Nico Flores' });
  mission.update({ x: 0, z: 0 }, { now: 100 });
  mission.update({ x: -150, z: 270 }, { now: 108 });
  assert.equal(rewards.length, 2);
  assert.equal(rewards[1].elapsedSeconds, 8);
});

test('car and boat trials wait for their vehicle mode before starting the clock', () => {
  const car = makeMission(), boat = makeMission();
  car.onTalk({ name: 'Marta Ibáñez' });
  car.update({ x: 0, z: 0 }, { now: 10 });
  assert.equal(car.challengeStarted, false);
  car.update({ x: 0, z: 0 }, { inCar: true, now: 20 });
  car.update({ x: 286, z: 620 }, { inCar: true, now: 35 });
  assert.equal(car.elapsedSeconds, 15);

  boat.onTalk({ name: 'Laura Escobar' });
  boat.update({ x: 195, z: -440 }, { now: 50 });
  assert.equal(boat.challengeStarted, false);
  boat.update({ x: 195, z: -440 }, { inBoat: true, now: 70 });
  boat.update({ x: 430, z: -620 }, { inBoat: true, now: 90 });
  assert.equal(boat.elapsedSeconds, 20);
});
