const band = (start, end, width, depth) => Object.freeze({ start, end, width, depth });
const variants = profiles => Object.freeze(profiles.map(profile => Object.freeze(profile)));

// Width and depth are parcel-relative, so every silhouette stays inside its
// normalized footprint. Variant zero preserves the original massing.
const PROFILES = Object.freeze({
  'office-tower': variants([
    [band(0,.14,1,1), band(.14,.72,.84,.86), band(.72,.91,.69,.72), band(.91,1,.6,.64)],
    [band(0,.22,1,1), band(.22,.64,.78,.9), band(.64,.83,.74,.66), band(.83,.94,.58,.6), band(.94,1,.46,.52)],
    [band(0,.12,1,1), band(.12,.54,.88,.78), band(.54,.76,.68,.72), band(.76,.9,.62,.56), band(.9,1,.48,.42)],
    [band(0,.18,1,1), band(.18,.76,.82,.82), band(.76,.86,.62,.7), band(.86,1,.5,.5)],
  ]),
  'art-deco': variants([
    [band(0,.1,1,1), band(.1,.5,.88,.9), band(.5,.74,.73,.76), band(.74,.91,.58,.62), band(.91,1,.48,.53)],
    [band(0,.16,1,1), band(.16,.62,.82,.86), band(.62,.82,.68,.72), band(.82,.94,.51,.58), band(.94,1,.36,.42)],
    [band(0,.08,1,1), band(.08,.42,.9,.84), band(.42,.68,.74,.68), band(.68,.88,.58,.52), band(.88,1,.4,.36)],
    [band(0,.12,1,1), band(.12,.56,.86,.92), band(.56,.72,.7,.78), band(.72,.9,.56,.64), band(.9,1,.42,.48)],
  ]),
  'midrise-commercial': variants([
    [band(0,.2,1,1), band(.2,.88,.92,.92), band(.88,1,.84,.86)],
    [band(0,.14,1,1), band(.14,.76,.94,.82), band(.76,.9,.78,.68), band(.9,1,.66,.54)],
    [band(0,.24,1,1), band(.24,.82,.84,.94), band(.82,1,.7,.78)],
    [band(0,.18,1,1), band(.18,.68,.9,.88), band(.68,.84,.76,.74), band(.84,1,.62,.58)],
  ]),
  apartment: variants([
    [band(0,.12,1,1), band(.12,.82,.9,.92), band(.82,1,.82,.86)],
    [band(0,.18,1,1), band(.18,.72,.86,.94), band(.72,.88,.74,.78), band(.88,1,.62,.62)],
    [band(0,.1,1,1), band(.1,.78,.92,.82), band(.78,.9,.8,.68), band(.9,1,.68,.52)],
    [band(0,.16,1,1), band(.16,.66,.84,.86), band(.66,.84,.72,.72), band(.84,1,.58,.58)],
  ]),
});

const variantIndex = variant => Number.isInteger(variant) ? ((variant % 4) + 4) % 4 : 0;

/** Choose one of four massing profiles from a stable parcel ID. */
export function urbanBuildingVariantForParcel(parcel) {
  if (parcel && typeof parcel === 'object' && !PROFILES[parcel.kit]) return 0;
  const id = typeof parcel === 'string' ? parcel : parcel?.id;
  if (typeof id !== 'string' || !id.length) return 0;
  // FNV-1a over UTF-16 code units; IDs are stable ASCII world identifiers.
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % 4;
}

export function urbanBuildingProfile(kit, variant = 0) {
  return PROFILES[kit]?.[variantIndex(variant)] ?? null;
}

/** Return the centered wall footprint at a normalized building height. */
export function urbanBuildingDimensionsAt(kit, heightFraction, variant = 0) {
  if (!Number.isFinite(heightFraction)) throw new RangeError('Building height fraction must be finite');
  const profile = urbanBuildingProfile(kit, variant);
  if (!profile) return Object.freeze({ width: 1, depth: 1 });
  const fraction = Math.max(0, Math.min(1, heightFraction));
  const section = profile.find(band => fraction < band.end || band.end === 1) ?? profile.at(-1);
  return Object.freeze({ width: section.width, depth: section.depth });
}

