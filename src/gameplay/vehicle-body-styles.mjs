const style = (body, bodyY, cabin, cabinY, cabinZ, glass, glassY, glassZ, extras = []) => Object.freeze({
  body: Object.freeze(body), bodyY,
  cabin: Object.freeze(cabin), cabinY, cabinZ,
  glass: Object.freeze(glass), glassY, glassZ,
  extras: Object.freeze(extras.map(part => Object.freeze({ ...part, position: Object.freeze(part.position), size: Object.freeze(part.size) }))),
});

export const VEHICLE_BODY_STYLES = Object.freeze({
  compact: style([1.94, .62, 3.54], .72, [1.58, .61, 1.48], 1.2, -.12, [1.46, .5, 1.37], 1.23, -.12, [
    { position: [0, .47, -1.8], size: [1.65, .12, .08] },
  ]),
  sedan: style([2.05, .7, 4.1], .78, [1.76, .58, 2.02], 1.31, -.12, [1.61, .47, 1.91], 1.38, -.12),
  sports: style([2.08, .5, 4.42], .68, [1.62, .42, 1.64], 1.08, -.1, [1.48, .34, 1.48], 1.12, -.1, [
    { position: [0, .39, 2.17], size: [1.86, .12, .12] },
    { position: [0, .4, -2.14], size: [1.62, .1, .18] },
  ]),
  suv: style([2.3, .82, 4.34], .9, [2.04, .92, 2.5], 1.66, -.05, [1.88, .67, 2.29], 1.69, -.05, [
    { position: [-1.03, 1.98, -.05], size: [.05, .11, 2.5] },
    { position: [1.03, 1.98, -.05], size: [.05, .11, 2.5] },
  ]),
  pickup: style([2.3, .72, 4.84], .82, [1.82, .68, 1.7], 1.48, -.66, [1.65, .48, 1.52], 1.51, -.66, [
    { position: [0, 1.04, .79], size: [1.92, .13, 1.72] },
    { position: [-1.02, 1.18, .79], size: [.13, .42, 1.72] },
    { position: [1.02, 1.18, .79], size: [.13, .42, 1.72] },
    { position: [0, 1.18, 1.62], size: [2.04, .42, .13] },
  ]),
  'delivery-van': style([2.25, .72, 5.12], .8, [2.08, .94, 1.92], 1.48, -.94, [1.88, .66, 1.62], 1.55, -.94, [
    { position: [-1.14, 1.25, .72], size: [.04, .08, 2.2] },
    { position: [1.14, 1.25, .72], size: [.04, .08, 2.2] },
  ]),
});

export function getVehicleBodyStyle(id) {
  return VEHICLE_BODY_STYLES[id] ?? VEHICLE_BODY_STYLES.sedan;
}
