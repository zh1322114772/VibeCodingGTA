/** Build scalar height samples and metadata for a regularly spaced rendered terrain grid. */
export function buildRenderedTerrainHeightGrid({
  minX,
  minZ,
  maxX,
  maxZ,
  cellsX,
  cellsZ,
  heightAt,
  includeVertex = () => true,
} = {}) {
  if (![minX, minZ, maxX, maxZ].every(Number.isFinite)
      || maxX <= minX || maxZ <= minZ
      || !Number.isInteger(cellsX) || cellsX < 1
      || !Number.isInteger(cellsZ) || cellsZ < 1
      || typeof heightAt !== 'function' || typeof includeVertex !== 'function') {
    throw new RangeError('Rendered terrain grid needs finite bounds, positive cell counts and sampling functions');
  }

  const columns = cellsX + 1;
  const rows = cellsZ + 1;
  const stepX = (maxX - minX) / cellsX;
  const stepZ = (maxZ - minZ) / cellsZ;
  const values = new Float32Array(columns * rows);
  for (let iz = 0; iz < rows; iz += 1) {
    const z = minZ + iz * stepZ;
    for (let ix = 0; ix < columns; ix += 1) {
      const x = minX + ix * stepX;
      const value = includeVertex(x, z) ? heightAt(x, z) : 0;
      if (!Number.isFinite(value)) {
        throw new RangeError(`Rendered terrain height must be finite at (${x}, ${z})`);
      }
      values[iz * columns + ix] = value;
    }
  }

  return {
    values,
    grid: { columns, rows, minX, minZ, stepX, stepZ },
  };
}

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

/**
 * Samples the clipped terrain mesh used at land and legacy-core boundaries.
 * Triangles crossing the mask are clipped before rendering, so interpolating
 * their original zero-height water vertices would disagree with the mesh.
 */
export function sampleClippedTriangulatedGridHeight(values, grid, x, z, {
  isInside,
  vertexInsideMask,
  heightAtBoundary,
} = {}) {
  if (typeof isInside !== 'function' || typeof heightAtBoundary !== 'function') return null;
  const baseHeight = sampleTriangulatedGridHeight(values, grid, x, z);
  if (baseHeight === null) return null;

  const {
    columns, rows, minX, minZ, stepX, stepZ, stride = 1, offset = 0,
  } = grid;
  const hasVertexInsideMask = (Array.isArray(vertexInsideMask) || ArrayBuffer.isView(vertexInsideMask))
    && vertexInsideMask.length === columns * rows;
  const gridX = (x - minX) / stepX;
  const gridZ = (z - minZ) / stepZ;
  const cellX = Math.min(columns - 2, Math.floor(gridX));
  const cellZ = Math.min(rows - 2, Math.floor(gridZ));
  const u = gridX - cellX;
  const v = gridZ - cellZ;
  const a = cellZ * columns + cellX;
  const b = a + 1;
  const c = a + columns;
  const d = c + 1;
  const indices = u + v <= 1 ? [a, b, c] : [b, c, d];
  const vertexAt = index => {
    const ix = index % columns;
    const iz = Math.floor(index / columns);
    const worldX = minX + ix * stepX;
    const worldZ = minZ + iz * stepZ;
    return {
      x: worldX,
      z: worldZ,
      y: values[index * stride + offset],
      inside: hasVertexInsideMask ? Boolean(vertexInsideMask[index]) : Boolean(isInside(worldX, worldZ)),
    };
  };
  const vertices = indices.map(vertexAt);
  if (vertices.every(vertex => vertex.inside)) return baseHeight;
  if (!vertices.some(vertex => vertex.inside)) return null;

  const polygon = [];
  let previous = vertices[vertices.length - 1];
  for (const current of vertices) {
    if (current.inside) {
      if (!previous.inside) polygon.push(boundaryPoint(previous, current));
      polygon.push(current);
    } else if (previous.inside) polygon.push(boundaryPoint(previous, current));
    previous = current;
  }
  if (polygon.length < 3 || polygon.some(vertex => !vertex)) return null;

  for (let index = 1; index < polygon.length - 1; index += 1) {
    const triangle = [polygon[0], polygon[index], polygon[index + 1]];
    const denominator = (triangle[1].z - triangle[2].z) * (triangle[0].x - triangle[2].x)
      + (triangle[2].x - triangle[1].x) * (triangle[0].z - triangle[2].z);
    if (Math.abs(denominator) < 1e-12) continue;
    const weightA = ((triangle[1].z - triangle[2].z) * (x - triangle[2].x)
      + (triangle[2].x - triangle[1].x) * (z - triangle[2].z)) / denominator;
    const weightB = ((triangle[2].z - triangle[0].z) * (x - triangle[2].x)
      + (triangle[0].x - triangle[2].x) * (z - triangle[2].z)) / denominator;
    const weightC = 1 - weightA - weightB;
    if (Math.min(weightA, weightB, weightC) < -1e-8) continue;
    return weightA * triangle[0].y + weightB * triangle[1].y + weightC * triangle[2].y;
  }
  return null;

  function boundaryPoint(a, b) {
    const boundary = findLandSideBoundaryPoint(a, b, isInside);
    if (!boundary) return null;
    const y = heightAtBoundary(boundary.x, boundary.z);
    return Number.isFinite(y) ? { ...boundary, y } : null;
  }
}

/**
 * Finds the last point on the inside side of a land-mask boundary.
 * Keeping the returned point on land matters when the outside height is zero:
 * using the midpoint can assign that zero to the clipped shoreline vertex.
 */
export function findLandSideBoundaryPoint(a, b, isInside, iterations = 16) {
  if (!a || !b || typeof isInside !== 'function'
      || !Number.isFinite(a.x) || !Number.isFinite(a.z)
      || !Number.isFinite(b.x) || !Number.isFinite(b.z)
      || typeof a.inside !== 'boolean' || typeof b.inside !== 'boolean'
      || a.inside === b.inside || !Number.isInteger(iterations) || iterations < 1 || iterations > 52) return null;

  let insideT = a.inside ? 0 : 1;
  let outsideT = a.inside ? 1 : 0;
  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const t = (insideT + outsideT) / 2;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    if (Boolean(isInside(x, z))) insideT = t;
    else outsideT = t;
  }

  return {
    t: insideT,
    x: a.x + (b.x - a.x) * insideT,
    z: a.z + (b.z - a.z) * insideT,
    inside: true,
  };
}
