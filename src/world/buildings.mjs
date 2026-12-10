import { WORLD_MANIFEST, ROAD_EDGES, isWorldLand, isWorldRoad, worldToLegacy } from './manifest.mjs';
import { SAN_AMARO_ROUNDABOUT_CENTER, SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS } from './san-amaro-roundabout.mjs';
import {
  DOWNTOWN_CIVIC_BOUNDARY_RADIUS,
  DOWNTOWN_CIVIC_BUILDING_CLEARANCE,
  DOWNTOWN_CIVIC_CENTER,
  DOWNTOWN_CIVIC_ROUNDABOUT_ID,
} from './downtown-civic-plaza.mjs';
import { WESTBROOK_STREETS } from './westbrook-roads.mjs';
import { createRoadCorridorIndex, isRoadCorridorClear, roadHalfWidth } from './road-surface.mjs';
import { residentialHouseLayout } from './residential-architecture.mjs';
import { renderedLocalOffsetToWorld } from './map-geometry.mjs';

const ROAD_CORRIDORS = Object.freeze(ROAD_EDGES.map(road => Object.freeze({
  road,
  minX: Math.min(...road.points.map(([x]) => x)),
  maxX: Math.max(...road.points.map(([x]) => x)),
  minZ: Math.min(...road.points.map(([, z]) => z)),
  maxZ: Math.max(...road.points.map(([, z]) => z)),
  halfWidth: roadHalfWidth(road),
})));

export const BUILDING_HUBS = Object.freeze([
  Object.freeze({ id: 'downtown', center: [1000, 1300], developmentRadii: [850, 780], style: 'urban', kits: ['office-tower', 'midrise-commercial', 'midrise-commercial', 'apartment', 'art-deco'] }),
  Object.freeze({ id: 'neon-mile', center: [2000, 2000], developmentRadii: [760, 760], style: 'artdeco', kits: ['office-tower', 'art-deco', 'art-deco', 'midrise-commercial', 'apartment'] }),
  Object.freeze({ id: 'port-azure', center: [0, 3300], developmentRadii: [560, 460], style: 'industrial', kits: ['industrial', 'industrial', 'industrial', 'midrise-commercial'] }),
  Object.freeze({ id: 'westbrook', center: [-1600, 1000], developmentRadii: [950, 950], style: 'suburban', kits: ['detached-house', 'apartment'] }),
  Object.freeze({ id: 'palm-heights', center: [1300, 200], developmentRadii: [950, 850], style: 'suburban', kits: ['detached-house', 'detached-house', 'detached-house', 'detached-house', 'apartment', 'resort'] }),
  Object.freeze({ id: 'golden-valley', center: [-3000, -400], developmentRadii: [800, 700], style: 'farm', kits: ['rural', 'rural', 'rural', 'midrise-commercial'] }),
  Object.freeze({ id: 'redstone', center: [-3400, -2600], developmentRadii: [800, 700], style: 'desert', kits: ['art-deco', 'resort'] }),
  Object.freeze({ id: 'san-amaro-airfield', center: [2400, -900], developmentRadii: [800, 900], style: 'industrial', kits: ['industrial', 'industrial', 'office-tower'] }),
  Object.freeze({ id: 'starfish-key', center: [4000, 3800], developmentRadii: [550, 460], style: 'suburban', kits: ['resort', 'detached-house'] }),
  Object.freeze({ id: 'pinewood', center: [2000, -2800], developmentRadii: [800, 650], style: 'suburban', kits: ['rural', 'detached-house'] }),
  Object.freeze({ id: 'silver-lake', center: [-1400, -2000], developmentRadii: [800, 650], style: 'farm', kits: ['rural', 'resort'] }),
  Object.freeze({ id: 'west-cape', center: [-3300, 2800], developmentRadii: [650, 400], style: 'suburban', kits: ['detached-house', 'apartment'] }),
  Object.freeze({ id: 'northern-range', center: [100, -3400], developmentRadii: [800, 650], style: 'farm', kits: ['rural', 'resort'] }),
]);

// Keep building footprints out of the raised central island and give drivers
// an 8 m clear sight/safety apron around it. Authored entry roads are checked
// independently through the shared road-corridor clearance below.
export const SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS = 8;

const BUILDING_KIT_HEIGHTS = Object.freeze({
  'office-tower': [28, 46],
  'midrise-commercial': [12, 22],
  'art-deco': [14, 27],
  'detached-house': [5, 9],
  apartment: [12, 25],
  industrial: [8, 21],
  rural: [4, 10],
  resort: [8, 18],
});

export function roofSilhouetteAllowance(parcel) {
  if (parcel.kit === 'detached-house' || parcel.kit === 'rural') {
    return Math.max(1.2, parcel.width * 0.5 * Math.tan(Math.PI / 8) + 0.45);
  }
  if (parcel.kit === 'art-deco') return 2.8;
  if (parcel.kit === 'office-tower') return 2.1;
  return parcel.roofVariant?.endsWith('parapet') ? 0.9 : 0.8;
}

