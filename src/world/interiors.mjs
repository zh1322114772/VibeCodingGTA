import { isWorldLand, isWorldRoad } from './manifest.mjs';
import { LANDMARKS } from './landmarks.mjs';

const PUBLIC_INTERIOR_NAMES = Object.freeze([
  'Civic Plaza Hall', 'Marquee Lounge', 'Aquarium Gallery', 'Harbor Office', 'Terrace Clubhouse',
  'Key Resort Lobby', 'Aviation Exhibit', 'Westbrook School Hall', 'Farmstand Market', 'Silver Lake Boathouse',
]);

function makeEntrance(landmark, index) {
  if (landmark.regionId === 'golden-valley') {
    // The farmstand facade has its storefront on the eastern side.
    const direction = [1, 0];
    const entrance = [landmark.center[0] + landmark.width / 2 + 2, landmark.center[1]];
    if (isWorldLand(...entrance) && !isWorldRoad(...entrance, 1.5)) return { entrance, direction };
    throw new Error('Golden Valley Farmstand entrance is not safely accessible');
  }
  if (landmark.regionId === 'westbrook') {
    // The school facade has a centered doorway on each Z-facing side.
    const direction = [0, -1];
    const entrance = [landmark.center[0], landmark.center[1] - landmark.depth / 2 - 2];
    if (isWorldLand(...entrance) && !isWorldRoad(...entrance, 1.5)) return { entrance, direction };
    throw new Error('Westbrook School entrance is not safely accessible');
  }
  const baseAngle = (index * 2.399963229728653) % (Math.PI * 2);
  const radius = Math.max(landmark.width, landmark.depth) / 2 + 9;
  for (let step = 0; step < 16; step += 1) {
    const angle = baseAngle + step * Math.PI / 8;
    const direction = [Math.cos(angle), Math.sin(angle)];
    const entrance = [landmark.center[0] + direction[0] * radius, landmark.center[1] + direction[1] * radius];
    if (isWorldLand(...entrance) && !isWorldRoad(...entrance, 1.5)) return { entrance, direction };
  }
  throw new Error(`Could not place public entrance at ${landmark.name}`);
}

export const PUBLIC_INTERIORS = Object.freeze(LANDMARKS.slice(0, 10).map((landmark, index) => {
  const { entrance, direction } = makeEntrance(landmark, index);
  return Object.freeze({
    id: `interior-v1-${landmark.id}`,
    name: PUBLIC_INTERIOR_NAMES[index],
    service: landmark.regionId === 'golden-valley' ? 'first-aid' : null,
    landmarkId: landmark.id,
    landmarkName: landmark.name,
    regionId: landmark.regionId,
    center: landmark.center,
    entrance: Object.freeze(entrance),
    direction: Object.freeze(direction),
    width: Math.max(10, Math.min(18, landmark.width * 0.52)),
    depth: Math.max(9, Math.min(14, landmark.depth * 0.5)),
    wallHeight: 4.4,
    elevation: landmark.elevation,
  });
}));

export function interiorLocalPoint(interior, x, z) {
  const yaw = Math.atan2(-interior.direction[1], interior.direction[0]);
  const dx = x - interior.center[0];
  const dz = z - interior.center[1];
  return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
}

export function interiorWorldPoint(interior, x, z) {
  const yaw = Math.atan2(-interior.direction[1], interior.direction[0]);
  return {
    x: interior.center[0] + x * Math.cos(yaw) + z * Math.sin(yaw),
    z: interior.center[1] - x * Math.sin(yaw) + z * Math.cos(yaw),
  };
}

export function clampInteriorPoint(interior, x, z, radius = 0.48) {
  const local = interiorLocalPoint(interior, x, z);
  const maxX = interior.width / 2 - radius;
  return interiorWorldPoint(interior,
    Math.min(maxX, Math.max(-maxX, local.x)),
    Math.min(interior.depth / 2 - radius, Math.max(-interior.depth / 2 + radius, local.z)),
  );
}

export function isAtInteriorDoor(interior, x, z, tolerance = 1.4) {
  const local = interiorLocalPoint(interior, x, z);
  return local.x >= interior.width / 2 - tolerance
    && local.x <= interior.width / 2 + 0.2
    && Math.abs(local.z) <= 0.9;
}

export function nearestInteriorEntrance(interiors, x, z, radius = 6) {
  let nearest = null;
  let nearestDistance = radius;
  for (const interior of interiors) {
    const distance = Math.hypot(x - interior.entrance[0], z - interior.entrance[1]);
    if (distance <= nearestDistance) {
      nearest = interior;
      nearestDistance = distance;
    }
  }
  return nearest ? { interior: nearest, distance: nearestDistance } : null;
}
