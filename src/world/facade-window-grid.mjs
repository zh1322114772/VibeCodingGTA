const DENSE_URBAN_HUBS = new Set(['downtown', 'neon-mile', 'port-azure']);
const WINDOW_KITS = new Set(['office-tower', 'midrise-commercial', 'apartment', 'art-deco']);

/** Return a deterministic facade rhythm, with tighter window spacing in dense city cores. */
export function facadeWindowGrid(parcel) {
  if (!parcel || ![parcel.width, parcel.depth, parcel.height].every(Number.isFinite)
    || parcel.width <= 0 || parcel.depth <= 0 || parcel.height <= 0
    || !Number.isInteger(parcel.palette ?? 0)) {
    throw new RangeError('Facade window grids need positive finite dimensions and an integer palette');
  }

  const palette = parcel.palette ?? 0;
  const dense = DENSE_URBAN_HUBS.has(parcel.hub) && WINDOW_KITS.has(parcel.kit);
  const spacing = dense ? 3.05 + palette * .08 : 5 + palette * .16;
  const minimum = dense ? 3 : 2;
  const maximum = dense ? 9 : 5;
  return Object.freeze({
    columns: Math.max(minimum, Math.min(maximum, Math.floor(parcel.width / spacing))),
    depthColumns: Math.max(minimum, Math.min(maximum, Math.floor(parcel.depth / spacing))),
    floors: Math.max(1, Math.min(8, Math.floor((parcel.height - .8) / 3.2))),
    spacingMeters: spacing,
    dense,
  });
}