function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function stableSeed(seed, text) {
  let hash = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function parcelFootprintsOverlap(first, second) {
  const [firstX, firstZ] = first.center, [secondX, secondZ] = second.center;
  if (![firstX, firstZ, secondX, secondZ, first.width, first.depth, first.rotation, second.width, second.depth, second.rotation].every(Number.isFinite)
      || first.width <= 0 || first.depth <= 0 || second.width <= 0 || second.depth <= 0) {
    throw new RangeError('Parcel footprints need finite centers, dimensions, and rotations');
  }

  // Source-world parcel corners use rotatedFootprintCorners' convention:
  // local +X is [cos(yaw), -sin(yaw)] and local +Z is [sin(yaw), cos(yaw)].
  // Use those same width/depth axes for both rectangles and SAT projections.
  const firstAngle = first.rotation, secondAngle = second.rotation;
  const axes = [
    [Math.cos(firstAngle), -Math.sin(firstAngle)],
    [Math.sin(firstAngle), Math.cos(firstAngle)],
    [Math.cos(secondAngle), -Math.sin(secondAngle)],
    [Math.sin(secondAngle), Math.cos(secondAngle)],
  ];
  const dx = secondX - firstX, dz = secondZ - firstZ;
  for (const [axisX, axisZ] of axes) {
    const separation = Math.abs(dx * axisX + dz * axisZ);
    const firstWidthAxis = Math.abs(Math.cos(firstAngle) * axisX - Math.sin(firstAngle) * axisZ);
    const firstDepthAxis = Math.abs(Math.sin(firstAngle) * axisX + Math.cos(firstAngle) * axisZ);
    const secondWidthAxis = Math.abs(Math.cos(secondAngle) * axisX - Math.sin(secondAngle) * axisZ);
    const secondDepthAxis = Math.abs(Math.sin(secondAngle) * axisX + Math.cos(secondAngle) * axisZ);
    const reach = firstWidthAxis * first.width / 2 + firstDepthAxis * first.depth / 2
      + secondWidthAxis * second.width / 2 + secondDepthAxis * second.depth / 2;
    if (separation >= reach - 1e-7) return false;
  }
  return true;
}

/** Return whether a rotated parcel footprint touches a circle in source-world coordinates. */
export function parcelIntersectsCircle(parcel, center, radius) {
  if (!Array.isArray(parcel?.center) || parcel.center.length !== 2
      || !Array.isArray(center) || center.length !== 2
      || ![...parcel.center, ...center, parcel.width, parcel.depth, parcel.rotation, radius].every(Number.isFinite)
      || parcel.width <= 0 || parcel.depth <= 0 || radius < 0) {
    throw new RangeError('Parcel-circle checks need finite centers, dimensions, rotation, and non-negative radius');
  }

  const [parcelX, parcelZ] = parcel.center;
  const [circleX, circleZ] = center;
  const dx = circleX - parcelX, dz = circleZ - parcelZ;
  const cosine = Math.cos(parcel.rotation), sine = Math.sin(parcel.rotation);
  const localX = cosine * dx - sine * dz;
  const localZ = sine * dx + cosine * dz;
  const outsideX = Math.max(Math.abs(localX) - parcel.width / 2, 0);
  const outsideZ = Math.max(Math.abs(localZ) - parcel.depth / 2, 0);
  return outsideX * outsideX + outsideZ * outsideZ <= radius * radius + 1e-9;
}

/** Return whether a parcel's rotated footprint overlaps any paved road corridor. */
export function parcelIntersectsRoads(parcel, roads = ROAD_EDGES, clearance = 0.5) {
  if (!Array.isArray(parcel?.center) || parcel.center.length !== 2
      || ![...parcel.center, parcel.width, parcel.depth, parcel.rotation, clearance].every(Number.isFinite)
      || parcel.width <= 0 || parcel.depth <= 0 || clearance < 0) {
    throw new RangeError('Parcel road checks need finite centers, dimensions, rotation, and non-negative clearance');
  }

  // Match rotatedFootprintCorners' source-world convention: local +X is
  // [cos(yaw), -sin(yaw)] and local +Z is [sin(yaw), cos(yaw)].
  const angle = parcel.rotation;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const halfWidth = parcel.width / 2, halfDepth = parcel.depth / 2;
  const radius = Math.max(...[
    [ halfWidth, halfDepth], [ halfWidth, -halfDepth],
    [-halfWidth, halfDepth], [-halfWidth, -halfDepth],
  ].map(([x, z]) => Math.hypot(cosine * x + sine * z, -sine * x + cosine * z)));
  const [centerX, centerZ] = parcel.center;
  const pointToRectSquared = (x, z) => {
    const dx = x - centerX, dz = z - centerZ;
    const localX = cosine * dx - sine * dz;
    const localZ = sine * dx + cosine * dz;
    const outsideX = Math.max(Math.abs(localX) - halfWidth, 0);
    const outsideZ = Math.max(Math.abs(localZ) - halfDepth, 0);
    return outsideX * outsideX + outsideZ * outsideZ;
  };

  const corridors = roads === ROAD_EDGES ? ROAD_CORRIDORS : roads.map(road => ({
    road,
    minX: Math.min(...road.points.map(([x]) => x)),
    maxX: Math.max(...road.points.map(([x]) => x)),
    minZ: Math.min(...road.points.map(([, z]) => z)),
    maxZ: Math.max(...road.points.map(([, z]) => z)),
    halfWidth: roadHalfWidth(road),
  }));
  for (const { road, minX, maxX, minZ, maxZ, halfWidth: corridorHalfWidth } of corridors) {
    const roadRadius = corridorHalfWidth + clearance;
    const maxReach = radius + roadRadius;
    if (maxX < centerX - maxReach || minX > centerX + maxReach
        || maxZ < centerZ - maxReach || minZ > centerZ + maxReach) continue;
    for (let index = 1; index < road.points.length; index += 1) {
      const [ax, az] = road.points[index - 1], [bx, bz] = road.points[index];
      if (Math.max(ax, bx) < centerX - maxReach || Math.min(ax, bx) > centerX + maxReach
          || Math.max(az, bz) < centerZ - maxReach || Math.min(az, bz) > centerZ + maxReach) continue;
      const dx = bx - ax, dz = bz - az;
      const startX = cosine * (ax - centerX) - sine * (az - centerZ);
      const startZ = sine * (ax - centerX) + cosine * (az - centerZ);
      const endX = cosine * (bx - centerX) - sine * (bz - centerZ);
      const endZ = sine * (bx - centerX) + cosine * (bz - centerZ);
      const localDx = endX - startX, localDz = endZ - startZ;
      let enter = 0, leave = 1;
      for (const [p, q] of [
        [-localDx, startX + halfWidth], [localDx, halfWidth - startX],
        [-localDz, startZ + halfDepth], [localDz, halfDepth - startZ],
      ]) {
        if (Math.abs(p) < 1e-12) {
          if (q < 0) { enter = 1; leave = 0; break; }
        } else {
          const t = q / p;
          if (p < 0) enter = Math.max(enter, t);
          else leave = Math.min(leave, t);
          if (enter > leave) break;
        }
      }
      if (enter <= leave) return true;

      let nearestSquared = Math.min(pointToRectSquared(ax, az), pointToRectSquared(bx, bz));
      const segmentLengthSquared = dx * dx + dz * dz;
      if (!segmentLengthSquared) continue;
      for (const [cornerX, cornerZ] of [
        [-halfWidth, -halfDepth], [-halfWidth, halfDepth],
        [halfWidth, -halfDepth], [halfWidth, halfDepth],
      ]) {
        const worldX = centerX + cosine * cornerX + sine * cornerZ;
        const worldZ = centerZ - sine * cornerX + cosine * cornerZ;
        const t = Math.max(0, Math.min(1, ((worldX - ax) * dx + (worldZ - az) * dz) / segmentLengthSquared));
        const offsetX = worldX - ax - dx * t, offsetZ = worldZ - az - dz * t;
        nearestSquared = Math.min(nearestSquared, offsetX * offsetX + offsetZ * offsetZ);
      }
      if (nearestSquared <= roadRadius * roadRadius) return true;
    }
  }
  return false;
}

/** Return whether a parcel or a structural detached-house component meets a paved road. */
export function parcelStructureIntersectsRoads(parcel, roads = ROAD_EDGES, clearance = 0.5) {
  if (parcelIntersectsRoads(parcel, roads, clearance)) return true;
  const layout = residentialHouseLayout(parcel);
  if (!layout) return false;

  const structuralParts = [
    layout.main,
    ...layout.wings,
    { x: 0, z: parcel.depth / 2 + 0.7, width: layout.porchWidth, depth: layout.porchDepth },
  ];
  if (layout.bayWindow) {
    // The rendered bay shell and its projecting cap/sill together extend to
    // depth/2 + .67 and span 3 m across the facade.
    structuralParts.push({
      x: (parcel.palette % 2 ? 1 : -1) * parcel.width * 0.16,
      z: parcel.depth / 2 + 0.32,
      width: 3,
      depth: 0.7,
    });
  }

  for (const part of structuralParts) {
    const offset = renderedLocalOffsetToWorld(parcel.rotation, part.x, part.z);
    const component = {
      center: [
        parcel.center[0] + offset.x,
        parcel.center[1] + offset.z,
      ],
      width: part.width,
      depth: part.depth,
      rotation: parcel.rotation,
    };
    if (parcelIntersectsRoads(component, roads, clearance)) return true;
  }
  return false;
}

function inLegacyCore(x, z) {
  const local = worldToLegacy(x, z);
  return local.x >= -850 && local.x <= 850 && local.z >= -1100 && local.z <= 1100;
}

function westbrookLots() {
  const lots = [];
  for (const road of WESTBROOK_STREETS) {
    for (let segment = 1; segment < road.points.length; segment += 1) {
      const [ax, az] = road.points[segment - 1], [bx, bz] = road.points[segment];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      const count = Math.floor(length / FRONTAGE_SPACING.westbrook);
      for (let slot = 0; slot < count; slot += 1) {
        const t = (slot + .5) / count, nx = -dz / length, nz = dx / length;
        for (const side of [-1, 1]) {
          const setback = FRONTAGE_SETBACK.westbrook;
          const x = ax + dx * t + nx * setback * side;
          const z = az + dz * t + nz * setback * side;
          // The rendered parcel's local +Z facade faces the street; world Z
          // is reflected when converted to the legacy renderer coordinates.
          const rotation = Math.atan2(-nx * side, nz * side);
          lots.push({ x, z, rotation, source: `${road.id}-${segment}-${slot}-${side}` });
        }
      }
    }
  }
  return lots;
}

const FRONTAGE_SPACING = Object.freeze({
  downtown: 24,
  'neon-mile': 20,
  'port-azure': 60,
  'palm-heights': 24,
  westbrook: 32,
  // Keep small farmsteads and village clusters populated after replacing the
  // repeated loop roads with a shorter connected field-lane network.
  'golden-valley': 70,
  redstone: 43,
  'san-amaro-airfield': 74,
  'starfish-key': 44,
  pinewood: 105,
  'silver-lake': 70,
  'west-cape': 58,
  'northern-range': 140,
});

const FRONTAGE_SETBACK = Object.freeze({
  downtown: 25,
  'neon-mile': 23,
  'port-azure': 34,
  'palm-heights': 22,
  westbrook: 22,
  // Keep village and farmstead fronts within a readable distance of their
  // road; the final setback tapers with distance from each named settlement.
  'golden-valley': 40,
  redstone: 34,
  'san-amaro-airfield': 48,
  'starfish-key': 34,
  pinewood: 38,
  'silver-lake': 44,
  'west-cape': 35,
  'northern-range': 46,
});

// Rural, mountain and scenic roads carry parcels only near authored settlement
// nodes. Roadside frontage elsewhere stays open for fields, forest, and terrain.
const LOW_DENSITY_SETTLEMENTS = Object.freeze({
  'golden-valley': Object.freeze({ stride: 1, nodes: Object.freeze([
    Object.freeze({ center: [-3000, -400], radius: 380 }),
    Object.freeze({ center: [-3420, -650], radius: 220 }),
    Object.freeze({ center: [-2600, -100], radius: 210 }),
    Object.freeze({ center: [-2400, -850], radius: 200 }),
    Object.freeze({ center: [-3500, -100], radius: 190 }),
    Object.freeze({ center: [-2270, -330], radius: 190 }),
    Object.freeze({ center: [-3670, -330], radius: 190 }),
    Object.freeze({ center: [-2970, -795], radius: 190 }),
    Object.freeze({ center: [-2970, 135], radius: 190 }),
    Object.freeze({ center: [-2170, -470], radius: 180 }),
    Object.freeze({ center: [-4030, -470], radius: 180 }),
    Object.freeze({ center: [-3100, 140], radius: 180 }),
    Object.freeze({ center: [-3100, -1080], radius: 180 }),
    Object.freeze({ center: [-1800, -335], radius: 300 }),
    Object.freeze({ center: [-4120, -335], radius: 300 }),
    Object.freeze({ center: [-2960, -1095], radius: 300 }),
    Object.freeze({ center: [-2960, 425], radius: 300 }),
    Object.freeze({ center: [-2140, -872], radius: 300 }),
    Object.freeze({ center: [-3780, -872], radius: 300 }),
    Object.freeze({ center: [-2140, 202], radius: 300 }),
    Object.freeze({ center: [-3780, 202], radius: 300 }),
  ]) }),
  redstone: Object.freeze({ stride: 1, nodes: Object.freeze([
    Object.freeze({ center: [-3400, -2600], radius: 320 }),
    Object.freeze({ center: [-3720, -2200], radius: 220 }),
    Object.freeze({ center: [-3160, -2200], radius: 220 }),
    Object.freeze({ center: [-3540, -2510], radius: 190 }),
    Object.freeze({ center: [-3280, -2050], radius: 190 }),
  ]) }),
  pinewood: Object.freeze({ stride: 2, nodes: Object.freeze([
    Object.freeze({ center: [2000, -2800], radius: 320 }),
    Object.freeze({ center: [1750, -3500], radius: 230 }),
    Object.freeze({ center: [2550, -3700], radius: 230 }),
  ]) }),
  'northern-range': Object.freeze({ center: [100, -3400], radius: 280, stride: 5 }),
  'starfish-key': Object.freeze({ center: [4000, 3800], radius: 360, stride: 2 }),
  'silver-lake': Object.freeze({ stride: 2, nodes: Object.freeze([
    Object.freeze({ center: [-1380, -2880], radius: 260 }),
    Object.freeze({ center: [-1500, -1150], radius: 200 }),
  ]) }),
  'west-cape': Object.freeze({ center: [-3300, 2800], radius: 450, stride: 3 }),
});

function lowDensityFrontageAllowed(hub, road, roadAnchor, slot) {
  if (!['rural', 'mountain', 'scenic'].includes(road.roadClass)) return true;
  const settlement = LOW_DENSITY_SETTLEMENTS[hub.id];
  if (!settlement) return false;
  const nodes = settlement.nodes ?? [settlement];
  if (!nodes.some(({ center, radius }) => Math.hypot(roadAnchor[0] - center[0], roadAnchor[1] - center[1]) <= radius)) return false;
  return slot % settlement.stride === 0;
}

function goldenValleyFrontageSetback(hub, candidate) {
  const settlement = LOW_DENSITY_SETTLEMENTS[hub.id];
  if (!settlement) return FRONTAGE_SETBACK[hub.id] ?? 30;
  const anchor = candidate.roadAnchor ?? [candidate.x, candidate.z];
  const nodes = settlement.nodes ?? [settlement];
  const nearest = nodes.reduce((best, node) => {
    const distance = Math.hypot(anchor[0] - node.center[0], anchor[1] - node.center[1]);
    const ratio = distance / node.radius;
    return ratio < best.ratio ? { ratio, distance } : best;
  }, { ratio: Infinity, distance: 0 });
  const blend = Math.max(0, Math.min(1, nearest.ratio));
  return 27 + blend * 13;
}

function buildingKitsForCandidate(hub, candidate) {
  if (hub.id !== 'golden-valley') return hub.kits;
  const anchor = candidate.roadAnchor ?? [candidate.x, candidate.z];
  const distanceToVillageCenter = Math.hypot(anchor[0] - hub.center[0], anchor[1] - hub.center[1]);
  // Keep a few shops in the named village center; the outlying farmsteads
  // stay one- and two-storey rural buildings.
  return distanceToVillageCenter <= 180
    ? ['rural', 'rural', 'rural', 'rural', 'rural', 'rural', 'rural', 'midrise-commercial']
    : ['rural'];
}

export function districtLots(hub, seed = WORLD_MANIFEST.seed) {
  const lots = [];
  const spacing = FRONTAGE_SPACING[hub.id] ?? 60;
  const setback = FRONTAGE_SETBACK[hub.id] ?? 30;
  for (const road of ROAD_EDGES.filter(edge => edge.from === hub.id && edge.kind === 'local')) {
    const segments = [];
    let totalLength = 0;
    for (let segment = 1; segment < road.points.length; segment += 1) {
      const [ax, az] = road.points[segment - 1], [bx, bz] = road.points[segment];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length > 0) {
        segments.push({ ax, az, dx, dz, length, start: totalLength });
        totalLength += length;
      }
    }
    const count = Math.floor(totalLength / spacing);
    for (let slot = 0; slot < count; slot += 1) {
      const nominalSpacing = totalLength / count;
      // Hold the block's average frontage rhythm while shifting individual
      // lots off a perfect ruler. This gives the urban streets a small,
      // repeatable variation in lot position without changing IDs, lot count,
      // or the shared centerline used by maps and navigation.
      const frontageJitter = ['downtown', 'neon-mile'].includes(hub.id)
        ? ((stableSeed(seed, `${road.id}:${slot}:frontage`) / 0x1_0000_0000) - 0.5)
          * Math.min(1.2, spacing * 0.06)
        : 0;
      const distance = (slot + 0.5) * nominalSpacing + frontageJitter;
      const segment = segments.find(part => distance <= part.start + part.length) ?? segments.at(-1);
      const stationT = (distance - segment.start) / segment.length;
      // The loop's piecewise-linear tangent changes at every sample point.
      const t = road.id === DOWNTOWN_CIVIC_ROUNDABOUT_ID
        ? Math.max(0.08, Math.min(0.92, stationT))
        : stationT;
      const nx = -segment.dz / segment.length, nz = segment.dx / segment.length;
      const roadAnchor = [segment.ax + segment.dx * t, segment.az + segment.dz * t];
      if (!lowDensityFrontageAllowed(hub, road, roadAnchor, slot)) continue;
      for (const side of [-1, 1]) {
        // The center-facing side belongs to the public civic garden.
        if (road.id === DOWNTOWN_CIVIC_ROUNDABOUT_ID && side > 0) continue;
        const offsetNormal = [nx * side, nz * side];
        const x = roadAnchor[0] + offsetNormal[0] * setback;
        const z = roadAnchor[1] + offsetNormal[1] * setback;
        // Parcel rotations are authored in source-world coordinates, then
        // reflected when their +Z frontage is rendered in the legacy scene.
        // Choose the source yaw so rendered +Z faces back toward the road and
        // rendered +X follows the road tangent.
        const rotation = Math.atan2(nx * side, nz * side);
        lots.push({ x, z, rotation, source: `${road.id}-${slot}-${side}`, roadId: road.id, roadAnchor, offsetNormal });
      }
    }
  }
  return lots;
}

