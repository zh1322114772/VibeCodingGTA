const TREE_SPECIES_BY_DISTRICT = Object.freeze({
  downtown: Object.freeze(['oak', 'flowering-tree', 'broadleaf-shade', 'cypress']),
  'neon-mile': Object.freeze(['ornamental-palm', 'flowering-tree', 'fan-palm', 'broadleaf-shade']),
});
const DEFAULT_TREE_SPECIES = Object.freeze(['broadleaf-shade', 'oak', 'flowering-tree', 'cypress']);
const TREE_VARIANT_SCALE = Object.freeze([0.9, 0.96, 1.04, 1.1]);
const TREE_VARIANT_HEIGHT = Object.freeze([0.9, 0.98, 1.06, 1.14]);

const COMPONENTS_BY_KIND = Object.freeze({
  fountain: feature => [
    part('cylinder', 'stone', [0, .2, 0], [feature.width, .4, feature.depth]),
    part('cylinder', 'water', [0, .415, 0], [feature.width * .72, .03, feature.depth * .72]),
    part('cylinder', 'lightStone', [0, .7, 0], [.25, .55, .25]),
  ],
  sculpture: feature => [
    part('box', 'stone', [0, .25, 0], [feature.width * .68, .5, feature.depth * .68]),
    part('foliage', 'bronze', [0, 1.25, 0], [.48, .92, .48]),
  ],
  raisedBed: feature => [
    part('box', 'lightStone', [0, .22, 0], [feature.width, .44, feature.depth]),
    part('box', 'mulch', [0, .465, 0], [feature.width * .88, .09, feature.depth * .78]),
    ...[
      [-.31, -.11, .32, .73, .42, .38, 'foliage'],
      [-.1, .12, .34, .91, .46, .41, 'foliageLight'],
      [.14, -.13, .32, .68, .4, .36, 'foliage'],
      [.33, .11, .36, .82, .43, .39, 'foliageLight'],
    ].map(([x, z, y, sy, sx, sz, material]) => part('foliage', material,
      [x * feature.width, y, z * feature.depth], [sx * feature.width * .2, sy * .44, sz * feature.depth * .2])),
    ...[
      [-.22, .13, .55, 'foliageLight'],
      [-.01, -.12, .59, 'foliage'],
      [.23, .14, .56, 'foliageLight'],
    ].map(([x, z, y, material]) => part('foliage', material,
      [x * feature.width, y, z * feature.depth], [feature.width * .13, .26, feature.depth * .14])),
  ],
  landscapeBed: feature => {
    const edge = Math.min(.08, feature.width * .035, feature.depth * .035);
    return [
      part('box', 'mulch', [0, .03, 0], [feature.width * .92, .06, feature.depth * .92]),
      part('box', 'stone', [0, .075, -feature.depth / 2 + edge / 2], [feature.width, .15, edge]),
      part('box', 'stone', [0, .075, feature.depth / 2 - edge / 2], [feature.width, .15, edge]),
      part('box', 'stone', [-feature.width / 2 + edge / 2, .075, 0], [edge, .15, feature.depth - edge * 2]),
      part('box', 'stone', [feature.width / 2 - edge / 2, .075, 0], [edge, .15, feature.depth - edge * 2]),
      ...[
        [-.31, -.22, .29, .34, .09, .11, 'foliage'],
        [-.12, .18, .39, .4, .1, .12, 'foliageLight'],
        [.11, -.17, .32, .36, .095, .1, 'foliage'],
        [.32, .21, .35, .38, .09, .12, 'foliageLight'],
        [-.32, .26, .22, .22, .075, .09, 'foliageLight'],
        [-.03, -.27, .24, .24, .085, .09, 'foliage'],
        [.25, -.28, .26, .25, .08, .1, 'foliageLight'],
        [.02, .03, .26, .24, .075, .09, 'foliage'],
      ].map(([x, z, y, sy, sx, sz, material]) => part('foliage', material,
        [x * feature.width, y, z * feature.depth], [sx * feature.width, sy, sz * feature.depth])),
    ];
  },
  gardenIsland: feature => {
    const edge = .14, width = feature.width, depth = feature.depth;
    return [
      part('box', 'mulch', [0, .07, 0], [width - edge * 2, .14, depth - edge * 2]),
      part('box', 'stone', [0, .12, -depth / 2 + edge / 2], [width, .24, edge]),
      part('box', 'stone', [0, .12, depth / 2 - edge / 2], [width, .24, edge]),
      part('box', 'stone', [-width / 2 + edge / 2, .12, 0], [edge, .24, depth - edge * 2]),
      part('box', 'stone', [width / 2 - edge / 2, .12, 0], [edge, .24, depth - edge * 2]),
      part('cylinder', 'bronze', [0, 2.05, 0], [.42, 3.9, .42]),
      part('foliage', 'foliage', [0, 4.45, 0], [2.15, 2.2, 2.15]),
      part('foliage', 'foliageLight', [-1.15, 4.05, .48], [1.6, 1.7, 1.6]),
      part('foliage', 'foliage', [1.18, 3.95, -.52], [1.55, 1.65, 1.55]),
      ...[
        [-.34, -.34, .54, 1.15, .72, 1.05, 'foliage'],
        [.34, -.34, .55, 1.1, .78, 1.08, 'foliageLight'],
        [-.38, 0, .48, 1, .72, .95, 'foliageLight'],
        [.38, 0, .51, 1.05, .77, 1, 'foliage'],
        [-.31, .34, .53, 1.1, .74, 1, 'foliageLight'],
        [.31, .34, .5, 1.05, .72, .95, 'foliage'],
      ].map(([x, z, y, sx, sy, sz, material]) => part('foliage', material,
        [x * width, y, z * depth], [sx, sy, sz])),
    ];
  },
  flowerCluster: feature => {
    const seed = Number.isInteger(feature.seed) ? feature.seed >>> 0 : 0;
    const flowers = ['flowerPink', 'flowerGold', 'flowerCream'];
    const offsets = [[-.31, -.18], [-.08, .27], [.16, -.23], [.33, .16], [0, -.02]];
    return [
      part('foliage', 'flowerBase', [-.18, .18, .04], [.62, .28, .52]),
      part('foliage', 'flowerBase', [.17, .2, -.08], [.54, .26, .56]),
      ...offsets.map(([x, z], index) => part('foliage', flowers[(seed + index * 7) % flowers.length],
        [x * feature.width, .56 + (index % 2) * .055, z * feature.depth], [.19, .23, .19])),
    ];
  },
  tree: feature => {
    const species = Object.hasOwn(TREE_SPECIES_BY_DISTRICT, feature.district)
      ? TREE_SPECIES_BY_DISTRICT[feature.district] : DEFAULT_TREE_SPECIES;
    const seed = Number.isInteger(feature.seed) ? feature.seed >>> 0 : 0;
    const variant = Math.floor(seed / species.length) % 4;
    const scale = TREE_VARIANT_SCALE[variant];
    const heightScale = TREE_VARIANT_HEIGHT[variant];
    const radius = feature.height * 0.56 * scale;
    return [part(`tree:${species[seed % species.length]}`, 'tree', [0, 0, 0],
      [radius, feature.height * heightScale, radius])];
  },
  bench: feature => [
    part('box', 'metal', [0, .28, 0], [feature.width, .12, feature.depth]),
    part('box', 'lightStone', [0, .62, -feature.depth * .36], [feature.width, .55, .12]),
    ...[-.38, .38].map(x => part('box', 'metal', [x * feature.width, .14, 0], [.1, .28, feature.depth * .72])),
  ],
  lamp: feature => [
    part('cylinder', 'metal', [0, feature.height * .43, 0], [.11, feature.height * .86, .11]),
    part('box', 'lamp', [0, feature.height * .91, 0], [.42, .24, .34]),
  ],
});

function part(geometry, material, position, scale) {
  return Object.freeze({
    geometry,
    material,
    position: Object.freeze(position),
    scale: Object.freeze(scale),
  });
}

/** Local component transforms for the detailed, static urban-block furnishings. */
export function urbanBlockFurnishingParts(feature) {
  if (!feature || typeof feature.kind !== 'string' || !COMPONENTS_BY_KIND[feature.kind]
      || ![feature.width, feature.depth, feature.height].every(value => Number.isFinite(value) && value > 0)) {
    throw new TypeError('Urban furnishing parts need a supported kind and positive dimensions');
  }
  return Object.freeze(COMPONENTS_BY_KIND[feature.kind](feature));
}
