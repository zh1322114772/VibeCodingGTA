const NEON_MILE_GARDEN = Object.freeze({
  id: 'neon-mile-lantern-garden',
  name: 'Lantern Garden',
  regionId: 'neon-mile',
  center: Object.freeze([1090, -740]),
  rotation: 2.2848870254070546,
  width: 44,
  depth: 66,
  accessRoadId: 'neon-mile-ocean-drive',
  surfaceStyle: 'warm-limestone',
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
    outline: ellipsePoints(width * 0.5, depth * 0.5, 20),
  });
}

/** Authored public garden in a large Neon Mile open block. Coordinates use scene-local metres. */
export function createNeonMileGardenPlan() {
  const approachStart = [31.321, -140.12];
  const parkCosine = Math.cos(NEON_MILE_GARDEN.rotation);
  const parkSine = Math.sin(NEON_MILE_GARDEN.rotation);
  const renderAnchor = Object.freeze([
    NEON_MILE_GARDEN.center[0] + parkCosine * approachStart[0] + parkSine * approachStart[1],
    NEON_MILE_GARDEN.center[1] - parkSine * approachStart[0] + parkCosine * approachStart[1],
  ]);
  const approachLocalYaw = 2.82 - NEON_MILE_GARDEN.rotation;
  const cameraAlignedPoint = [
    approachStart[0] + 20 * Math.sin(approachLocalYaw),
    approachStart[1] + 20 * Math.cos(approachLocalYaw),
  ];
  const paths = Object.freeze([
    Object.freeze({
      id: 'arterial-garden-approach',
      width: 2.8,
      role: 'approach',
      // This reaches the existing signalized Neon Mile junction, then follows
      // the public-space edge to the garden's north entry sidewalk.
      points: freezePoints([
        approachStart,
        cameraAlignedPoint,
        [42.218, -117.584], [39.432, -111.967],
        [35.015, -106.144], [30.825, -100.198],
        [28.716, -94.209], [25, -22], [22, -24],
      ]),
    }),
    Object.freeze({
      id: 'main-promenade',
      width: 3.4,
      role: 'primary',
      points: freezePoints([[22, 0], [18, 0], [13, 0], [8, 0]]),
    }),
    Object.freeze({
      id: 'garden-loop',
      width: 2.5,
      role: 'loop',
      points: ellipsePoints(14, 22, 32),
    }),
    Object.freeze({
      id: 'north-entry',
      width: 2.8,
      role: 'entry',
      points: freezePoints([[22, -24], [18.5, -24], [15.5, -21], [13.2, -17.6]]),
    }),
    Object.freeze({
      id: 'south-entry',
      width: 2.8,
      role: 'entry',
      points: freezePoints([[22, 24], [18.5, 24], [15.5, 21], [13.2, 17.6]]),
    }),
    Object.freeze({
      id: 'outer-sidewalk',
      width: 2.4,
      role: 'sidewalk',
      points: freezePoints([[23.2, -24], [23.2, 0], [23.2, 24]]),
    }),
  ]);

  const beds = Object.freeze([
    createBed('approach-bed-viewpoint', 31.603, -128.662, 3.4, 4.4, 7),
    createBed('approach-bed-west-mid', 16, -88, 4.2, 5.6, 4),
    createBed('approach-bed-west-south', 16, -60, 4.8, 5.4, 5),
    createBed('approach-bed-east-north', 70, -116, 4.2, 5.6, 6),
    createBed('coral-bed-nw', -6.8, -8.2, 4.4, 5.8, 0),
    createBed('fern-bed-ne', 6.8, -8.2, 4.4, 5.8, 1),
    createBed('fern-bed-sw', -6.8, 8.2, 4.4, 5.8, 2),
    createBed('coral-bed-se', 6.8, 8.2, 4.4, 5.8, 3),
    createBed('edge-bed-north', 0, -27, 6.2, 4.8, 1),
    createBed('edge-bed-south', 0, 27, 6.2, 4.8, 2),
  ]);

  const trees = Object.freeze([
    [44, -130, 'fan-palm', 2], [39, -103, 'flowering-tree', 1],
    [39, -76, 'broadleaf-shade', 0], [39, -49, 'ornamental-palm', 3],
    [-17.5, -27, 'fan-palm', 0], [-17.5, -10, 'flowering-tree', 1],
    [-17.5, 10, 'broadleaf-shade', 2], [-17.5, 27, 'ornamental-palm', 3],
    [17.5, -27, 'ornamental-palm', 1], [17.5, -10, 'broadleaf-shade', 2],
    [17.5, 10, 'flowering-tree', 3], [17.5, 27, 'fan-palm', 0],
  ].map(([x, z, species, variant]) => Object.freeze({ x, z, species, variant })));

  const benches = Object.freeze([
    Object.freeze({ x: 49, z: -102, yaw: 0.28 }),
    Object.freeze({ x: 49, z: -74, yaw: -0.24 }),
    Object.freeze({ x: -7.6, z: -4.5, yaw: 1.03 }),
    Object.freeze({ x: 7.6, z: -4.5, yaw: -2.11 }),
    Object.freeze({ x: -7.6, z: 4.5, yaw: 2.11 }),
    Object.freeze({ x: 7.6, z: 4.5, yaw: -1.03 }),
  ]);

  const lamps = Object.freeze([
    Object.freeze({ x: 46, z: -130 }),
    Object.freeze({ x: 46, z: -100 }),
    Object.freeze({ x: 46, z: -70 }),
    Object.freeze({ x: 19.2, z: -15 }),
    Object.freeze({ x: 19.2, z: 15 }),
    Object.freeze({ x: -19.2, z: -15 }),
    Object.freeze({ x: -19.2, z: 15 }),
  ]);

  const outline = freezePoints([
    [-22, -27], [-17, -33], [17, -33], [22, -27],
    [22, 27], [17, 33], [-17, 33], [-22, 27],
  ]);

  const boundarySegments = Object.freeze(outline.flatMap((point, index) => {
    const next = outline[(index + 1) % outline.length];
    if (point[0] === 22 && next[0] === 22) return [];
    const dx = next[0] - point[0], dz = next[1] - point[1];
    return [Object.freeze({
      id: `garden-edge-${index + 1}`,
      x: (point[0] + next[0]) / 2,
      z: (point[1] + next[1]) / 2,
      length: Math.hypot(dx, dz),
      yaw: Math.atan2(-dz, dx),
      height: 0.42,
      depth: 0.34,
    })];
  }));

  const colliders = Object.freeze([
    Object.freeze({ id: 'fountain', x: 0, z: 0, width: 5.4, depth: 5.4, height: 2.4 }),
    ...beds.map(bed => Object.freeze({ id: bed.id, x: bed.x, z: bed.z, width: bed.width, depth: bed.depth, height: bed.height })),
    ...benches.map((bench, index) => Object.freeze({ id: `bench-${index + 1}`, x: bench.x, z: bench.z, width: 1.9, depth: 0.82, height: 1.1, yaw: bench.yaw })),
    ...lamps.map((lamp, index) => Object.freeze({ id: `lamp-${index + 1}`, x: lamp.x, z: lamp.z, width: 0.38, depth: 0.38, height: 4.5 })),
    ...boundarySegments.map(segment => Object.freeze({ id: segment.id, x: segment.x, z: segment.z, width: segment.length, depth: segment.depth, height: segment.height, yaw: segment.yaw })),
  ]);

  return Object.freeze({
    ...NEON_MILE_GARDEN,
    // The mesh stage is owned by one streamed chunk. Anchor it at the approach
    // so the long approach remains available while the player is on the route.
    renderAnchor,
    outline,
    boundarySegments,
    paths,
    plaza: Object.freeze({ x: 0, z: 0, radius: 7.2 }),
    fountain: Object.freeze({ x: 0, z: 0, basinRadius: 2.45, waterRadius: 1.93, height: 2.4 }),
    beds,
    trees,
    benches,
    lamps,
    gates: Object.freeze([[22, -24], [22, 0], [22, 24]].map(point => Object.freeze(point))),
    colliders,
  });
}