function hasClearUrbanEntry(candidate, frontageSetback, depth, sourceRoad, roadIndex) {
  const start = depth / 2 + .12;
  const end = frontageSetback - (roadHalfWidth(sourceRoad) + 2.15);
  if (end <= start) return false;
  for (let distance = start; distance < end; distance += 1) {
    const setback = frontageSetback - distance;
    const x = candidate.roadAnchor[0] + candidate.offsetNormal[0] * setback;
    const z = candidate.roadAnchor[1] + candidate.offsetNormal[1] * setback;
    if (!isRoadCorridorClear(ROAD_EDGES, x, z, .5, roadIndex)) return false;
  }
  const x = candidate.roadAnchor[0] + candidate.offsetNormal[0] * (frontageSetback - end);
  const z = candidate.roadAnchor[1] + candidate.offsetNormal[1] * (frontageSetback - end);
  return isRoadCorridorClear(ROAD_EDGES, x, z, .5);
}

export function parcelSpatialCellKey(center, cellSize = 50) {
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite)
      || !Number.isFinite(cellSize) || cellSize <= 0) {
    throw new RangeError('Parcel spatial cells need a finite center and positive cell size');
  }
  return `${Math.floor(center[0] / cellSize)},${Math.floor(center[1] / cellSize)}`;
}

