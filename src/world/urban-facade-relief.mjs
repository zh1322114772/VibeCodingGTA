const CITY_CORE_HUBS = new Set(['downtown', 'neon-mile']);
const DETAIL_KITS = new Set(['office-tower', 'midrise-commercial', 'art-deco', 'apartment']);

/** Return deterministic physical facade bands and piers for urban-core parcels. */
export function createUrbanFacadeRelief(parcel) {
  if (!parcel || !CITY_CORE_HUBS.has(parcel.hub) || !DETAIL_KITS.has(parcel.kit)) return [];
  const { width, depth, height } = parcel;
  if (![width, depth, height].every(Number.isFinite) || width <= 0 || depth <= 0 || height < 6) {
    throw new RangeError('Urban facade relief needs positive dimensions and at least 6 m of height');
  }

  const faces = [
    { centerX: 0, centerZ: depth / 2 + .085, length: width, yaw: 0, alongX: true },
    { centerX: 0, centerZ: -depth / 2 - .085, length: width, yaw: Math.PI, alongX: true },
    { centerX: width / 2 + .085, centerZ: 0, length: depth, yaw: Math.PI / 2, alongX: false },
    { centerX: -width / 2 - .085, centerZ: 0, length: depth, yaw: -Math.PI / 2, alongX: false },
  ];
  const trim = parcel.kit === 'art-deco' ? '#e8d7b7' : '#d7d1c5';
  const details = [];
  const add = (face, along, y, sx, sy, sz, kind) => details.push(Object.freeze({
    localX: face.centerX + (face.alongX ? along : 0),
    localZ: face.centerZ + (face.alongX ? 0 : along),
    y, sx, sy, sz, yaw: face.yaw, color: trim, kind,
  }));

  for (const face of faces) {
    // Floor belts sit between the existing window rows and continue around corners.
    for (let y = 3.2; y < height - 1; y += 3.2) {
      add(face, 0, y, face.length + .12, .075, .18, 'floor-band');
    }
    add(face, 0, height - .18, face.length + .28, .24, .2, 'cornice');

    // Narrow piers articulate long walls without covering the window openings.
    const pierCount = Math.max(2, Math.floor(face.length / 7.5));
    for (let index = 0; index <= pierCount; index += 1) {
      const along = -face.length * .42 + face.length * .84 * index / pierCount;
      add(face, along, height / 2, .13, height - .24, .19, 'pier');
    }
  }

  return Object.freeze(details);
}
