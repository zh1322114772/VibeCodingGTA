const band = (start, end, width, depth) => Object.freeze({ start, end, width, depth });
const variants = profiles => Object.freeze(profiles.map(profile => Object.freeze(profile)));

// Width and depth are parcel-relative, so every centered silhouette stays
// inside its normalized footprint and keeps facade details on the same walls.
const PROFILES = Object.freeze({
  'office-tower': variants([
    // Four skyline families: a slender tower, a long thin slab, a deep
    // setback tower, and a broad podium under a compact upper volume.
    [band(0,.08,1,1), band(.08,.64,.67,.78), band(.64,.84,.51,.62), band(.84,.92,.32,.39), band(.92,1,.34,.41)],
    [band(0,.18,1,1), band(.18,.65,.96,.48), band(.65,.84,.78,.4), band(.84,1,.58,.32)],
    [band(0,.13,1,.86), band(.13,.47,.63,.8), band(.47,.73,.61,.58), band(.73,.9,.43,.49), band(.9,.95,.29,.35), band(.95,1,.31,.37)],
    [band(0,.3,1,1), band(.3,.53,.82,.82), band(.53,.75,.61,.64), band(.75,1,.47,.46)],
  ]),
  'art-deco': variants([
    // Deco profiles keep stepped crowns but vary the body from a compact
    // ziggurat to a long boulevard slab and a podium-backed tower.
    [band(0,.08,1,1), band(.08,.5,.8,.72), band(.5,.68,.56,.48), band(.68,.84,.36,.28), band(.84,1,.2,.18)],
    [band(0,.18,1,.78), band(.18,.56,.94,.56), band(.56,.74,.76,.46), band(.74,.89,.56,.36), band(.89,1,.37,.27)],
    [band(0,.1,1,1), band(.1,.43,.96,.84), band(.43,.64,.77,.67), band(.64,.82,.55,.48), band(.82,1,.32,.29)],
    [band(0,.3,1,.92), band(.3,.56,.8,.8), band(.56,.76,.63,.62), band(.76,.9,.46,.45), band(.9,.95,.3,.3), band(.95,1,.32,.32)],
  ]),
  'midrise-commercial': variants([
    // Mid-rise storefronts include low, slab, deep-block, and tiered forms.
    [band(0,.32,1,1), band(.32,.82,.98,.92), band(.82,1,.76,.68)],
    [band(0,.12,1,.86), band(.12,.62,.96,.62), band(.62,.82,.78,.48), band(.82,1,.52,.35)],
    [band(0,.28,1,1), band(.28,.7,.82,.96), band(.7,1,.62,.84)],
    [band(0,.14,1,.94), band(.14,.48,.86,.78), band(.48,.76,.68,.62), band(.76,.9,.48,.44), band(.9,1,.5,.46)],
  ]),
  apartment: variants([
    // Apartment variants range from long balcony slabs to compact courtyard
    // blocks and taller residential towers.
    [band(0,.1,1,1), band(.1,.82,.96,.42), band(.82,1,.8,.3)],
    [band(0,.08,1,1), band(.08,.58,.74,.8), band(.58,.82,.5,.58), band(.82,1,.3,.36)],
    [band(0,.12,1,.94), band(.12,.4,.9,.82), band(.4,.82,.88,.58), band(.82,.94,.64,.48), band(.94,1,.44,.34)],
    [band(0,.1,1,1), band(.1,.55,.8,.82), band(.55,.82,.58,.61), band(.82,.92,.37,.37), band(.92,1,.39,.39)],
  ]),
});

const variantIndex = variant => Number.isInteger(variant) ? ((variant % 4) + 4) % 4 : 0;

function frontageAddress(parcel) {
  if (parcel && typeof parcel === 'object'
      && typeof parcel.roadId === 'string' && parcel.roadId.length
      && Number.isFinite(parcel.frontageStation)) {
    const side = parcel.frontageSide === -1 || parcel.frontageSide === 1
      ? parcel.frontageSide : 0;
    return { roadId: parcel.roadId, station: Math.trunc(parcel.frontageStation), side };
  }

  // Urban parcel IDs retain their authored road, frontage slot, and side as
  // `parcel-v2-${roadId}-${slot}-${side}`. Parse from the end because road IDs
  // themselves may contain hyphens. Other parcel IDs use the hash fallback.
  const id = typeof parcel === 'string' ? parcel : parcel?.id;
  const match = typeof id === 'string'
    ? /^parcel-v2-(.+)-(\d+)-(-?1)$/.exec(id)
    : null;
  if (!match) return null;
  return { roadId: match[1], station: Number(match[2]), side: Number(match[3]) };
}

function stableParcelHash(id) {
  // FNV-1a over UTF-16 code units; IDs are stable ASCII world identifiers.
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Choose a repeatable profile, alternating along each urban road frontage. */
export function urbanBuildingVariantForParcel(parcel) {
  if (parcel && typeof parcel === 'object' && !PROFILES[parcel.kit]) return 0;
  const id = typeof parcel === 'string' ? parcel : parcel?.id;
  if (typeof id !== 'string' || !id.length) return 0;
  const frontage = frontageAddress(parcel);
  if (frontage) {
    // A road-side-specific phase gives neighboring frontage slots different
    // silhouettes while keeping the choice stable when parcels are reordered.
    const phase = stableParcelHash(`${frontage.roadId}:${frontage.side}`) % 4;
    return ((phase + frontage.station) % 4 + 4) % 4;
  }
  return stableParcelHash(id) % 4;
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
      // The same ring winding produces an upward ledge when the next tier
      // recedes and a downward soffit when a crown projects beyond the shaft.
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