export function hasIndexedParcelOverlap(index, parcel, cellSize = 50, neighborRange = 2) {
  if (!(index instanceof Map) || !parcel || !Array.isArray(parcel.center)
      || !Number.isInteger(neighborRange) || neighborRange < 0) {
    throw new TypeError('Parcel overlap lookup needs an index, footprint, and nonnegative neighbor range');
  }
  const [cellX, cellZ] = parcelSpatialCellKey(parcel.center, cellSize).split(',').map(Number);
  for (let dz = -neighborRange; dz <= neighborRange; dz += 1) {
    for (let dx = -neighborRange; dx <= neighborRange; dx += 1) {
      const neighbors = index.get(`${cellX + dx},${cellZ + dz}`) ?? [];
      if (neighbors.some(other => parcelFootprintsOverlap(parcel, other))) return true;
    }
  }
  return false;
}

export function indexParcelFootprint(index, parcel, cellSize = 50) {
  if (!(index instanceof Map) || !parcel || !Array.isArray(parcel.center)) {
    throw new TypeError('Parcel indexing needs a Map and a footprint with a center');
  }
  const key = parcelSpatialCellKey(parcel.center, cellSize);
  const cell = index.get(key) ?? [];
  cell.push(parcel);
  index.set(key, cell);
  return key;
}