/** Build a deterministic unit-height stepped massing shell from a kit profile. */
export function urbanBuildingShellTriangles(kit, variant = 0) {
  const profile = urbanBuildingProfile(kit, variant);
  if (!profile) return Object.freeze([]);
  const triangles = [];
  const quad = (a, b, c, d) => triangles.push(...a, ...b, ...c, ...a, ...c, ...d);
  const rectangle = (section, y) => ({
    left: -section.width / 2, right: section.width / 2,
    front: section.depth / 2, back: -section.depth / 2, y: y - .5,
  });

  for (let index = 0; index < profile.length; index += 1) {
    const section = profile[index];
    const lower = rectangle(section, section.start);
    const upper = rectangle(section, section.end);
    quad([lower.left, lower.y, lower.front], [lower.right, lower.y, lower.front], [upper.right, upper.y, upper.front], [upper.left, upper.y, upper.front]);
    quad([lower.right, lower.y, lower.back], [lower.left, lower.y, lower.back], [upper.left, upper.y, upper.back], [upper.right, upper.y, upper.back]);
    quad([lower.right, lower.y, lower.front], [lower.right, lower.y, lower.back], [upper.right, upper.y, upper.back], [upper.right, upper.y, upper.front]);
    quad([lower.left, lower.y, lower.back], [lower.left, lower.y, lower.front], [upper.left, upper.y, upper.front], [upper.left, upper.y, upper.back]);
    const next = profile[index + 1];
    if (next) {
      const inner = rectangle(next, section.end), y = upper.y;
      quad([upper.left,y,upper.front],[upper.right,y,upper.front],[inner.right,y,inner.front],[inner.left,y,inner.front]);
      quad([upper.right,y,upper.back],[upper.left,y,upper.back],[inner.left,y,inner.back],[inner.right,y,inner.back]);
      quad([upper.left,y,upper.back],[upper.left,y,upper.front],[inner.left,y,inner.front],[inner.left,y,inner.back]);
      quad([upper.right,y,upper.front],[upper.right,y,upper.back],[inner.right,y,inner.back],[inner.right,y,inner.front]);
    } else {
      quad([upper.left,upper.y,upper.front],[upper.right,upper.y,upper.front],[upper.right,upper.y,upper.back],[upper.left,upper.y,upper.back]);
    }
  }
  return Object.freeze(triangles);
}

/** Return shell positions with face-oriented UVs for the building surface maps. */
export function urbanBuildingShellGeometryData(kit, variant = 0) {
  const positions = urbanBuildingShellTriangles(kit, variant);
  if (!positions.length) return Object.freeze({ positions, uvs: Object.freeze([]) });
  const uvs = [];
  for (let index = 0; index < positions.length; index += 9) {
    const a = positions.slice(index, index + 3), b = positions.slice(index + 3, index + 6), c = positions.slice(index + 6, index + 9);
    const ab = b.map((value, axis) => value - a[axis]), ac = c.map((value, axis) => value - a[axis]);
    const normal = [ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]];
    const horizontal = Math.abs(normal[1]) >= Math.max(Math.abs(normal[0]), Math.abs(normal[2]));
    const xFacing = !horizontal && Math.abs(normal[0]) >= Math.abs(normal[2]);
    for (const offset of [0, 3, 6]) {
      const x = positions[index + offset], y = positions[index + offset + 1], z = positions[index + offset + 2];
      if (horizontal) uvs.push(x + .5, z + .5);
      else if (xFacing) uvs.push(normal[0] < 0 ? .5 - z : z + .5, y + .5);
      else uvs.push(normal[2] < 0 ? .5 - x : x + .5, y + .5);
    }
  }
  return Object.freeze({ positions, uvs: Object.freeze(uvs) });
}
