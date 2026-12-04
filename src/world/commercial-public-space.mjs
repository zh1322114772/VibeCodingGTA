import { createNeonMileForecourt } from './storefront-planters.mjs';
import { parcelIntersectsRoads } from './buildings.mjs';
import { renderedLocalOffsetToWorld } from './map-geometry.mjs';
import { ROAD_EDGES } from './manifest.mjs';

const ELIGIBLE_HUBS = new Set(['downtown', 'neon-mile']);
const ELIGIBLE_KITS = new Set(['art-deco', 'midrise-commercial', 'office-tower']);
const FRONTAGE_SETBACK = 3.2;
const SIDEWALK_CLEARANCE = 0.6;
const PATH_WIDTH = 1.6;
const BED_COLORS = Object.freeze(['#566d4c', '#647252', '#50695a', '#77734d']);
const STONE_COLORS = Object.freeze(['#827566', '#94836e', '#766f63', '#9a8b75']);

function stableHash(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function points(items) {
  return Object.freeze(items.map(point => Object.freeze(point)));
}

function rectangleOutline(width, depth) {
  return points([
    [-width / 2, -depth / 2], [width / 2, -depth / 2],
    [width / 2, depth / 2], [-width / 2, depth / 2],
  ]);
}

function createBed(id, x, z, width, depth, palette) {
  const shrubs = [];
  const flowers = [];
  for (let row = -1; row <= 1; row += 1) {
    for (let column = -1; column <= 1; column += 1) {
      if (column !== 0 || row !== 0) shrubs.push(Object.freeze({
        x: x + column * width * 0.24,
        z: z + row * depth * 0.22,
        variant: (palette + column * 3 + row * 5 + 40) % 8,
        scale: 0.82 + ((palette + column - row + 8) % 4) * 0.09,
      }));
      if ((row + column + palette) % 2 === 0) flowers.push(Object.freeze({
        x: x + column * width * 0.3,
        z: z + row * depth * 0.27,
        variant: (palette * 3 + column * 2 + row + 24) % 8,
        scale: 0.88 + ((palette + column + row + 8) % 3) * 0.12,
      }));
    }
  }
  return Object.freeze({
    id, x, z, width, depth, height: 0.34 + palette % 2 * 0.04, palette,
    shrubs: Object.freeze(shrubs), flowers: Object.freeze(flowers),
    outline: rectangleOutline(width, depth),
  });
}

function createBoundarySegments(id, width, frontZ, outerZ, pathWidth) {
  const halfWidth = width / 2;
  const gateHalfWidth = pathWidth / 2 + 0.22;
  const segments = [
    { id: `${id}-edge-left`, x: -halfWidth, z: (frontZ + outerZ) / 2,
      length: outerZ - frontZ, yaw: Math.PI / 2 },
    { id: `${id}-edge-right`, x: halfWidth, z: (frontZ + outerZ) / 2,
      length: outerZ - frontZ, yaw: Math.PI / 2 },
    { id: `${id}-edge-front-left`, x: (-halfWidth - gateHalfWidth) / 2, z: outerZ,
      length: halfWidth - gateHalfWidth, yaw: 0 },
    { id: `${id}-edge-front-right`, x: (halfWidth + gateHalfWidth) / 2, z: outerZ,
      length: halfWidth - gateHalfWidth, yaw: 0 },
  ];
  return Object.freeze(segments.map(segment => Object.freeze({ ...segment, height: 0.24, depth: 0.18 })));
}

/**
 * Return a chunk-ready, immutable local-space frontage plan. The center entry
 * path reaches the sidewalk; every other feature remains inside the frontage
 * setback and outside its final 0.6 m sidewalk-clearance strip. Neon Mile
 * parcels with an existing forecourt are omitted because that plan already
 * owns the same frontage area.
 */
export function createCommercialPublicSpacePlan(parcel, seed = 0, roads = ROAD_EDGES, roadClearance = 0.5) {
  if (!parcel || !ELIGIBLE_HUBS.has(parcel.hub) || !ELIGIBLE_KITS.has(parcel.kit)) return null;
  const { id, width, depth } = parcel;
  const frontageWidth = parcel.frontageWidth ?? width;
  if (typeof id !== 'string' || !id || !Array.isArray(parcel.center) || parcel.center.length !== 2
      || ![...parcel.center, width, depth, frontageWidth, parcel.rotation, seed, roadClearance].every(Number.isFinite)
      || width <= 0 || depth <= 0 || frontageWidth <= 0 || roadClearance < 0 || !Array.isArray(roads)) {
    throw new RangeError('Commercial public space needs a stable parcel ID and finite frontage geometry');
  }
  if (parcel.hub === 'neon-mile' && createNeonMileForecourt(parcel)) return null;

  const usableWidth = Math.min(width, frontageWidth) - 1.2;
  const usableDepth = FRONTAGE_SETBACK - SIDEWALK_CLEARANCE;
  if (usableWidth < 10 || usableDepth < 1.8) return null;

  const hash = stableHash(`${seed >>> 0}:${id}:commercial-public-space-v1`);
  const variant = hash % 4;
  const side = (hash & 4) === 0 ? -1 : 1;
  const frontZ = depth / 2;
  const outerZ = frontZ + FRONTAGE_SETBACK;
  const featureZ = frontZ + SIDEWALK_CLEARANCE;
  const courtRadius = 0.72 + ((hash >>> 4) % 3) * 0.1;
  const sideCenterX = Math.min(usableWidth / 2 - 1.55, 2.65 + ((hash >>> 6) % 3) * 0.24);
  const courtX = side * sideCenterX;
  const courtZ = frontZ + FRONTAGE_SETBACK / 2;
  const bedX = -courtX;
  const bedZ = featureZ + usableDepth * 0.48;
  const bedWidth = Math.min(2.6 + ((hash >>> 8) % 3) * 0.2, usableWidth / 2 - PATH_WIDTH / 2 - 0.42);
  const bedDepth = variant === 3 ? 1.0 : 0.82;
  const bed = createBed(`${id}-public-bed`, bedX, bedZ, bedWidth, bedDepth, variant);
  const outline = points([
    [-usableWidth / 2, frontZ], [usableWidth / 2, frontZ],
    [usableWidth / 2, outerZ], [PATH_WIDTH / 2 + 0.22, outerZ],
    [PATH_WIDTH / 2 + 0.22, outerZ - 0.18], [-PATH_WIDTH / 2 - 0.22, outerZ - 0.18],
    [-PATH_WIDTH / 2 - 0.22, outerZ], [-usableWidth / 2, outerZ],
  ]);
  const boundarySegments = createBoundarySegments(`${id}-public`, usableWidth, frontZ, outerZ, PATH_WIDTH);
  const bench = Object.freeze({ x: courtX, z: courtZ, yaw: side < 0 ? Math.PI / 2 : -Math.PI / 2 });
  const furnishing = Object.freeze({
    x: courtX + side * (courtRadius + 0.28),
    z: courtZ + 0.18,
    kind: variant === 1 ? 'bike-rack' : 'litter-bin',
    variant,
  });
  const colliders = Object.freeze([
    Object.freeze({ id: bed.id, x: bed.x, z: bed.z, width: bed.width, depth: bed.depth, height: bed.height }),
    Object.freeze({ id: `${id}-public-bench`, x: bench.x, z: bench.z, width: 1.9, depth: 0.82, height: 1.1, yaw: bench.yaw }),
    Object.freeze({ id: `${id}-public-furnishing`, x: furnishing.x, z: furnishing.z,
      // The bike rack renders as a vertical half-torus (0.81 m wide, 0.09 m
      // thick); keep its collider close to that thin visible profile so it
      // does not create a sidewalk-wide invisible barrier.
      width: variant === 1 ? 0.9 : 0.62,
      depth: variant === 1 ? 0.14 : 0.48,
      height: variant === 1 ? 0.46 : 0.9 }),
    ...boundarySegments.map(segment => Object.freeze({ id: segment.id, x: segment.x, z: segment.z,
      width: segment.length, depth: segment.depth, height: segment.height, yaw: segment.yaw })),
  ]);

  // Corner parcels can sit beside a second street. Keep the whole optional
  // frontage court inside its lot when any furnishing or boundary piece would
  // enter a paved corridor; the renderer and collision index consume this
  // same plan, so neither leaves a visual or invisible road obstruction.
  const roadConflict = colliders.some(feature => {
    const offset = renderedLocalOffsetToWorld(parcel.rotation, feature.x, feature.z);
    const center = [parcel.center[0] + offset.x, parcel.center[1] + offset.z];
    return parcelIntersectsRoads({
      center,
      width: feature.width,
      depth: feature.depth,
      rotation: parcel.rotation - (feature.yaw ?? 0),
    }, roads, roadClearance);
  });
  if (roadConflict) return null;

  return Object.freeze({
    id: `${id}-public-space`, name: 'Commercial frontage court', regionId: parcel.hub,
    parcelId: id, center: Object.freeze([...parcel.center]), rotation: parcel.rotation,
    width: usableWidth, depth: FRONTAGE_SETBACK, variant: ['garden-court', 'bike-court', 'paver-court', 'seat-garden'][variant],
    outline, boundarySegments,
    paths: Object.freeze([Object.freeze({
      id: `${id}-entry-path`, width: PATH_WIDTH, role: 'entry',
      points: points([[0, frontZ], [0, outerZ]]),
    })]),
    beds: Object.freeze([bed]),
    trees: Object.freeze([]),
    benches: Object.freeze([bench]),
    lamps: Object.freeze([]),
    gates: Object.freeze([Object.freeze([0, outerZ])]),
    colliders,
    plaza: Object.freeze({ x: courtX, z: courtZ, radius: courtRadius }),
    furnishing,
    bounds: Object.freeze({
      minX: -usableWidth / 2, maxX: usableWidth / 2,
      minZ: frontZ, maxZ: outerZ,
      sidewalkClearance: SIDEWALK_CLEARANCE, entryPathWidth: PATH_WIDTH,
    }),
    palette: Object.freeze({ bed: BED_COLORS[variant], stone: STONE_COLORS[(hash >>> 10) % STONE_COLORS.length] }),
  });
}
