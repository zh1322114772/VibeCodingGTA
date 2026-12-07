const TREE_SPECIES = Object.freeze([
  'flowering-tree', 'fan-palm', 'broadleaf-shade', 'ornamental-palm',
]);

const freezePoints = points => Object.freeze(points.map(point => Object.freeze(point)));

function ellipsePoints(radiusX, radiusZ, count = 48) {
  return freezePoints(Array.from({ length: count }, (_, index) => {
    const angle = Math.PI * 2 * index / count;
    return [radiusX * Math.cos(angle), radiusZ * Math.sin(angle)];
  }));
}

function createBed(id, x, z, palette) {
  const width = 9.2, depth = 6.4;
  const shrubs = [], flowers = [];
  for (let row = -1; row <= 1; row += 1) for (let column = -1; column <= 1; column += 1) {
    if (column !== 0 || row !== 0) shrubs.push(Object.freeze({
      x: x + column * width * .24,
      z: z + row * depth * .22,
      variant: (palette + column * 3 + row * 5 + 40) % 8,
      scale: .82 + ((palette + column - row + 8) % 4) * .09,
    }));
    if ((row + column + palette) % 2 === 0) flowers.push(Object.freeze({
      x: x + column * width * .31,
      z: z + row * depth * .3,
      variant: (palette * 3 + column * 2 + row + 24) % 8,
      scale: .88 + ((palette + column + row + 8) % 3) * .12,
    }));
  }
  return Object.freeze({
    id, x, z, width, depth, height: .48, palette,
    shrubs: Object.freeze(shrubs), flowers: Object.freeze(flowers),
    outline: ellipsePoints(width * .5, depth * .5, 20),
  });
}

function makeColliders(beds, benches, lamps) {
  return Object.freeze([
    Object.freeze({ id: 'commons-fountain', x: 0, z: 0, width: 7.4, depth: 7.4, height: 2.8 }),
    ...beds.map(bed => Object.freeze({
      id: bed.id, x: bed.x, z: bed.z, width: bed.width, depth: bed.depth, height: bed.height,
    })),
    ...benches.map((bench, index) => Object.freeze({
      id: `commons-bench-${index + 1}`, x: bench.x, z: bench.z,
      width: 2.1, depth: .86, height: 1.1, yaw: bench.yaw,
    })),
    ...lamps.map((lamp, index) => Object.freeze({
      id: `commons-lamp-${index + 1}`, x: lamp.x, z: lamp.z,
      width: .38, depth: .38, height: 4.8,
    })),
  ]);
}

/** Detailed Downtown garden for the residual interior of the Market Avenue block. */
export function createDowntownMarketCommonsPlan({ center, entrances }) {
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite)
      || !Array.isArray(entrances) || entrances.length !== 2
      || entrances.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) {
    throw new TypeError('Market Commons needs a legacy-space center and its two sidewalk entrances');
  }

  const paths = Object.freeze([
    Object.freeze({ id: 'commons-outer-loop', width: 3.4, role: 'loop', points: ellipsePoints(42, 32) }),
    Object.freeze({ id: 'commons-garden-loop', width: 2.7, role: 'loop', points: ellipsePoints(24, 18, 40) }),
    Object.freeze({
      id: 'commons-market-entry', width: 3.6, role: 'entry',
      points: freezePoints([entrances[0], [115, 110], [105, 78], [92, 45], [78, 20], [50, 10], [42, 0]]),
    }),
    Object.freeze({
      id: 'commons-avenue-entry', width: 3.6, role: 'entry',
      points: freezePoints([entrances[1], [100, 15], [80, 15], [60, 8], [35, 5], [0, 0]]),
    }),
    Object.freeze({
      id: 'commons-plaza-walk', width: 3, role: 'primary',
      points: freezePoints([[-35, 0], [-20, 0], [0, 0], [21, 0], [35, 0]]),
    }),
  ]);

  const beds = Object.freeze(Array.from({ length: 8 }, (_, index) => {
    const angle = Math.PI * 2 * (index + .5) / 8;
    return createBed(`commons-bed-${index + 1}`, Math.cos(angle) * 15, Math.sin(angle) * 11, index % 8);
  }));

  const trees = Object.freeze([
    ...Array.from({ length: 20 }, (_, index) => {
      const angle = Math.PI * 2 * index / 20 + Math.PI / 20;
      return Object.freeze({
        x: Math.cos(angle) * 31, z: Math.sin(angle) * 23,
        species: TREE_SPECIES[index % TREE_SPECIES.length], variant: index % 4,
      });
    }),
    ...Array.from({ length: 28 }, (_, index) => {
      const angle = Math.PI * 2 * index / 28;
      return Object.freeze({
        x: Math.cos(angle) * 37, z: Math.sin(angle) * 27,
        species: TREE_SPECIES[(index + 1) % TREE_SPECIES.length], variant: (index + 2) % 4,
      });
    }),
  ]);

  const benches = Object.freeze(Array.from({ length: 12 }, (_, index) => {
    const angle = Math.PI * 2 * index / 12 + Math.PI / 12;
    return Object.freeze({
      x: Math.cos(angle) * 29, z: Math.sin(angle) * 21,
      yaw: angle + Math.PI / 2,
    });
  }));

  const lamps = Object.freeze(Array.from({ length: 16 }, (_, index) => {
    const angle = Math.PI * 2 * index / 16;
    return Object.freeze({ x: Math.cos(angle) * 40, z: Math.sin(angle) * 30 });
  }));

  const gates = Object.freeze(entrances.map(point => Object.freeze(point)));
  const colliders = makeColliders(beds, benches, lamps);
  return Object.freeze({
    id: 'downtown-market-commons',
    name: 'Market Commons',
    regionId: 'downtown',
    center: Object.freeze([...center]),
    rotation: 0,
    width: 112,
    depth: 92,
    surfaceStyle: 'warm-limestone',
    outline: ellipsePoints(56, 46, 56),
    boundarySegments: Object.freeze([]),
    paths,
    plaza: Object.freeze({ x: 0, z: 0, radius: 8 }),
    fountain: Object.freeze({ x: 0, z: 0, basinRadius: 3.7, waterRadius: 2.9, height: 2.8 }),
    beds,
    trees,
    benches,
    lamps,
    gates,
    colliders,
  });
}
