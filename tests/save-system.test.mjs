import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONTROLS, DEFAULT_SETTINGS, normalizeSettings, SAVE_KEY, SAVE_VERSION, SaveSystem } from '../src/systems/save.mjs';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const context = { worldId: 'test-world', worldSeed: 'seed-1', bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 } };
const state = {
  worldId: context.worldId,
  worldSeed: context.worldSeed,
  player: { x: 12, z: -34 },
  vehicle: { x: 45, z: 67, yaw: 1.25, classId: 'sports', condition: 63 },
  transports: {
    plane: { x: -35, z: 70, yaw: -0.4, condition: 42 },
    boat: { x: 18, z: -82, yaw: 2.4, condition: 77 },
  },
  cash: 4321,
  health: 63,
  discoveries: ['Pier Lights', 'Pier Lights'],
  visitedInteriors: ['hotel'],
  mission: { kind: 'coast', started: true, completed: false, destination: { x: 20, z: 30 }, objectiveName: 'Palm Heights' },
  settings: { vehicleVolume: 35, cameraSensitivity: 130, quality: 'high', reduceMotion: true, reduceMotionAuto: false, controls: { forward: 'KeyI', back: 'KeyK', left: 'KeyJ', right: 'KeyL' } },
};

test('versioned save round-trips safe location and progress', () => {
  const storage = new MemoryStorage();
  const writer = new SaveSystem({ storage, now: () => 1234 });
  assert.equal(writer.write(state).ok, true);
  const stored = JSON.parse(storage.getItem(SAVE_KEY));
  assert.equal(stored.version, SAVE_VERSION);
  assert.equal(stored.savedAt, 1234);
  const loaded = new SaveSystem({ storage }).load(context);
  assert.equal(loaded.issue, null);
  assert.deepEqual(loaded.save.player, state.player);
  assert.deepEqual(loaded.save.vehicle, state.vehicle);
  assert.deepEqual(loaded.save.transports, state.transports);
  assert.equal(loaded.save.cash, 4321);
  assert.equal(loaded.save.health, 63);
  assert.deepEqual(loaded.save.discoveries, ['Pier Lights']);
  assert.equal(loaded.save.mission.kind, 'coast');
  assert.deepEqual(loaded.save.settings, state.settings);
  assert.equal('rainy' in loaded.save, false);
});

test('legacy saves receive safe settings defaults and malformed settings are normalized', () => {
  const storage = new MemoryStorage();
  new SaveSystem({ storage }).write({ ...state, vehicle: undefined, transports: undefined, cash: undefined, settings: undefined });
  assert.deepEqual(new SaveSystem({ storage }).load(context).save.settings, DEFAULT_SETTINGS);
  assert.deepEqual(new SaveSystem({ storage }).load(context).save.transports, { plane: null, boat: null });
  assert.equal(new SaveSystem({ storage }).load(context).save.cash, 0);
  new SaveSystem({ storage }).write({ ...state, vehicle: undefined, transports: undefined, cash: undefined, settings: { vehicleVolume: 180, cameraSensitivity: 300, quality: 'ultra', reduceMotion: 'yes', controls: { forward: 'KeyI', back: 'KeyI', left: 'KeyJ', right: 'KeyL' } } });
  assert.deepEqual(new SaveSystem({ storage }).load(context).save.settings, { vehicleVolume: 100, cameraSensitivity: 200, quality: 'high', reduceMotion: false, reduceMotionAuto: false, controls: DEFAULT_CONTROLS });
  assert.deepEqual(normalizeSettings({ ...DEFAULT_SETTINGS, controls: { forward: 'KeyE', back: 'KeyS', left: 'KeyA', right: 'KeyD' } }).controls, DEFAULT_CONTROLS);
  assert.equal(normalizeSettings({}).reduceMotionAuto, true);
  assert.equal(normalizeSettings({ reduceMotion: false }).reduceMotionAuto, false);
  assert.equal(new SaveSystem({ storage }).load(context).save.vehicle, null);
});

test('aircraft and boat state normalize bounds, headings and condition safely', () => {
  const storage = new MemoryStorage(), save = new SaveSystem({ storage });
  save.write({ ...state, transports: {
    plane: { ...state.transports.plane, condition: 145 },
    boat: { ...state.transports.boat, x: 120 },
  } });
  assert.equal(save.load(context).save.transports.plane.condition, 100);
  assert.equal(save.load(context).save.transports.boat, null);
  save.write({ ...state, transports: {
    plane: { ...state.transports.plane, yaw: Number.NaN },
    boat: { ...state.transports.boat, condition: -12 },
  } });
  assert.equal(save.load(context).save.transports.plane, null);
  assert.equal(save.load(context).save.transports.boat.condition, 0);
});

test('cash is rounded, bounded and defaults safely for legacy data', () => {
  const storage = new MemoryStorage(), save = new SaveSystem({ storage });
  save.write({ ...state, cash: 123.7 });
  assert.equal(save.load(context).save.cash, 124);
  save.write({ ...state, cash: -50 });
  assert.equal(save.load(context).save.cash, 0);
  save.write({ ...state, cash: 1_000_000_000 });
  assert.equal(save.load(context).save.cash, 99_999_999);
});

