import { blocksVehicle, blocksWalking } from '../world/building-collision.mjs';
import { getVehicleBodyStyle } from './vehicle-body-styles.mjs';
import { getVehicleClass } from './vehicle-classes.mjs';
import {
  getVehicleMeshProfile,
  VEHICLE_BODY_BEVEL_SIZE,
  VEHICLE_BODY_BEVEL_THICKNESS,
} from './vehicle-mesh-profiles.mjs';

const COLLISION_MARGIN_METERS = 0.06;

// These local footprints mirror the boxes placed by updateParkedFleet in
// main.js. Keep every visible body, cabin, trim, accessory, and wheel inside
// the same oriented obstacle used by player/car movement and vehicle exits.
export function parkedVehicleFootprintParts(site) {
  if (!site || !Number.isFinite(site.x) || !Number.isFinite(site.z))
    throw new TypeError('Parked vehicle collision needs a finite world position');

  const vehicle = getVehicleClass(site.classId);
  const style = getVehicleBodyStyle(vehicle.id);
  const meshProfile = getVehicleMeshProfile(vehicle.id);
  const { widthScale: w, heightScale: h, lengthScale: l } = vehicle;
  const parts = [];
  const add = (name, x, y, z, width, height, depth) => {
    if (![x, y, z, width, height, depth].every(Number.isFinite)
        || width < 0 || height < 0 || depth < 0)
      throw new TypeError(`Invalid parked vehicle footprint part: ${name}`);
    parts.push({ name, x, y, z, width, height, depth });
  };

  const addProfile = (name, points, width) => {
    const minY = Math.min(...points.map(([, y]) => y));
    const maxY = Math.max(...points.map(([, y]) => y));
    const minZ = Math.min(...points.map(([z]) => z));
    const maxZ = Math.max(...points.map(([z]) => z));
    add(name, 0, (minY + maxY) * h / 2, (minZ + maxZ) * l / 2,
      (width + VEHICLE_BODY_BEVEL_THICKNESS * 2) * w,
      (maxY - minY + VEHICLE_BODY_BEVEL_SIZE * 2) * h,
      (maxZ - minZ + VEHICLE_BODY_BEVEL_SIZE * 2) * l);
  };
  addProfile('body-profile', meshProfile.body, style.body[0]);
  addProfile('cabin-profile', meshProfile.cabin, style.cabin[0]);
  add('windscreen', 0, style.glassY * h,
    (style.cabinZ - style.cabin[2] / 2 - 0.035) * l,
    style.cabin[0] * 0.82 * w, style.glass[1] * 0.72 * h, 0.06 * l);

  const sideGlassX = Math.max(style.cabin[0], style.body[0]) / 2 + 0.04;
  for (const side of [-1, 1])
    add(`side-glass-${side}`, side * sideGlassX * w, style.glassY * h, style.cabinZ * l,
      0.075 * w, style.glass[1] * 0.82 * h, style.glass[2] * 0.68 * l);

  style.extras.forEach((extra, index) =>
    add(`extra-${index}`, extra.position[0] * w, extra.position[1] * h, extra.position[2] * l,
      extra.size[0] * w, extra.size[1] * h, extra.size[2] * l));

  for (const side of [-1, 1]) for (const end of [-1, 1])
    add(`wheel-${side}-${end}`, side * 0.94 * w, 0.34 * h, end * 1.18 * l,
      0.25 * w, 0.62 * h, 0.62 * h);

  return parts;
}

export function parkedVehicleCollisionVolume(site, padding = COLLISION_MARGIN_METERS, groundY = site?.groundY ?? 0) {
  if (!Number.isFinite(padding) || padding < 0)
    throw new RangeError('Parked vehicle collision padding must be non-negative');
  if (!Number.isFinite(groundY)) throw new RangeError('Parked vehicle ground height must be finite');

  const yaw = Number.isFinite(site.yaw) ? site.yaw : 0;
  const parts = parkedVehicleFootprintParts(site);
  const minX = Math.min(...parts.map(part => part.x - part.width / 2));
  const maxX = Math.max(...parts.map(part => part.x + part.width / 2));
  const minZ = Math.min(...parts.map(part => part.z - part.depth / 2));
  const maxZ = Math.max(...parts.map(part => part.z + part.depth / 2));
  const minY = groundY + Math.min(...parts.map(part => part.y - part.height / 2));
  const maxY = groundY + Math.max(...parts.map(part => part.y + part.height / 2));
  const localX = (minX + maxX) / 2;
  const localZ = (minZ + maxZ) / 2;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);

  return {
    x: site.x + cos * localX + sin * localZ,
    z: site.z - sin * localX + cos * localZ,
    width: maxX - minX + padding * 2,
    depth: maxZ - minZ + padding * 2,
    rotation: yaw,
    y: minY,
    h: maxY - minY,
  };
}

export function blocksWalkingAgainstParkedVehicle(site, x, z, radius = 0.48, actor = null, groundY = site?.groundY ?? 0) {
  return blocksWalking(parkedVehicleCollisionVolume(site, COLLISION_MARGIN_METERS, groundY), x, z, radius, actor);
}

export function blocksVehicleAgainstParkedVehicle(
  site, x, z, vehicle, yaw = 0, padding = 0.2, actor = null, groundY = site?.groundY ?? 0,
) {
  return blocksVehicle(parkedVehicleCollisionVolume(site, COLLISION_MARGIN_METERS, groundY), x, z, vehicle, yaw, padding, actor);
}
