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
  const neonDeco = parcel.hub === 'neon-mile' && parcel.kit === 'art-deco';
  const rhythmStyle = parcel.kit === 'art-deco'
    ? (neonDeco ? { spacing: 3.8, spacingStep: .35, width: .38, widthStep: .045, depth: .3, depthStep: .05 }
      : { spacing: 4.5, spacingStep: .4, width: .32, widthStep: .03, depth: .27, depthStep: .035 })
    : parcel.kit === 'midrise-commercial'
      ? { spacing: 5.2, spacingStep: .55, width: .29, widthStep: .03, depth: .24, depthStep: .03 }
      : parcel.kit === 'office-tower'
        ? { spacing: 7.2, spacingStep: .65, width: .22, widthStep: .03, depth: .22, depthStep: .03 }
        : { spacing: 5.6, spacingStep: .6, width: .24, widthStep: .03, depth: .22, depthStep: .03 };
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
      // Stable kit and district profiles give each frontage a legible vertical
      // rhythm; parcel hashing changes its spacing and pier proportions.
      const rhythm = stableHash(`${parcel.id}:${frame.yaw}:${section.start}`);
      const spacing = rhythmStyle.spacing + ((rhythm >>> 5) % 5) * rhythmStyle.spacingStep;
      const pierCount = Math.max(2, Math.floor(face.length / spacing));
      for (let index = 0; index <= pierCount; index += 1) {
        const along = -face.length * .42 + face.length * .84 * index / pierCount;
        add(face, along, (section.start + section.end) * height / 2,
          rhythmStyle.width + ((rhythm >>> 11) % 4) * rhythmStyle.widthStep,
          Math.max(.24, sectionHeight - .24), rhythmStyle.depth + ((rhythm >>> 14) % 4) * rhythmStyle.depthStep, 'pier');
      }
    }
  }

  return Object.freeze(details);
}
