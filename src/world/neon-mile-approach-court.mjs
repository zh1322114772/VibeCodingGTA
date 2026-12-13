import { worldYawToLegacy } from './map-geometry.mjs';

const COURT = Object.freeze({
  id: 'neon-mile-approach-court',
  name: 'Lantern Court',
  regionId: 'neon-mile',
  center: Object.freeze([956, -696]),
  rotation: worldYawToLegacy(Math.PI / 4),
  width: 14,
  depth: 18,
  accessRoadId: 'neon-mile-ocean-drive',
  surfaceStyle: 'warm-limestone',
  excludeUrbanFaces: true,
});

const APPROACH_EXTENSION = Object.freeze({
  center: Object.freeze([22, -2]),
  width: 8,
  depth: 14,
});

function freezePoints(points) {
  return Object.freeze(points.map(point => Object.freeze(point)));
}

function ellipsePoints(radiusX, radiusZ, count = 24) {
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI * 2 * index / count;
    return Object.freeze([radiusX * Math.cos(angle), radiusZ * Math.sin(angle)]);
  });
}

function createBed(id, x, z, width, depth, palette) {
  const shrubs = [];
  const flowers = [];
  for (let row = -1; row <= 1; row += 1) {
    for (let column = -1; column <= 1; column += 1) {
      const localX = x + column * width * 0.24;
      const localZ = z + row * depth * 0.22;
      if (column !== 0 || row !== 0) {
        shrubs.push(Object.freeze({
          x: localX,
          z: localZ,
          variant: (palette + column * 3 + row * 5 + 40) % 8,
          scale: 0.82 + ((palette + column - row + 8) % 4) * 0.09,
        }));
      }
      if ((row + column + palette) % 2 === 0) {
        flowers.push(Object.freeze({
          x: x + column * width * 0.31,
          z: z + row * depth * 0.3,
          variant: (palette * 3 + column * 2 + row + 24) % 8,
          scale: 0.88 + ((palette + column + row + 8) % 3) * 0.12,
        }));
      }
    }
  }
  return Object.freeze({
    id,
    x,
    z,
    width,
    depth,
    height: 0.46 + (palette % 2) * 0.05,
    palette,
    shrubs: Object.freeze(shrubs),
    flowers: Object.freeze(flowers),
    outline: freezePoints(ellipsePoints(width * 0.5, depth * 0.5, 20)),
  });
}

