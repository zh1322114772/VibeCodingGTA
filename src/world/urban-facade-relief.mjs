import { urbanBuildingProfile, urbanBuildingDimensionsAt, urbanBuildingVariantForParcel } from './urban-building-massing.mjs';

const CITY_CORE_HUBS = new Set(['downtown', 'neon-mile']);
const DETAIL_KITS = new Set(['office-tower', 'midrise-commercial', 'art-deco', 'apartment']);

function stableHash(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Return deterministic physical facade bands and piers for urban-core parcels. */
export function createUrbanFacadeRelief(parcel) {
  if (!parcel || !CITY_CORE_HUBS.has(parcel.hub) || !DETAIL_KITS.has(parcel.kit)) return [];
  const { width, depth, height } = parcel;
  const variant = urbanBuildingVariantForParcel(parcel);
  if (![width, depth, height].every(Number.isFinite) || width <= 0 || depth <= 0 || height < 6) {
    throw new RangeError('Urban facade relief needs positive dimensions and at least 6 m of height');
  }

  const frames = [
    { yaw: 0, alongX: true, outward: 1 },
    { yaw: Math.PI, alongX: true, outward: -1 },
    { yaw: Math.PI / 2, alongX: false, outward: 1 },
    { yaw: -Math.PI / 2, alongX: false, outward: -1 },
  ];
  const trim = parcel.kit === 'art-deco' ? '#e8d7b7' : '#d7d1c5';
  const details = [];
  const add = (face, along, y, sx, sy, sz, kind) => details.push(Object.freeze({
    localX: face.centerX + (face.alongX ? along : 0),
    localZ: face.centerZ + (face.alongX ? 0 : along),
    y, sx, sy, sz, yaw: face.yaw, color: trim, kind,
  }));

  const faceAt = (frame, dimensions) => ({
    centerX: frame.alongX ? 0 : frame.outward * (width * dimensions.width / 2 + .085),
    centerZ: frame.alongX ? frame.outward * (depth * dimensions.depth / 2 + .085) : 0,
    length: frame.alongX ? width * dimensions.width : depth * dimensions.depth,
    yaw: frame.yaw,
    alongX: frame.alongX,
  });
  for (const frame of frames) {
    // Floor belts follow each setback so they stay attached to the stepped walls.
    for (let y = 3.2; y < height - 1; y += 3.2) {
      const face = faceAt(frame, urbanBuildingDimensionsAt(parcel.kit, y / height, variant));
      add(face, 0, y, face.length + .12, .075, .18, 'floor-band');
    }
    const roofFace = faceAt(frame, urbanBuildingDimensionsAt(parcel.kit, .999, variant));
    add(roofFace, 0, height - .18, roofFace.length + .28, .24, .2, 'cornice');

    // Piers restart at each setback and fit the wall section they articulate.
    for (const section of urbanBuildingProfile(parcel.kit, variant)) {
      const face = faceAt(frame, section);
      const sectionHeight = (section.end - section.start) * height;
      if (sectionHeight < .5) continue;
      // A stable parcel/side rhythm gives neighboring fronts a different
      // pilaster cadence without dropping the minimum three piers per tier.
      const rhythm = stableHash(`${parcel.id}:${frame.yaw}:${section.start}`);
      const spacing = 4.8 + ((rhythm >>> 5) % 6) * .7;
      const pierCount = Math.max(2, Math.floor(face.length / spacing));
      for (let index = 0; index <= pierCount; index += 1) {
        const along = -face.length * .42 + face.length * .84 * index / pierCount;
        add(face, along, (section.start + section.end) * height / 2,
          .13 + ((rhythm >>> 11) % 3) * .025,
          Math.max(.24, sectionHeight - .24), .2 + ((rhythm >>> 14) % 3) * .025, 'pier');
      }
    }
  }

  return Object.freeze(details);
}
