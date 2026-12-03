/**
 * Samples the same two triangles used by the rendered terrain grid.
 * Heights may be stored in a packed interleaved buffer (for example XYZ).
 */
export function sampleTriangulatedGridHeight(values, {
  columns,
  rows,
  minX,
  minZ,
  stepX,
  stepZ,
  stride = 1,
  offset = 0,
}, x, z) {
  if (!values || !Number.isInteger(columns) || !Number.isInteger(rows)
      || columns < 2 || rows < 2 || !Number.isFinite(minX) || !Number.isFinite(minZ)
      || !Number.isFinite(stepX) || stepX <= 0 || !Number.isFinite(stepZ) || stepZ <= 0
      || !Number.isInteger(stride) || stride < 1 || !Number.isInteger(offset) || offset < 0
      || offset >= stride || !Number.isFinite(x) || !Number.isFinite(z)) return null;

  const gridX = (x - minX) / stepX;
  const gridZ = (z - minZ) / stepZ;
  if (gridX < 0 || gridZ < 0 || gridX > columns - 1 || gridZ > rows - 1) return null;

  const cellX = Math.min(columns - 2, Math.floor(gridX));
  const cellZ = Math.min(rows - 2, Math.floor(gridZ));
  const u = gridX - cellX;
  const v = gridZ - cellZ;
  const a = cellZ * columns + cellX;
  const b = a + 1;
  const c = a + columns;
  const d = c + 1;
  const height = index => values[index * stride + offset];
  const ha = height(a), hb = height(b), hc = height(c), hd = height(d);
  if (![ha, hb, hc, hd].every(Number.isFinite)) return null;

  // The terrain mesh splits each cell along the B-C diagonal.
  if (u + v <= 1) return ha * (1 - u - v) + hb * u + hc * v;
  return hb * (1 - v) + hc * (1 - u) + hd * (u + v - 1);
}