export function generateBuildingParcels(seed = WORLD_MANIFEST.seed, { useRoadIndex = true } = {}) {
  const parcels = [];
  const occupiedCells = new Map();
  const roadsById = new Map(ROAD_EDGES.map(edge => [edge.id, edge]));
  const roadIndex = useRoadIndex ? createRoadCorridorIndex(ROAD_EDGES) : null;
  const spacing = 50;
  const cellSize = spacing;
  const extent = 975;

  for (const hub of BUILDING_HUBS) {
    const random = seededRandom(stableSeed(seed, hub.id));
    let lotIndex = 0;
    const candidates = hub.id === 'westbrook' ? westbrookLots() : districtLots(hub, seed);
    for (const candidate of candidates) {
        const width = hub.id === 'palm-heights' ? 13 + random() * 7
          : hub.id === 'downtown' ? 18 + random() * 6
            : hub.id === 'westbrook' ? 18 + random() * 7
            : hub.id === 'neon-mile' ? 16 + random() * 5
              : hub.id === 'port-azure' ? 24 + random() * 14 : 15 + random() * 8;
        const depth = hub.id === 'palm-heights' ? 14 + random() * 6
          : hub.id === 'downtown' ? 15 + random() * 6
            : hub.id === 'neon-mile' ? 14 + random() * 6
              : hub.id === 'port-azure' ? 20 + random() * 12 : 15 + random() * 8;
        const sourceRoad = candidate.roadId ? roadsById.get(candidate.roadId) : null;
        const compactUrbanFrontage = hub.id === 'downtown' || hub.id === 'neon-mile';
        if (compactUrbanFrontage && (!sourceRoad || !candidate.roadAnchor || !candidate.offsetNormal)) {
          throw new Error(`${hub.id} lot ${candidate.source} needs a source road frame`);
        }
        const frontageSetback = compactUrbanFrontage
          ? roadHalfWidth(sourceRoad) + 2.15 + 3.2 + depth / 2
          : hub.id === 'golden-valley'
            ? goldenValleyFrontageSetback(hub, candidate)
            : (FRONTAGE_SETBACK[hub.id] ?? 30);
        const hasRoadFrame = Array.isArray(candidate.roadAnchor) && Array.isArray(candidate.offsetNormal);
        let x = compactUrbanFrontage || (hub.id === 'golden-valley' && hasRoadFrame)
          ? candidate.roadAnchor[0] + candidate.offsetNormal[0] * frontageSetback
          : candidate.x;
        let z = compactUrbanFrontage || (hub.id === 'golden-valley' && hasRoadFrame)
          ? candidate.roadAnchor[1] + candidate.offsetNormal[1] * frontageSetback
          : candidate.z;
        const exclusionRadius = compactUrbanFrontage
          ? depth / 2 + roadHalfWidth(sourceRoad) + 0.5
          : Math.max(18, Math.max(width, depth) / 2 + 8);
        const civicPlazaClearance = hub.id === 'downtown'
          ? DOWNTOWN_CIVIC_BOUNDARY_RADIUS + DOWNTOWN_CIVIC_BUILDING_CLEARANCE + Math.hypot(width, depth) / 2
          : 0;
        const clearsCivicPlaza = (pointX, pointZ) => !civicPlazaClearance
          || Math.hypot(pointX - DOWNTOWN_CIVIC_CENTER[0], pointZ - DOWNTOWN_CIVIC_CENTER[1]) >= civicPlazaClearance;
        const parcelRotation = candidate.rotation + (hub.id === 'neon-mile' ? 0
          : (seededRandom(stableSeed(seed, `${hub.id}:${candidate.source}:rotation`))() - 0.5) * 0.025);
        const clearsSanAmaroRoundabout = (pointX, pointZ) => hub.id !== 'san-amaro-airfield'
          || !parcelIntersectsCircle({ center: [pointX, pointZ], width, depth, rotation: parcelRotation },
            SAN_AMARO_ROUNDABOUT_CENTER,
            SAN_AMARO_ROUNDABOUT_ISLAND_RADIUS + SAN_AMARO_ROUNDABOUT_BUILDING_CLEARANCE_METERS);
        const replacesLegacyCity = ['downtown', 'neon-mile', 'port-azure'].includes(hub.id);
        if (!isWorldLand(x, z) || isWorldRoad(x, z, exclusionRadius)
            || (!replacesLegacyCity && inLegacyCore(x, z)) || !clearsCivicPlaza(x, z)
            || !clearsSanAmaroRoundabout(x, z)) continue;
        let proposedParcel = { center: [x, z], width, depth, rotation: parcelRotation };
        if (parcelIntersectsRoads(proposedParcel)) {
          // Keep the authored frontage and parcel ID, but move only colliding
          // lots a short distance along that same street to find a safe slot.
          const tangentX = Math.cos(parcelRotation), tangentZ = -Math.sin(parcelRotation);
          const firstSide = stableSeed(seed, `${hub.id}:${candidate.source}:resample`) % 2 ? 1 : -1;
          let resampled = false;
          if (hub.id !== 'neon-mile') {
            for (let distance = 1; distance <= 12 && !resampled; distance += 1) {
              for (const side of [firstSide, -firstSide]) {
                const nextX = x + tangentX * distance * side;
                const nextZ = z + tangentZ * distance * side;
                if (!isWorldLand(nextX, nextZ) || isWorldRoad(nextX, nextZ, exclusionRadius)
                    || (!replacesLegacyCity && inLegacyCore(nextX, nextZ)) || !clearsCivicPlaza(nextX, nextZ)
                    || !clearsSanAmaroRoundabout(nextX, nextZ)) continue;
                const nextParcel = { center: [nextX, nextZ], width, depth, rotation: parcelRotation };
                if (parcelIntersectsRoads(nextParcel)) continue;
                x = nextX;
                z = nextZ;
                proposedParcel = nextParcel;
                resampled = true;
                break;
              }
            }
          }
          if (!resampled) continue;
        }
        if (hasIndexedParcelOverlap(occupiedCells, proposedParcel, cellSize)) continue;
        if (compactUrbanFrontage && !hasClearUrbanEntry(candidate, frontageSetback, depth, sourceRoad, roadIndex)) {
          random(); // Keep later palette choices stable when a corner lot has no safe entry path.
          continue;
        }
        const palette = Math.floor(random() * 5);
        const localIndex = lotIndex++;
        const kitPool = buildingKitsForCandidate(hub, candidate);
        const kit = kitPool[(localIndex + palette) % kitPool.length];
        const [heightMin, heightMax] = BUILDING_KIT_HEIGHTS[kit];
        if (kit === 'detached-house') {
          const structuralParcel = {
            ...proposedParcel,
            id: `parcel-v2-${candidate.source}`,
            hub: hub.id,
            kit,
            palette,
          };
          if (parcelStructureIntersectsRoads(structuralParcel)) {
            // The main parcel is clear, but stepped house wings, porches, or
            // bays can extend farther. Keep the ID and try nearby frontage
            // slots along this same street before omitting the candidate.
            const tangentX = Math.cos(parcelRotation), tangentZ = -Math.sin(parcelRotation);
            const firstSide = stableSeed(seed, `${hub.id}:${candidate.source}:resample`) % 2 ? 1 : -1;
            let resampled = false;
            for (let distance = 1; distance <= 12 && !resampled; distance += 1) {
              for (const side of [firstSide, -firstSide]) {
                const nextX = x + tangentX * distance * side;
                const nextZ = z + tangentZ * distance * side;
                if (!isWorldLand(nextX, nextZ) || isWorldRoad(nextX, nextZ, exclusionRadius)
                    || (!replacesLegacyCity && inLegacyCore(nextX, nextZ)) || !clearsCivicPlaza(nextX, nextZ)
                    || !clearsSanAmaroRoundabout(nextX, nextZ)) continue;
                const nextParcel = { ...structuralParcel, center: [nextX, nextZ] };
                if (parcelStructureIntersectsRoads(nextParcel)) continue;

                if (hasIndexedParcelOverlap(occupiedCells, nextParcel, cellSize)) continue;
                x = nextX;
                z = nextZ;
                proposedParcel = { ...proposedParcel, center: [x, z] };
                resampled = true;
                break;
              }
            }
            if (!resampled) {
              // Keep the seeded palette/height stream stable as if this
              // otherwise-valid lot had been placed at its original slot.
              random();
              random();
              continue;
            }
          }
        }
        const roofShape = (localIndex + palette) % 2 === 0 ? 'parapet' : 'service';
        const facadeVariant = `${hub.style}-${palette + 1}`;
        const height = heightMin + random() * (heightMax - heightMin);
        random(); // Preserve the seeded palette stream after moving footprint rotation before overlap checks.
        parcels.push(Object.freeze({
          id: `parcel-v2-${candidate.source}`,
          hub: hub.id,
          style: hub.style,
          kit,
          center: Object.freeze([x, z]),
          frontageSetback,
          frontageWidth: FRONTAGE_SPACING[hub.id] ?? 60,
          width,
          depth,
          height,
          rotation: parcelRotation,
          palette,
          facadeVariant,
          roofVariant: `${facadeVariant}-${roofShape}`,
        }));
        // The detached-house structural pass can resample along the frontage
        // after the first overlap query. Always index the final rendered center.
        indexParcelFootprint(occupiedCells, {
          x, z, center: [x, z], width, depth, rotation: parcelRotation,
        }, cellSize);
    }
  }
  return Object.freeze(parcels);
}

