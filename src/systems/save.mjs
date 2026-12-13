import { routes } from './regional-activities.mjs';
import { VEHICLE_CLASSES } from '../gameplay/vehicle-classes.mjs';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'vibecodinggta-save';
export const SETTINGS_KEY = 'vibecodinggta-settings-v1';
export const DEFAULT_CONTROLS = Object.freeze({ forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD' });
export const DEFAULT_SETTINGS = Object.freeze({ vehicleVolume: 75, cameraSensitivity: 100, quality: 'high', reduceMotion: false, reduceMotionAuto: true, controls: DEFAULT_CONTROLS });

const MAX_COLLECTION_ITEMS = 500;
const MAX_TEXT_LENGTH = 160;
const MAX_CASH = 99_999_999;
const MISSION_KINDS = new Set([...routes.keys(), 'coast', 'streetcar', 'lighthouse', 'harbor', 'boatRun', 'range', 'airMail', 'footTrial', 'carTrial', 'boatTrial']);
const CONTROL_ACTIONS = Object.keys(DEFAULT_CONTROLS);
const CONTROL_CODE = /^(?:Key[A-Z]|Arrow(?:Up|Down|Left|Right))$/;
const RESERVED_CONTROL_CODES = new Set(['KeyC','KeyE','KeyF','KeyG','KeyH','KeyM','KeyQ','KeyR','KeyT','KeyV','KeyX']);
const VEHICLE_CLASS_IDS = new Set(VEHICLE_CLASSES.map(vehicle => vehicle.id));
const VEHICLE_OWNERS = new Set(['starter', 'player-starter', 'parked-fleet', 'npc-traffic', 'saved-player-vehicle']);

function cleanNames(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(name => typeof name === 'string' && name.length > 0 && name.length <= 80))]
    .slice(0, MAX_COLLECTION_ITEMS);
}

function cleanMission(value) {
  if (value == null) return null;
  if (!value || typeof value !== 'object' || !MISSION_KINDS.has(value.kind)) return null;
  if (routes.has(value.kind) && (!Number.isInteger(value.stage) || value.stage < 0
      || value.stage >= routes.get(value.kind).stops.length)) return null;
  const destination = value.destination;
  if (!destination || !Number.isFinite(destination.x) || !Number.isFinite(destination.z)) return null;
  const text = key => typeof value[key] === 'string' ? value[key].slice(0, MAX_TEXT_LENGTH) : '';
  return {
    ...(routes.has(value.kind) ? {stage:value.stage,failed:Boolean(value.failed)} : {}),
    kind: value.kind,
    started: Boolean(value.started),
    completed: Boolean(value.completed),
    destination: { x: destination.x, z: destination.z },
    objectiveName: text('objectiveName'),
    title: text('title'),
    detail: text('detail'),
    state: text('state'),
    elapsedSeconds: Number.isFinite(value.elapsedSeconds) ? Math.max(0, Math.min(86400, value.elapsedSeconds)) : 0,
  };
}

function cleanVehicle(value, bounds) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || !Number.isFinite(value.x) || !Number.isFinite(value.z) || !Number.isFinite(value.yaw)
    || !VEHICLE_CLASS_IDS.has(value.classId)) return null;
  if (bounds && (value.x < bounds.minX || value.x > bounds.maxX || value.z < bounds.minZ || value.z > bounds.maxZ)) return null;
  const condition = Number.isFinite(value.condition) ? Math.round(Math.max(0, Math.min(100, value.condition))) : 100;
  const vehicle = { x: value.x, z: value.z, yaw: value.yaw, classId: value.classId, condition };
  if (VEHICLE_OWNERS.has(value.owner)) vehicle.owner = value.owner;
  const sourcePattern = value.owner === 'npc-traffic' ? /^npc-traffic-\d+$/
    : value.owner === 'parked-fleet' ? /^parked-\d{3}$/ : null;
  if (sourcePattern && typeof value.sourceId === 'string' && value.sourceId.length <= 80
    && sourcePattern.test(value.sourceId)) vehicle.sourceId = value.sourceId;
  if (value.owner === 'parked-fleet' && vehicle.sourceId && Number.isFinite(value.sourceSite?.x) && Number.isFinite(value.sourceSite?.z)
    && (!bounds || (value.sourceSite.x >= bounds.minX && value.sourceSite.x <= bounds.maxX && value.sourceSite.z >= bounds.minZ && value.sourceSite.z <= bounds.maxZ))) {
    vehicle.sourceSite = { x: value.sourceSite.x, z: value.sourceSite.z };
  }
  if (sourcePattern && !vehicle.sourceId) vehicle.owner = 'saved-player-vehicle';
  return vehicle;
}

function cleanTransport(value, bounds) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || !Number.isFinite(value.x) || !Number.isFinite(value.z) || !Number.isFinite(value.yaw)) return null;
  if (bounds && (value.x < bounds.minX || value.x > bounds.maxX || value.z < bounds.minZ || value.z > bounds.maxZ)) return null;
  return {
    x: value.x,
    z: value.z,
    yaw: value.yaw,
    condition: Number.isFinite(value.condition) ? Math.round(Math.max(0, Math.min(100, value.condition))) : 100,
  };
}

