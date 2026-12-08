const ROUNDABOUT_STEPS = 32;
const PLAZA_EDGE_STEPS = 64;

const freezePoints = points => Object.freeze(points.map(point => Object.freeze(point)));
const rounded = value => Math.round(value * 1e6) / 1e6;

export const DOWNTOWN_CIVIC_CENTER = Object.freeze([1000, 1300]);
export const DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS = 72;
export const DOWNTOWN_CIVIC_PLAZA_RADIUS = 49;
export const DOWNTOWN_CIVIC_BOUNDARY_RADIUS = 52;
export const DOWNTOWN_CIVIC_BUILDING_CLEARANCE = 5;
export const DOWNTOWN_CIVIC_ROUNDABOUT_ID = 'local-downtown-civic-roundabout';

export function downtownCivicRoundaboutPoint(index) {
  if (!Number.isInteger(index) || index < 0 || index >= ROUNDABOUT_STEPS) {
    throw new RangeError('Civic roundabout point index must be within the authored loop');
  }
  const angle = Math.PI * 2 * index / ROUNDABOUT_STEPS;
  return Object.freeze([
    rounded(DOWNTOWN_CIVIC_CENTER[0] + DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS * Math.cos(angle)),
    rounded(DOWNTOWN_CIVIC_CENTER[1] + DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS * Math.sin(angle)),
  ]);
}

export const DOWNTOWN_CIVIC_ROUNDABOUT_POINTS = Object.freeze([
  ...Array.from({ length: ROUNDABOUT_STEPS }, (_, index) => downtownCivicRoundaboutPoint(index)),
  downtownCivicRoundaboutPoint(0),
]);

export const DOWNTOWN_CIVIC_EXITS = Object.freeze({
  neonMile: downtownCivicRoundaboutPoint(0),
  waterfront: downtownCivicRoundaboutPoint(8),
  harborMarket: downtownCivicRoundaboutPoint(18),
  westbrook: downtownCivicRoundaboutPoint(16),
  portAzure: downtownCivicRoundaboutPoint(20),
  marketAvenue: downtownCivicRoundaboutPoint(22),
  palmHeights: downtownCivicRoundaboutPoint(24),
  civicCenter: downtownCivicRoundaboutPoint(26),
  cityHall: downtownCivicRoundaboutPoint(12),
});

function sceneOffset(worldX, worldZ) {
  return [worldX - DOWNTOWN_CIVIC_CENTER[0], DOWNTOWN_CIVIC_CENTER[1] - worldZ];
}

function circlePoints(radius, count) {
  return freezePoints(Array.from({ length: count }, (_, index) => {
    const angle = Math.PI * 2 * index / count;
    return [rounded(radius * Math.cos(angle)), rounded(radius * Math.sin(angle))];
  }));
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
        scale: 0.86 + ((palette + column - row + 8) % 4) * 0.08,
      }));
      if ((row + column + palette) % 2 === 0) flowers.push(Object.freeze({
        x: x + column * width * 0.3,
        z: z + row * depth * 0.28,
        variant: (palette * 3 + column * 2 + row + 24) % 8,
        scale: 0.9 + ((palette + column + row + 8) % 3) * 0.1,
      }));
    }
  }
  const outline = freezePoints([
    [-width / 2, -depth / 2], [width / 2, -depth / 2],
    [width / 2, depth / 2], [-width / 2, depth / 2],
  ]);
  return Object.freeze({
    id, x, z, width, depth, height: 0.48 + palette % 2 * 0.06, palette,
    shrubs: Object.freeze(shrubs), flowers: Object.freeze(flowers), outline,
  });
}

function createBoundarySegments(gates) {
  const gateIndices = gates.map(gate => (PLAZA_EDGE_STEPS - gate.roundaboutIndex * 2) % PLAZA_EDGE_STEPS);
  const segments = [];
  for (let index = 0; index < PLAZA_EDGE_STEPS; index += 1) {
    const blockedByGate = gateIndices.some(gateIndex => {
      const distance = Math.min(
        (index - gateIndex + PLAZA_EDGE_STEPS) % PLAZA_EDGE_STEPS,
        (gateIndex - index + PLAZA_EDGE_STEPS) % PLAZA_EDGE_STEPS,
      );
      return distance <= 1;
    });
    if (blockedByGate) continue;
    const a = Math.PI * 2 * index / PLAZA_EDGE_STEPS;
    const b = Math.PI * 2 * (index + 1) / PLAZA_EDGE_STEPS;
    const ax = DOWNTOWN_CIVIC_BOUNDARY_RADIUS * Math.cos(a), az = DOWNTOWN_CIVIC_BOUNDARY_RADIUS * Math.sin(a);
    const bx = DOWNTOWN_CIVIC_BOUNDARY_RADIUS * Math.cos(b), bz = DOWNTOWN_CIVIC_BOUNDARY_RADIUS * Math.sin(b);
    const dx = bx - ax, dz = bz - az;
    segments.push(Object.freeze({
      id: `civic-edge-${index}`,
      x: (ax + bx) / 2,
      z: (az + bz) / 2,
      length: Math.hypot(dx, dz) + 0.08,
      yaw: Math.atan2(-dz, dx),
      height: 0.46,
      depth: 0.34,
    }));
  }
  return Object.freeze(segments);
}

