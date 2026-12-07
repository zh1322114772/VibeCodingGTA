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
    ...[-.32, 0, .32].map((x, index) => part('foliage', index === 1 ? 'foliageLight' : 'foliage',
      [x * feature.width, .57, 0], [.45, .42, .46])),
  ],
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
