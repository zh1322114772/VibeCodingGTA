import { isWorldLand, isWorldRoad } from './manifest.mjs';
import { LANDMARKS } from './landmarks.mjs';

const PUBLIC_INTERIOR_NAMES = Object.freeze([
  'Civic Plaza Hall', 'Marquee Lounge', 'Aquarium Gallery', 'Harbor Office', 'Terrace Clubhouse',
  'Key Resort Lobby', 'Aviation Exhibit', 'Farmstand Market', 'Switchback Lodge', 'Silver Lake Boathouse',
]);

function makeEntrance(landmark, index) {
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
