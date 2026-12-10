import {
  BUILDING_PARCELS,
  SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS,
  parcelIntersectsCircle,
} from './buildings.mjs';
import { DESTINATIONS } from './destinations.mjs';
import { isWorldLand, isWorldRoad, worldElevation } from './manifest.mjs';
import { chunkAddress } from './grid.mjs';
import { DOWNTOWN_CIVIC_BOUNDARY_RADIUS, DOWNTOWN_CIVIC_CENTER } from './downtown-civic-plaza.mjs';
import { SAN_AMARO_ROUNDABOUT_CENTER, SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS } from './san-amaro-roundabout.mjs';

export const LANDMARK_STYLES = Object.freeze([
  'civic-tower', 'art-deco', 'hangar', 'marina', 'lookout', 'barn', 'lighthouse', 'arena',
]);

function landmarkDestinations() {
  const authored = DESTINATIONS.filter(destination => destination.category === 'landmark');
  const additionalRegions = ['ocean-drive', 'port-azure', 'starfish-key', 'san-amaro-airfield', 'redstone', 'northern-range', 'pinewood', 'silver-lake', 'west-cape', 'palm-heights', 'golden-valley'];
  const additions = additionalRegions.map(regionId => DESTINATIONS.find(destination => destination.regionId === regionId && destination.category !== 'landmark'));
  return [...authored, ...additions.filter(Boolean)];
}

const parcelCells = new Map();
for (const parcel of BUILDING_PARCELS) {
  const [x, z] = parcel.center;
  const key = `${Math.floor(x / 50)},${Math.floor(z / 50)}`;
  const cell = parcelCells.get(key) ?? [];
  cell.push(parcel);
  parcelCells.set(key, cell);
}


function parcelClear(x, z, width, depth) {
  const cellX = Math.floor(x / 50), cellZ = Math.floor(z / 50);
  for (let dz = -3; dz <= 3; dz += 1) {
    for (let dx = -3; dx <= 3; dx += 1) {
      for (const parcel of parcelCells.get(`${cellX + dx},${cellZ + dz}`) ?? []) {
        const [px, pz] = parcel.center;
        if (Math.abs(x - px) < (width + parcel.width) / 2 + 4 && Math.abs(z - pz) < (depth + parcel.depth) / 2 + 4) return false;
      }
    }
  }
  return true;
}

function clearsDowntownCivicGarden(x, z, width, depth) {
  const [centerX, centerZ] = DOWNTOWN_CIVIC_CENTER;
  const clearanceRadius = DOWNTOWN_CIVIC_BOUNDARY_RADIUS + Math.hypot(width, depth) / 2 + 5;
  return Math.hypot(x - centerX, z - centerZ) >= clearanceRadius;
}


function stableOffset(id) {
  let hash = 2166136261;
  for (const character of id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0) / 0x1_0000_0000 * Math.PI * 2;
}

function landmarkStyle(destination, index) {
  if (destination.regionId === 'golden-valley') return 'barn';
  return LANDMARK_STYLES[index % LANDMARK_STYLES.length];
}

function landmarkDimensions(destination, index) {
  if (destination.regionId === 'golden-valley') {
    return destination.name === 'Golden Valley Farmstand'
      ? { width: 18, depth: 13, height: 7 }
      : { width: 25, depth: 19, height: 10 };
  }
  return {
    width: [42, 34, 58, 48, 30, 52, 26, 64][index % 8],
    depth: [38, 32, 46, 52, 28, 44, 30, 58][index % 8],
    height: [34, 22, 18, 16, 28, 20, 31, 24][index % 8],
  };
}

export function generateLandmarks() {
  const placed = [];
  for (const [index, destination] of landmarkDestinations().entries()) {
    const style = landmarkStyle(destination, index);
    const { width, depth, height } = landmarkDimensions(destination, index);
    const [cx, cz] = destination.center;
    const baseAngle = stableOffset(destination.id);
    let position = null;
    for (let radius = 30; radius <= 650 && !position; radius += 20) {
      for (let spoke = 0; spoke < 16; spoke += 1) {
        const angle = baseAngle + spoke * Math.PI / 8;
        const x = cx + Math.cos(angle) * radius;
        const z = cz + Math.sin(angle) * radius;
        if (!clearsDowntownCivicGarden(x, z, width, depth)) continue;
        if (destination.regionId === 'san-amaro-airfield'
            && parcelIntersectsCircle({ center: [x, z], width, depth, rotation: 0 },
              SAN_AMARO_ROUNDABOUT_CENTER,
              SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS + SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS)) continue;
        if (!isWorldLand(x, z) || isWorldRoad(x, z, Math.hypot(width, depth) / 2 + 8)) continue;
        if (!parcelClear(x, z, width, depth)) continue;
        if (placed.some(other => Math.abs(x - other.center[0]) < (width + other.width) / 2 + 8 && Math.abs(z - other.center[1]) < (depth + other.depth) / 2 + 8)) continue;
        position = [x, z];
        break;
      }
    }
    if (!position) throw new Error(`Could not place landmark for ${destination.name}`);
    const [x, z] = position;
    const chunk = chunkAddress(x, z);
    if (!chunk) throw new Error(`Landmark ${destination.name} fell outside the world grid`);
    placed.push(Object.freeze({
      id: `landmark-v1-${destination.id}`,
      name: destination.name,
      regionId: destination.regionId,
      destinationId: destination.id,
      style,
      center: Object.freeze(position),
      width,
      depth,
      height,
      elevation: worldElevation(x, z),
      chunk: `${chunk.column}:${chunk.row}`,
    }));
  }
  return Object.freeze(placed);
}

export const LANDMARKS = generateLandmarks();