export function sampleDevelopedAreaKm2(step = 25) {
  if (!Number.isFinite(step) || step <= 0) throw new RangeError('Sampling step must be positive');
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  let developedLandSamples = 0;
  let conservativeRoadSamples = 0;
  for (let z = minZ + step / 2; z < maxZ; z += step) {
    for (let x = minX + step / 2; x < maxX; x += step) {
      const zoned = BUILDING_HUBS.some(hub => {
        const [radiusX, radiusZ] = hub.developmentRadii;
        return ((x - hub.center[0]) / radiusX) ** 2 + ((z - hub.center[1]) / radiusZ) ** 2 < 1;
      });
      if (!zoned || !isWorldLand(x, z)) continue;
      developedLandSamples += 1;
      if (isWorldRoad(x, z, 4.5)) conservativeRoadSamples += 1;
    }
  }
  const cellAreaKm2 = step * step / 1_000_000;
  const developedLandKm2 = developedLandSamples * cellAreaKm2;
  const routableRoadKm2 = conservativeRoadSamples * cellAreaKm2;
  return Object.freeze({
    samplingStepMeters: step,
    developedLandKm2,
    routableRoadKm2,
    nonRoadLandKm2: developedLandKm2 - routableRoadKm2,
  });
}

let developedAreaCache;
export function getDevelopedAreaKm2() {
  if (!developedAreaCache) developedAreaCache = sampleDevelopedAreaKm2(25);
  return developedAreaCache;
}

export const BUILDING_PARCELS = generateBuildingParcels();
