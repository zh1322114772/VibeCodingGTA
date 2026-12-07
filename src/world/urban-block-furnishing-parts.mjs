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
  tree: () => [
    part('cylinder', 'bronze', [0, 1.15, 0], [.28, 2.3, .28]),
    part('foliage', 'foliage', [0, 3.05, 0], [1.18, 1.28, 1.18]),
    part('foliage', 'foliageLight', [.43, 2.82, .18], [.72, .82, .72]),
  ],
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