function cleanTransports(value, bounds) {
  return {
    plane: cleanTransport(value?.plane, bounds),
    boat: cleanTransport(value?.boat, bounds),
  };
}

export function normalizeSettings(value) {
  const vehicleVolume = Number.isFinite(value?.vehicleVolume)
    ? Math.round(Math.max(0, Math.min(100, value.vehicleVolume)))
    : DEFAULT_SETTINGS.vehicleVolume;
  const cameraSensitivity = Number.isFinite(value?.cameraSensitivity)
    ? Math.round(Math.max(25, Math.min(200, value.cameraSensitivity)))
    : DEFAULT_SETTINGS.cameraSensitivity;
  const quality = ['low', 'medium', 'high'].includes(value?.quality) ? value.quality : DEFAULT_SETTINGS.quality;
  let controls = { ...DEFAULT_CONTROLS };
  if (value?.controls && typeof value.controls === 'object' && !Array.isArray(value.controls)) {
    const candidate = Object.fromEntries(CONTROL_ACTIONS.map(action => [action, value.controls[action]]));
    const codes = Object.values(candidate);
    if (codes.every(code => typeof code === 'string' && CONTROL_CODE.test(code) && !RESERVED_CONTROL_CODES.has(code))
      && new Set(codes).size === CONTROL_ACTIONS.length) controls = candidate;
  }
  const reduceMotion = value?.reduceMotion === true;
  const reduceMotionAuto = typeof value?.reduceMotionAuto === 'boolean' ? value.reduceMotionAuto : !Object.hasOwn(value ?? {}, 'reduceMotion');
  return { vehicleVolume, cameraSensitivity, quality, reduceMotion, reduceMotionAuto, controls };
}

export function normalizeSave(value, expected = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { save: null, issue: 'malformed' };
  if (value.version !== SAVE_VERSION) return { save: null, issue: 'version' };
  if (typeof value.worldId !== 'string' || value.worldId !== expected.worldId
    || value.worldSeed !== expected.worldSeed) return { save: null, issue: 'world' };
  const player = value.player;
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.z)) return { save: null, issue: 'location' };
  const bounds = expected.bounds;
  if (bounds && (player.x < bounds.minX || player.x > bounds.maxX || player.z < bounds.minZ || player.z > bounds.maxZ)) {
    return { save: null, issue: 'location' };
  }
  return {
    issue: null,
    save: {
      version: SAVE_VERSION,
      worldId: value.worldId,
      worldSeed: value.worldSeed,
      savedAt: Number.isFinite(value.savedAt) ? value.savedAt : 0,
      player: { x: player.x, z: player.z },
      vehicle: cleanVehicle(value.vehicle, bounds),
      transports: cleanTransports(value.transports, bounds),
      cash: Number.isFinite(value.cash) ? Math.round(Math.max(0, Math.min(MAX_CASH, value.cash))) : 0,
      health: Number.isFinite(value.health) ? Math.round(Math.max(0, Math.min(100, value.health))) : 100,
      discoveries: cleanNames(value.discoveries),
      visitedInteriors: cleanNames(value.visitedInteriors),
      mission: cleanMission(value.mission),
      settings: normalizeSettings(value.settings),
    },
  };
}

export class SaveSystem {
  constructor({ storage, key = SAVE_KEY, now = Date.now } = {}) {
    this.key = key;
    this.now = now;
    this.issue = null;
    if (storage !== undefined) this.storage = storage;
    else {
      try { this.storage = globalThis.localStorage; }
      catch { this.storage = null; }
    }
  }

  load(expected) {
    this.issue = null;
    if (!this.storage) return { save: null, issue: 'unavailable' };
    let serialized;
    try { serialized = this.storage.getItem(this.key); }
    catch { this.issue = 'unavailable'; return { save: null, issue: this.issue }; }
    if (serialized == null) return { save: null, issue: null };
    let value;
    try { value = JSON.parse(serialized); }
    catch { this.issue = 'malformed'; return { save: null, issue: this.issue }; }
    const result = normalizeSave(value, expected);
    this.issue = result.issue;
    return result;
  }

  write(state) {
    if (!this.storage) return { ok: false, issue: 'unavailable' };
    const value = {
      version: SAVE_VERSION,
      worldId: state.worldId,
      worldSeed: state.worldSeed,
      savedAt: this.now(),
      player: state.player,
      vehicle: state.vehicle,
      transports: state.transports,
      cash: state.cash,
      health: state.health,
      discoveries: state.discoveries,
      visitedInteriors: state.visitedInteriors,
      mission: state.mission,
      settings: state.settings,
    };
    const normalized = normalizeSave(value, { worldId: state.worldId, worldSeed: state.worldSeed });
    if (!normalized.save) return { ok: false, issue: normalized.issue };
    try {
      this.storage.setItem(this.key, JSON.stringify(normalized.save));
      this.issue = null;
      return { ok: true, save: normalized.save };
    } catch {
      this.issue = 'quota';
      return { ok: false, issue: this.issue };
    }
  }

  clear() {
    if (!this.storage) return { ok: false, issue: 'unavailable' };
    try { this.storage.removeItem(this.key); this.issue = null; return { ok: true }; }
    catch { this.issue = 'unavailable'; return { ok: false, issue: this.issue }; }
  }
}
