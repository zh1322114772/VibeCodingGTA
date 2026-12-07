import { forestStandAt } from './forest-biomes.mjs';

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const smoothstep = (low, high, value) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

function hashGrid(x, z) {
  let value = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b);
  value ^= Math.imul((z | 0) ^ 0x85ebca6b, 0xc2b2ae35);
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff;
}

function valueNoise(x, z, scale) {
  const gx = x / scale;
  const gz = z / scale;
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fz = gz - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hashGrid(ix, iz);
  const b = hashGrid(ix + 1, iz);
  const c = hashGrid(ix, iz + 1);
  const d = hashGrid(ix + 1, iz + 1);
  const top = a + (b - a) * ux;
  const bottom = c + (d - c) * ux;
  return top + (bottom - top) * uz;
}

const mix = (a, b, amount) => a.map((channel, index) => channel + (b[index] - channel) * amount);
const toLinearRgb = hex => [1, 3, 5].map(offset => {
  const srgb = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
});

const grassSage = toLinearRgb('#78866d');
const grassDry = toLinearRgb('#8c8065');
const rockSlate = toLinearRgb('#77766f');
const rockSunlit = toLinearRgb('#a39882');
const forestLoam = toLinearRgb('#40372a');
const forestNeedles = toLinearRgb('#30382a');
const forestMoss = toLinearRgb('#4f5e3d');

/** Deterministic crop-field color variation around Golden Valley. */
export function farmlandTerrainColor(x, z, baseHex = '#8a966d') {
  if (![x, z].every(Number.isFinite)) return toLinearRgb(baseHex);
  const warpX = (valueNoise(x + 173, z - 291, 420) - 0.5) * 58;
  const warpZ = (valueNoise(x - 97, z + 431, 360) - 0.5) * 46;
  const fieldX = Math.floor((x + 3000 + warpX) / 220);
  const fieldZ = Math.floor((z + 400 + warpZ) / 180);
  const field = hashGrid(fieldX, fieldZ);
  const cropPalettes = [
    toLinearRgb('#999168'), toLinearRgb('#a3976b'), toLinearRgb('#7f8a64'),
    toLinearRgb('#8b7956'), toLinearRgb('#a9a06f'), toLinearRgb('#71815d'),
  ];
  const crop = cropPalettes[Math.floor(field * cropPalettes.length) % cropPalettes.length];
  const fieldNoise = valueNoise(x + 221, z - 37, 96);
  const variedCrop = crop.map(channel => clamp(channel + (fieldNoise - 0.5) * 0.055));
  const radius = Math.hypot((x + 3000) / 1450, (z + 400) / 1120);
  const farmland = 1 - smoothstep(0.72, 1.08, radius);
  // Keep the terrain-wide crop mosaic legible between the streamed field
  // meshes. Match the authored farmland shader's 0.9 blend so the large
  // regional pattern remains visible at distance without changing urban or
  // forest palettes.
  return mix(toLinearRgb(baseHex), variedCrop, farmland * 0.9);
}

/** Stable mountain ground colors from world coordinates, elevation, and rise per meter. */
export function mountainTerrainColor(x, z, elevation, slope, baseHex = '#668267') {
  if (![x, z, elevation, slope].every(Number.isFinite)) return toLinearRgb(baseHex);

  const broad = valueNoise(x, z, 360);
  const patch = valueNoise(x + 173, z - 291, 145);
  const fine = valueNoise(x - 97, z + 431, 58);
  const warmGrass = smoothstep(0.47, 0.76, broad * 0.72 + patch * 0.28);
  let ground = mix(grassSage, grassDry, warmGrass * 0.72);
  const grain = (fine - 0.5) * 0.08 + (patch - 0.5) * 0.055;
  ground = ground.map(channel => clamp(channel + grain));

  const exposed = clamp(
    0.08
      + smoothstep(0.08, 0.48, slope) * 0.49
      + smoothstep(180, 650, elevation) * 0.22
      + (patch - 0.5) * 0.28,
    0.035,
    0.84,
  );
  const rockTone = mix(rockSlate, rockSunlit, clamp(broad * 0.5 + fine * 0.3 + 0.1));
  ground = mix(ground, rockTone, exposed);

  // Let the mountain palette fade into the established lowland color at foothills.
  return mix(toLinearRgb(baseHex), ground, smoothstep(55, 175, elevation));
}

/** Dark, mottled loam and needles under authored forest stands, fading to alpine rock at height. */
export function forestFloorTerrainColor(x, z, elevation, slope, mountainColor) {
  if (![x, z, elevation, slope].every(Number.isFinite)
      || !Array.isArray(mountainColor) || mountainColor.length !== 3
      || !mountainColor.every(channel => Number.isFinite(channel) && channel >= 0 && channel <= 1)) {
    throw new RangeError('Forest floor color needs finite world coordinates, surface shape, and linear RGB');
  }
  const stand = forestStandAt(x, z);
  if (!stand) return [...mountainColor];

  const broad = valueNoise(x + 83, z - 227, 156);
  const patch = valueNoise(x - 191, z + 113, 48);
  const grain = valueNoise(x + 307, z + 71, 12);
  const needles = mix(forestLoam, forestNeedles, smoothstep(0.28, 0.82, broad));
  const moss = smoothstep(0.44, 0.82, patch) * (stand.regionId === 'pinewood' ? 0.38 : 0.24);
  let floor = mix(needles, forestMoss, moss);
  const colorGrain = (grain - 0.5) * 0.035 + (patch - 0.5) * 0.025;
  floor = floor.map(channel => clamp(channel + colorGrain));

  const slopeExposure = smoothstep(0.22, 0.72, slope) * 0.7;
  const elevationExposure = smoothstep(360, 760, elevation) * (stand.regionId === 'northern-range' ? 0.82 : 0.3);
  const forestBlend = clamp(0.82 - slopeExposure - elevationExposure * 0.65, 0.12, 0.88);
  return mix(mountainColor, floor, forestBlend);
}