/** Detailed roadside pocket court connected directly to Lantern Garden's approach. */
export function createNeonMileApproachCourtPlan() {
  const outline = freezePoints([
    [-5, -9], [5, -9], [7, -7], [7, 6], [5, 9],
    [-5, 9], [-7, 7], [-7, -7],
  ]);
  const boundarySegments = Object.freeze(outline.flatMap((point, index) => {
    const next = outline[(index + 1) % outline.length];
    if (point[0] === 7 && next[0] === 7) return [];
    const dx = next[0] - point[0], dz = next[1] - point[1];
    return [Object.freeze({
      id: `court-edge-${index + 1}`,
      x: (point[0] + next[0]) / 2,
      z: (point[1] + next[1]) / 2,
      length: Math.hypot(dx, dz),
      yaw: Math.atan2(-dz, dx),
      height: 0.42,
      depth: 0.34,
    })];
  }));

  const paths = Object.freeze([
    Object.freeze({
      id: 'lantern-court-sidewalk-connector',
      width: 2.8,
      role: 'approach',
      points: freezePoints([[7, -1.79], [13.99, -2.04], [18, -2.1], [22, -2.35], [25, -2.55]]),
    }),
    Object.freeze({
      id: 'lantern-court-entry',
      width: 2.8,
      role: 'primary',
      points: freezePoints([[7, -1.79], [6, -1], [5, 0]]),
    }),
    Object.freeze({
      id: 'lantern-court-approach-cross-path',
      width: 2.6,
      role: 'secondary',
      points: freezePoints([[22, -8], [22, 4.8]]),
    }),
    Object.freeze({
      id: 'lantern-court-north-promenade',
      width: 2.8,
      role: 'approach',
      points: freezePoints([[22, 4.8], [22, 11.3], [25, 19], [29.7, 28.3]]),
    }),
    Object.freeze({
      id: 'lantern-court-north-garden-loop',
      width: 2.2,
      role: 'secondary',
      points: freezePoints([[25, 19], [24.8, 22.4], [24.5, 26.5], [25.8, 30], [29.7, 28.3]]),
    }),
  ]);

  const beds = Object.freeze([
    createBed('court-bed-north', 0, -7.65, 4.4, 2.3, 2),
    createBed('court-bed-northwest', -5.25, -6.45, 2.8, 3.2, 5),
    createBed('court-bed-southwest', -5.25, 6.45, 2.8, 3.2, 1),
    createBed('court-bed-south', 0, 7.65, 4.4, 2.3, 6),
    createBed('court-bed-southeast', 5.25, 6.45, 2.8, 3.2, 3),
    createBed('court-approach-bed-northwest', 18.5, -7.3, 4.2, 2.6, 4),
    createBed('court-approach-bed-southwest', 18.5, 3.3, 4.2, 2.6, 7),
    createBed('court-approach-bed-southeast', 24.7, 3.3, 2.4, 2.6, 2),
    createBed('court-approach-bed-grove-entry', 11, 11, 4.4, 3, 3),
    createBed('court-approach-bed-grove-mid', 12.5, 19.5, 5.6, 3.6, 6),
    createBed('court-approach-bed-grove-north', 13, 28.5, 4.8, 3.2, 1),
    createBed('court-approach-bed-loop-west', 18.5, 27.5, 3.4, 2.6, 5),
    createBed('court-approach-bed-loop-north', 25.5, 34, 4.2, 2.8, 2),
  ]);

  const trees = Object.freeze([
    Object.freeze({ x: -5.25, z: -6.45, species: 'flowering-tree', variant: 1 }),
    Object.freeze({ x: 5.25, z: 6.45, species: 'fan-palm', variant: 2 }),
    Object.freeze({ x: -5.25, z: 6.45, species: 'broadleaf-shade', variant: 0 }),
    Object.freeze({ x: 17.2, z: -7.3, species: 'flowering-tree', variant: 3 }),
    Object.freeze({ x: 17.2, z: 3.3, species: 'broadleaf-shade', variant: 1 }),
    Object.freeze({ x: 15, z: 10, species: 'cypress', variant: 2 }),
    Object.freeze({ x: 19, z: 16, species: 'flowering-tree', variant: 1 }),
    Object.freeze({ x: 17, z: 23, species: 'broadleaf-shade', variant: 2 }),
    Object.freeze({ x: 17, z: 30, species: 'fan-palm', variant: 3 }),
  ]);
  const benches = Object.freeze([
    Object.freeze({ x: 0, z: -4.05, yaw: 0 }),
    Object.freeze({ x: -4.05, z: 0, yaw: Math.PI / 2 }),
    Object.freeze({ x: 0, z: 4.05, yaw: Math.PI }),
    Object.freeze({ x: 24.7, z: 0.2, yaw: Math.PI / 2 }),
    Object.freeze({ x: 18, z: 13, yaw: Math.PI / 2 }),
    Object.freeze({ x: 18, z: 27, yaw: Math.PI / 2 }),
  ]);
  const lamps = Object.freeze([
    Object.freeze({ x: 0, z: -8.3 }),
    Object.freeze({ x: -6.35, z: 0 }),
    Object.freeze({ x: 0, z: 8.3 }),
    Object.freeze({ x: 24.7, z: -4.8 }),
    Object.freeze({ x: 19, z: 8 }),
    Object.freeze({ x: 21, z: 22 }),
  ]);
  const colliders = Object.freeze([
    Object.freeze({ id: 'court-fountain', x: 0, z: 0, width: 4.8, depth: 4.8, height: 2.4 }),
    ...beds.map(bed => Object.freeze({ id: bed.id, x: bed.x, z: bed.z, width: bed.width, depth: bed.depth, height: bed.height })),
    ...benches.map((bench, index) => Object.freeze({ id: `court-bench-${index + 1}`, x: bench.x, z: bench.z, width: 1.9, depth: 0.82, height: 1.1, yaw: bench.yaw })),
    ...lamps.map((lamp, index) => Object.freeze({ id: `court-lamp-${index + 1}`, x: lamp.x, z: lamp.z, width: 0.38, depth: 0.38, height: 4.5 })),
    ...boundarySegments.map(segment => Object.freeze({ id: segment.id, x: segment.x, z: segment.z, width: segment.length, depth: segment.depth, height: segment.height, yaw: segment.yaw })),
  ]);

  return Object.freeze({
    ...COURT,
    renderAnchor: COURT.center,
    landscapeExtensions: Object.freeze([APPROACH_EXTENSION]),
    outline,
    boundarySegments,
    paths,
    plaza: Object.freeze({ x: 0, z: 0, radius: 5 }),
    fountain: Object.freeze({ x: 0, z: 0, basinRadius: 2.4, waterRadius: 1.9, height: 2.4 }),
    beds,
    trees,
    benches,
    lamps,
    gates: Object.freeze([[7, -1.79]]),
    colliders,
  });
}
