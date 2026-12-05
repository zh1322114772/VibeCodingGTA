const STREETLIGHT_SPACING = 48;
const SIDEWALK_CENTER_OFFSET = 1.15;

export function isClearOfStreetlightTrees(treeGrid, x, z, { cellSize = 24, cellRange = 1 } = {}) {
  if (!(treeGrid instanceof Map)) throw new TypeError('Tree grid must be a Map');
  if (!Number.isFinite(cellSize) || cellSize <= 0) throw new RangeError('Tree grid cell size must be positive and finite');
  if (!Number.isInteger(cellRange) || cellRange < 0) throw new RangeError('Tree grid cell range must be a non-negative integer');
  if (!Number.isFinite(x) || !Number.isFinite(z)) return true;

  const cellX = Math.floor(x / cellSize), cellZ = Math.floor(z / cellSize);
  for (let dz = -cellRange; dz <= cellRange; dz += 1) {
    for (let dx = -cellRange; dx <= cellRange; dx += 1) {
      for (const tree of treeGrid.get(`${cellX + dx}:${cellZ + dz}`) ?? []) {
        if (Math.hypot(x - tree.center[0], z - tree.center[1]) < tree.radius * .8 + 1.5) return false;
      }
    }
  }
  return true;
}

/** Place collision-clear streetlights along streets with usable sidewalks. */
export function generateSidewalkStreetlights(roads, {
  spacing = STREETLIGHT_SPACING,
  sidewalkCenterOffset = SIDEWALK_CENTER_OFFSET,
  roadHalfWidth,
  isLand = () => true,
  nearJunction = () => false,
  isClear = () => true,
} = {}) {
  if (!Number.isFinite(spacing) || spacing <= 0) throw new RangeError('Streetlight spacing must be positive');
  if (!Number.isFinite(sidewalkCenterOffset) || sidewalkCenterOffset < 0) throw new RangeError('Sidewalk offset must be nonnegative');
  if (typeof roadHalfWidth !== 'function') throw new TypeError('Road half-width function is required');

  const sites = [];
  for (const edge of roads) {
    if (edge.bridge || !(edge.sidewalk || edge.id?.startsWith('local-westbrook-'))) continue;
    const segments = [];
    let length = 0;
    for (let i = 1; i < edge.points.length; i += 1) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
      if (segmentLength < 1e-6) continue;
      segments.push({ ax, az, dx, dz, length: segmentLength, start: length });
      length += segmentLength;
    }
    if (length < spacing) continue;

    const halfWidth = roadHalfWidth(edge), offset = halfWidth + sidewalkCenterOffset;
    for (let station = spacing / 2; station <= length - spacing / 2; station += spacing) {
      const segment = segments.find(item => station <= item.start + item.length) ?? segments.at(-1);
      if (!segment) continue;
      const t = Math.max(0, Math.min(1, (station - segment.start) / segment.length));
      const x = segment.ax + segment.dx * t, z = segment.az + segment.dz * t;
      if (nearJunction(edge, x, z)) continue;
      const nx = -segment.dz / segment.length, nz = segment.dx / segment.length;
      for (const side of [-1, 1]) {
        const siteX = x + nx * offset * side, siteZ = z + nz * offset * side;
        if (!isLand(siteX, siteZ) || !isClear(siteX, siteZ, edge, station, side)) continue;
        sites.push({
          id: `${edge.id}-streetlight-${Math.round(station)}-${side}`,
          edgeId: edge.id,
          station,
          side,
          x: siteX,
          z: siteZ,
          normalX: nx,
          normalZ: nz,
        });
      }
    }
  }
  return sites;
}
