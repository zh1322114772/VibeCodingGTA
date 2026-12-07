const SHRUB_VARIANTS = 8;
const FLOWER_VARIANTS = 8;

function parcelSalt(parcel) {
  const value = `${parcel.id ?? ''}:${parcel.palette ?? 0}`;
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function site(kind, role, localX, localZ, scale, variant) {
  return Object.freeze({
    kind,
    role,
    localX,
    localZ,
    scale: Object.freeze(scale),
    variant,
  });
}

function flowerBed(sites, parcel, role, x, z, salt, cluster = 0) {
  // A compact triangular grouping reads as a maintained bed without filling
  // the clear approach beside it. Its small footprint also avoids road edges.
  const offsets = [[0, 0], [-0.24, 0.3], [0.25, 0.34]];
  for (let index = 0; index < offsets.length; index += 1) {
    const [offsetX, offsetZ] = offsets[index];
    const scale = 0.58 + ((parcel.palette + cluster + index) % 3) * 0.08;
    sites.push(site(
      'flower', role, x + offsetX, z + offsetZ,
      [scale, scale * 0.86, scale],
      (salt + cluster * 3 + index * 2) % FLOWER_VARIANTS,
    ));
  }
}

/**
 * Return a deterministic planting plan in house-local coordinates. Side
 * hedges define the lot, paired beds frame the walk, and a broken front hedge
 * gives each home a maintained but individual street edge. The renderer keeps
 * these as chunk-owned shrub/flower instances.
 */
export function residentialYardPlanting(parcel) {
  if (!parcel || parcel.kit !== 'detached-house') return Object.freeze([]);

  const sites = [];
  const salt = parcelSalt(parcel);
  const frontageWidth = parcel.frontageWidth ?? parcel.width + 4;
  const frontageEnd = frontageWidth / 2 - 0.9;
  // Planned residential streets use a slightly tighter rhythm than rural
  // parcels, so the planted edge stays legible across the narrower frontage
  // cadence. Wide rural/desert lots keep the existing sparse rhythm.
  const frontageStep = frontageWidth <= 36 ? 1.15 : 1.35;
  const pathHalfWidth = 0.7;

  const sideX = parcel.width / 2 + 1.35;
  const sideStart = -parcel.depth * 0.38;
  const sideStep = parcel.depth * 0.12;

  for (const side of [-1, 1]) {
    for (let index = 0; index < 7; index += 1) {
      const scale = 0.68 + ((parcel.palette + index + (side > 0 ? 2 : 0)) % 4) * 0.05;
      sites.push(site('shrub', 'side-hedge', side * sideX,
        sideStart + index * sideStep,
        [scale, scale * (0.88 + (index % 3) * 0.06), scale],
        (parcel.palette + index * 2 + (side > 0 ? 3 : 0)) % SHRUB_VARIANTS));
    }
  }

  // Two dense, low beds on each side of the front walk tie the building to
  // the sidewalk. Their nearest edge remains at least 0.4 m from the 1.4 m
  // path, and the rest of the frontage stays open for driveway access.
  const frontageZ = Math.min(parcel.depth / 2 + 6, (parcel.frontageSetback ?? 28) - 9);
  const bedX = pathHalfWidth + 1.7;
  for (const side of [-1, 1]) {
    flowerBed(sites, parcel, 'entry-bed', side * bedX, parcel.depth / 2 + 1.6, salt, side + 2);
    flowerBed(sites, parcel, 'entry-bed', side * bedX, parcel.depth / 2 + 3.2, salt, side + 5);
  }

  // Stagger the side runs and interrupt them near the walk to avoid the
  // repetitive unbroken hedge strip of the earlier layout.
  for (const side of [-1, 1]) {
    for (let localX = 1.65, index = 0; localX <= frontageEnd; localX += frontageStep, index += 1) {
      const scale = 0.74 + ((parcel.palette + index + (side > 0 ? 2 : 0)) % 4) * 0.045;
      const z = frontageZ + ((index + (side > 0 ? 1 : 0)) % 2) * 0.42;
      if (Math.abs(z - (parcel.depth / 2 + 1.6)) < 0.55 && localX < 3.4) continue;
      sites.push(site('shrub', 'street-hedge', side * localX, z,
        [scale, scale * (0.56 + (index % 2) * 0.06), scale],
        (parcel.palette + index * 3 + (side > 0 ? 1 : 0)) % SHRUB_VARIANTS));
    }
  }

  return Object.freeze(sites);
}

/**
 * Return a light, broken boundary planting plan for rural house lots. These
 * windbreak and hedgerow clumps soften the edge between a farmhouse and open
 * land without turning the whole parcel into a suburban garden.
 */
export function ruralParcelPlanting(parcel) {
  if (!parcel || parcel.kit !== 'rural'
      || !Number.isFinite(parcel.width) || !Number.isFinite(parcel.depth)
      || parcel.width <= 0 || parcel.depth <= 0) return Object.freeze([]);

  const sites = [];
  const salt = parcelSalt(parcel);
  const palette = Number.isInteger(parcel.palette) ? parcel.palette : 0;
  const sideX = parcel.width / 2 + 2.2;
  const sideStart = -parcel.depth * 0.12;
  const sideEnd = parcel.depth * 0.38;
  const sideStep = Math.max(3.8, Math.min(6.2, parcel.depth / 9));

  // Uneven side rows read as field boundaries while leaving gaps for access.
  for (const side of [-1, 1]) {
    for (let index = 0, z = sideStart; z <= sideEnd; index += 1, z += sideStep) {
      if ((index + (side > 0 ? 1 : 0)) % 4 === 2) continue;
      const scale = 0.78 + ((palette + index + (side > 0 ? 2 : 0)) % 4) * 0.09;
      sites.push(site('shrub', 'rural-boundary', side * sideX,
        z + (side > 0 ? sideStep * 0.2 : 0),
        [scale, scale * (0.9 + (index % 2) * 0.08), scale],
        (salt + index * 3 + (side > 0 ? 5 : 0)) % SHRUB_VARIANTS));
    }
  }

  // Short rear groups connect the side runs without enclosing the front yard.
  const rearZ = parcel.depth / 2 + 2.4;
  const rearStep = Math.max(5, Math.min(8, parcel.width / 7));
  const rearLimit = parcel.width * 0.34;
  for (let index = 0, x = -rearLimit; x <= rearLimit; index += 1, x += rearStep) {
    if (index % 4 === 1) continue;
    const scale = 0.84 + ((palette + index * 2) % 3) * 0.1;
    sites.push(site('shrub', 'rural-boundary', x, rearZ,
      [scale, scale * (0.88 + (index % 2) * 0.1), scale],
      (salt + index * 5 + 2) % SHRUB_VARIANTS));
  }

  return Object.freeze(sites);
}
