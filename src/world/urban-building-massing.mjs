const PROFILES = Object.freeze({
  'office-tower': Object.freeze([
    Object.freeze({ start: 0, end: .14, width: 1, depth: 1 }),
    Object.freeze({ start: .14, end: .72, width: .84, depth: .86 }),
    Object.freeze({ start: .72, end: .91, width: .69, depth: .72 }),
    Object.freeze({ start: .91, end: 1, width: .6, depth: .64 }),
  ]),
  'art-deco': Object.freeze([
    Object.freeze({ start: 0, end: .1, width: 1, depth: 1 }),
    Object.freeze({ start: .1, end: .5, width: .88, depth: .9 }),
    Object.freeze({ start: .5, end: .74, width: .73, depth: .76 }),
    Object.freeze({ start: .74, end: .91, width: .58, depth: .62 }),
    Object.freeze({ start: .91, end: 1, width: .48, depth: .53 }),
  ]),
  'midrise-commercial': Object.freeze([
    Object.freeze({ start: 0, end: .2, width: 1, depth: 1 }),
    Object.freeze({ start: .2, end: .88, width: .92, depth: .92 }),
    Object.freeze({ start: .88, end: 1, width: .84, depth: .86 }),
  ]),
  apartment: Object.freeze([
    Object.freeze({ start: 0, end: .12, width: 1, depth: 1 }),
    Object.freeze({ start: .12, end: .82, width: .9, depth: .92 }),
    Object.freeze({ start: .82, end: 1, width: .82, depth: .86 }),
  ]),
});

export function urbanBuildingProfile(kit) {
  return PROFILES[kit] ?? null;
}

/** Return the centered wall footprint at a normalized building height. */
export function urbanBuildingDimensionsAt(kit, heightFraction) {
  if (!Number.isFinite(heightFraction)) throw new RangeError('Building height fraction must be finite');
  const profile = urbanBuildingProfile(kit);
  if (!profile) return Object.freeze({ width: 1, depth: 1 });
  const fraction = Math.max(0, Math.min(1, heightFraction));
  const section = profile.find(band => fraction < band.end || band.end === 1) ?? profile.at(-1);
  return Object.freeze({ width: section.width, depth: section.depth });
}

/** Build a deterministic unit-height stepped massing shell from a kit profile. */
export function urbanBuildingShellTriangles(kit) {
  const profile = urbanBuildingProfile(kit);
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
    quad([lower.left, lower.y, lower.front], [lower.right, lower.y, lower.front],
      [upper.right, upper.y, upper.front], [upper.left, upper.y, upper.front]);
    quad([lower.right, lower.y, lower.back], [lower.left, lower.y, lower.back],
      [upper.left, upper.y, upper.back], [upper.right, upper.y, upper.back]);
    quad([lower.right, lower.y, lower.front], [lower.right, lower.y, lower.back],
      [upper.right, upper.y, upper.back], [upper.right, upper.y, upper.front]);
    quad([lower.left, lower.y, lower.back], [lower.left, lower.y, lower.front],
      [upper.left, upper.y, upper.front], [upper.left, upper.y, upper.back]);

    const next = profile[index + 1];
    if (next) {
      const inner = rectangle(next, section.end);
      const y = upper.y;
      quad([upper.left, y, upper.front], [upper.right, y, upper.front],
        [inner.right, y, inner.front], [inner.left, y, inner.front]);
      quad([upper.right, y, upper.back], [upper.left, y, upper.back],
        [inner.left, y, inner.back], [inner.right, y, inner.back]);
      quad([upper.left, y, upper.back], [upper.left, y, upper.front],
        [inner.left, y, inner.front], [inner.left, y, inner.back]);
      quad([upper.right, y, upper.front], [upper.right, y, upper.back],
        [inner.right, y, inner.back], [inner.right, y, inner.front]);
    } else {
      quad([upper.left, upper.y, upper.front], [upper.right, upper.y, upper.front],
        [upper.right, upper.y, upper.back], [upper.left, upper.y, upper.back]);
    }
  }
  return Object.freeze(triangles);
}

/** Return shell positions with face-oriented UVs for the building surface maps. */
export function urbanBuildingShellGeometryData(kit) {
  const positions = urbanBuildingShellTriangles(kit);
  if (!positions.length) return Object.freeze({ positions, uvs: Object.freeze([]) });

  const uvs = [];
  for (let index = 0; index < positions.length; index += 9) {
    const a = positions.slice(index, index + 3);
    const b = positions.slice(index + 3, index + 6);
    const c = positions.slice(index + 6, index + 9);
    const ab = b.map((value, axis) => value - a[axis]);
    const ac = c.map((value, axis) => value - a[axis]);
    const normal = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
    const horizontal = Math.abs(normal[1]) >= Math.max(Math.abs(normal[0]), Math.abs(normal[2]));
    const xFacing = !horizontal && Math.abs(normal[0]) >= Math.abs(normal[2]);
    for (const offset of [0, 3, 6]) {
      const x = positions[index + offset];
      const y = positions[index + offset + 1];
      const z = positions[index + offset + 2];
      if (horizontal) uvs.push(x + .5, z + .5);
      else if (xFacing) uvs.push(normal[0] < 0 ? .5 - z : z + .5, y + .5);
      else uvs.push(normal[2] < 0 ? .5 - x : x + .5, y + .5);
    }
  }

  return Object.freeze({ positions, uvs: Object.freeze(uvs) });
}