test('health is bounded and old saves default to full health', () => {
  const storage = new MemoryStorage(), save = new SaveSystem({ storage });
  save.write({ ...state, health: 73.4 });
  assert.equal(save.load(context).save.health, 73);
  save.write({ ...state, health: 130 });
  assert.equal(save.load(context).save.health, 100);
  save.write({ ...state, health: undefined });
  assert.equal(save.load(context).save.health, 100);
});

test('repeatable trial kind and elapsed time survive save normalization', () => {
  const storage = new MemoryStorage(), save = new SaveSystem({ storage });
  save.write({ ...state, mission: { ...state.mission, kind: 'boatTrial', elapsedSeconds: 43.7 } });
  assert.equal(save.load(context).save.mission.kind, 'boatTrial');
  assert.equal(save.load(context).save.mission.elapsedSeconds, 43.7);
});

test('vehicle state is bounded and malformed or unknown classes are discarded safely', () => {
  const storage = new MemoryStorage(), writer = new SaveSystem({ storage });
  writer.write({ ...state, vehicle: { ...state.vehicle, classId: 'hovercraft', condition: 300 } });
  assert.equal(new SaveSystem({ storage }).load(context).save.vehicle, null);
  writer.write({ ...state, vehicle: { ...state.vehicle, x: 120 } });
  assert.equal(new SaveSystem({ storage }).load(context).save.vehicle, null);
  writer.write({ ...state, vehicle: { ...state.vehicle, condition: 130 } });
  assert.equal(new SaveSystem({ storage }).load(context).save.vehicle.condition, 100);
});

test('vehicle ownership survives save normalization with source IDs validated by owner', () => {
  const storage = new MemoryStorage(), save = new SaveSystem({ storage });
  save.write({ ...state, vehicle: { ...state.vehicle, owner: 'npc-traffic', sourceId: 'npc-traffic-8' } });
  assert.equal(save.load(context).save.vehicle.owner, 'npc-traffic');
  assert.equal(save.load(context).save.vehicle.sourceId, 'npc-traffic-8');
  save.write({ ...state, vehicle: { ...state.vehicle, owner: 'parked-fleet', sourceId: 'parked-001', sourceSite: { x: 10, z: 20 } } });
  assert.equal(save.load(context).save.vehicle.sourceId, 'parked-001');
  assert.deepEqual(save.load(context).save.vehicle.sourceSite, { x: 10, z: 20 });
  save.write({ ...state, vehicle: { ...state.vehicle, owner: 'npc-traffic', sourceId: 'parked-001' } });
  assert.equal(save.load(context).save.vehicle.owner, 'saved-player-vehicle');
  assert.equal('sourceId' in save.load(context).save.vehicle, false);
});

test('save rejects a different world or out-of-bounds location without deleting the record', () => {
  const storage = new MemoryStorage();
  new SaveSystem({ storage }).write(state);
  const original = storage.getItem(SAVE_KEY);
  assert.equal(new SaveSystem({ storage }).load({ ...context, worldSeed: 'other-seed' }).issue, 'world');
  assert.equal(storage.getItem(SAVE_KEY), original);
  const invalid = { ...state, player: { x: 101, z: 0 } };
  assert.equal(new SaveSystem({ storage }).write(invalid).ok, true);
  assert.equal(new SaveSystem({ storage }).load(context).issue, 'location');
});

test('malformed JSON is reported and left intact for recovery', () => {
  const storage = new MemoryStorage();
  storage.setItem(SAVE_KEY, '{broken');
  const result = new SaveSystem({ storage }).load(context);
  assert.equal(result.issue, 'malformed');
  assert.equal(storage.getItem(SAVE_KEY), '{broken');
});

test('quota and unavailable storage fail without throwing', () => {
  const quotaStorage = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem() {} };
  assert.deepEqual(new SaveSystem({ storage: quotaStorage }).write(state), { ok: false, issue: 'quota' });
  assert.equal(new SaveSystem({ storage: null }).load(context).issue, 'unavailable');
});

test('route completions and fastest trial persist and malformed records are discarded',async()=>{
  const {recordFinish,activitySummary}=await import('../src/systems/activity-records.mjs');
  const records={invalid:{wins:2},photo:{wins:-1},boatTrial:{wins:1,best:-2}};
  for(const elapsedSeconds of [40,28,36])recordFinish(records,{kind:'footTrial',elapsedSeconds});
  recordFinish(records,{kind:'rescue'});
  const storage=new MemoryStorage(), writer=new SaveSystem({storage});
  assert.ok(writer.write({...state,records}).ok);
  const loaded=writer.load(context).save.records;
  assert.deepEqual(loaded,{rescue:{wins:1},footTrial:{wins:3,best:28},boatTrial:{wins:1}});
  assert.equal(activitySummary(loaded),'1/8 regional routes complete · Foot 28.0 s');
  assert.ok(writer.write(state).ok);
  assert.deepEqual(writer.load(context).save.records,{});
});