/** A planted, walkable civic island inside Downtown's separated road junction. */
export function createDowntownCivicPlazaPlan() {
  const gateRoadIndices = [0, 8, 12, 14, 16, 20, 22, 24, 26];
  const gates = Object.freeze(gateRoadIndices.map(roundaboutIndex => Object.freeze({
    roundaboutIndex,
    point: Object.freeze(sceneOffset(...downtownCivicRoundaboutPoint(roundaboutIndex))),
  })));
  const boundarySegments = createBoundarySegments(gates);
  const beds = Object.freeze([
    ...Array.from({ length: 8 }, (_, index) => {
      const angle = Math.PI * 2 * (index + 0.5) / 8;
      return createBed(
        `civic-bed-${index + 1}`,
        Math.cos(angle) * 22,
        Math.sin(angle) * 22,
        index % 2 ? 5.8 : 6.4,
        index % 2 ? 4.4 : 4.8,
        index % 4,
      );
    }),
    ...Array.from({ length: 8 }, (_, index) => {
      const angle = Math.PI * 2 * (index + 0.5) / 8;
      return createBed(
        `civic-bed-inner-${index + 1}`,
        Math.cos(angle) * 12,
        Math.sin(angle) * 12,
        5.2,
        3.8,
        (index + 2) % 4,
      );
    }),
    ...Array.from({ length: 8 }, (_, index) => {
      const angle = Math.PI * 2 * index / 8;
      return createBed(
        `civic-bed-middle-${index + 1}`,
        Math.cos(angle) * 27,
        Math.sin(angle) * 27,
        4.4,
        3.2,
        (index + 1) % 4,
      );
    }),
  ]);
  const paths = Object.freeze([
    Object.freeze({ id: 'civic-walk-ring', width: 3.2, role: 'loop', points: circlePoints(34, 48) }),
    Object.freeze({ id: 'civic-verge-walk', width: 3.2, role: 'loop', points: circlePoints(57, 64) }),
    ...gates.map((gate, index) => Object.freeze({
      id: `civic-entry-${index + 1}`,
      width: 3.2,
      role: 'entry',
      points: freezePoints([
        [gate.point[0] * (34 / DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS), gate.point[1] * (34 / DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS)],
        gate.point,
      ]),
    })),
  ]);
  const trees = Object.freeze([
    ...Array.from({ length: 16 }, (_, index) => {
      const angle = Math.PI * 2 * (index + 0.5) / 16;
      return Object.freeze({
        x: Math.cos(angle) * 44,
        z: Math.sin(angle) * 44,
        species: ['flowering-tree', 'fan-palm', 'broadleaf-shade', 'ornamental-palm'][index % 4],
        variant: index % 4,
      });
    }),
    ...Array.from({ length: 16 }, (_, index) => {
      const angle = Math.PI * 2 * index / 16 + Math.PI / 16;
      return Object.freeze({
        x: Math.cos(angle) * 29.2,
        z: Math.sin(angle) * 29.2,
        species: index % 2 ? 'ornamental-palm' : 'flowering-tree',
        variant: index % 4,
      });
    }),
  ]);
  const benches = Object.freeze(Array.from({ length: 8 }, (_, index) => {
    const angle = Math.PI * 2 * index / 8 + Math.PI / 8;
    return Object.freeze({
      x: Math.cos(angle) * 29,
      z: Math.sin(angle) * 29,
      yaw: angle + Math.PI / 2,
    });
  }));
  const lamps = Object.freeze(gates.map(gate => {
    const radialX = gate.point[0] / DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS;
    const radialZ = gate.point[1] / DOWNTOWN_CIVIC_ROUNDABOUT_RADIUS;
    return Object.freeze({
      // Keep the light inside the garden's outer walk ring. The previous
      // 0.9-radius placement put posts in the roundabout's paved lane.
      x: gate.point[0] * 0.66 - radialZ * 4.3,
      z: gate.point[1] * 0.66 + radialX * 4.3,
    });
  }));
  const colliders = Object.freeze([
    Object.freeze({ id: 'civic-fountain', x: 0, z: 0, width: 6.2, depth: 6.2, height: 2.8 }),
    ...beds.map(bed => Object.freeze({ id: bed.id, x: bed.x, z: bed.z, width: bed.width, depth: bed.depth, height: bed.height })),
    ...benches.map((bench, index) => Object.freeze({ id: `civic-bench-${index + 1}`, x: bench.x, z: bench.z, width: 1.9, depth: 0.82, height: 1.1, yaw: bench.yaw })),
    ...lamps.map((lamp, index) => Object.freeze({ id: `civic-lamp-${index + 1}`, x: lamp.x, z: lamp.z, width: 0.38, depth: 0.38, height: 4.5 })),
    ...boundarySegments.map(segment => Object.freeze({
      id: segment.id, x: segment.x, z: segment.z,
      width: segment.length, depth: segment.depth, height: segment.height, yaw: segment.yaw,
    })),
  ]);

  return Object.freeze({
    id: 'downtown-civic-circle-garden',
    name: 'Civic Circle Garden',
    regionId: 'downtown',
    center: Object.freeze([0, 0]),
    rotation: 0,
    width: DOWNTOWN_CIVIC_BOUNDARY_RADIUS * 2,
    depth: DOWNTOWN_CIVIC_BOUNDARY_RADIUS * 2,
    outline: circlePoints(DOWNTOWN_CIVIC_BOUNDARY_RADIUS, PLAZA_EDGE_STEPS),
    boundarySegments,
    paths,
    plaza: Object.freeze({ x: 0, z: 0, radius: DOWNTOWN_CIVIC_PLAZA_RADIUS }),
    fountain: Object.freeze({ x: 0, z: 0, basinRadius: 3.1, waterRadius: 2.5, height: 2.8 }),
    beds,
    trees,
    benches,
    lamps,
    gates,
    colliders,
  });
}
