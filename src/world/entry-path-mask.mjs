// Use the same parcel orientation and path limits as Westbrook's entry paths.
// The mask is applied to rendering/collision, not to seeded world generation,
// so hiding a plant does not renumber other persistent placements.
export function createEntryPathMask(parcels) {
  const cells = new Map(), cellSize = 50;
  for (const parcel of parcels) {
    if (!parcel.id.startsWith('parcel-v2-') || parcel.depth / 2 + 1.1 >= 17.45) continue;
    const [x, z] = parcel.center;
    const key = `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
    const list = cells.get(key) ?? [];
    list.push(parcel);
    cells.set(key, list);
  }
  return (x, z, margin = 0) => {
    const cellX = Math.floor(x / cellSize), cellZ = Math.floor(z / cellSize);
    for (let dz = -1; dz <= 1; dz += 1) for (let dx = -1; dx <= 1; dx += 1) {
      for (const parcel of cells.get(`${cellX + dx}:${cellZ + dz}`) ?? []) {
        const deltaX = x - parcel.center[0], deltaZ = z - parcel.center[1];
        const cos = Math.cos(parcel.rotation), sin = Math.sin(parcel.rotation);
        const localX = cos * deltaX + sin * deltaZ;
        const localZ = sin * deltaX - cos * deltaZ;
        if (Math.abs(localX) <= .7 + margin && localZ >= parcel.depth / 2 + 1.1 - margin && localZ <= 17.45 + margin) return true;
      }
    }
    return false;
  };
}
