const band = (start, end, width, depth) => Object.freeze({ start, end, width, depth });
const variants = profiles => Object.freeze(profiles.map(profile => Object.freeze(profile)));

// Width and depth are parcel-relative, so every centered silhouette stays
// inside its normalized footprint and keeps facade details on the same walls.
const PROFILES = Object.freeze({
  'office-tower': variants([
    // Four distinct tower types: slender crown, deep slab, broad thin slab,
    // and a late-setback shaft. Strong axis differences read at skyline scale.
    [band(0,.12,1,1), band(.12,.64,.86,.72), band(.64,.84,.72,.58), band(.84,.94,.58,.5), band(.94,1,.44,.42)],
    [band(0,.2,1,1), band(.2,.68,.72,.94), band(.68,.86,.62,.82), band(.86,.95,.54,.66), band(.95,1,.4,.52)],
    [band(0,.1,1,1), band(.1,.48,.94,.58), band(.48,.72,.82,.5), band(.72,.9,.7,.44), band(.9,1,.56,.38)],
    [band(0,.22,1,1), band(.22,.78,.76,.78), band(.78,.9,.64,.63), band(.9,1,.46,.46)],
  ]),
  'art-deco': variants([
    [band(0,.12,1,1), band(.12,.52,.9,.82), band(.52,.74,.72,.68), band(.74,.9,.54,.5), band(.9,1,.36,.34)],
    [band(0,.2,1,1), band(.2,.62,.82,.94), band(.62,.82,.66,.78), band(.82,.94,.46,.62), band(.94,1,.3,.42)],
    [band(0,.08,1,1), band(.08,.38,.94,.68), band(.38,.68,.78,.56), band(.68,.88,.6,.44), band(.88,1,.4,.32)],
    [band(0,.16,1,1), band(.16,.56,.86,.96), band(.56,.74,.68,.8), band(.74,.9,.52,.62), band(.9,1,.34,.44)],
  ]),
  'midrise-commercial': variants([
    [band(0,.28,1,1), band(.28,.86,.96,.92), band(.86,1,.78,.72)],
    [band(0,.16,1,1), band(.16,.72,.94,.72), band(.72,.88,.72,.58), band(.88,1,.54,.44)],
    [band(0,.32,1,1), band(.32,.82,.82,.96), band(.82,1,.62,.76)],
    [band(0,.18,1,1), band(.18,.62,.88,.84), band(.62,.82,.72,.66), band(.82,1,.5,.5)],
  ]),
  apartment: variants([
    [band(0,.14,1,1), band(.14,.82,.92,.94), band(.82,1,.76,.78)],
    [band(0,.22,1,1), band(.22,.7,.82,.96), band(.7,.86,.62,.78), band(.86,1,.44,.56)],
    [band(0,.12,1,1), band(.12,.74,.96,.74), band(.74,.9,.8,.58), band(.9,1,.62,.44)],
    [band(0,.2,1,1), band(.2,.66,.84,.86), band(.66,.84,.68,.64), band(.84,1,.46,.42)],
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
