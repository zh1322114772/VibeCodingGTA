const MAX_TRIANGLE_BUDGET = 8_192;
const MAX_VERTEX_BUDGET = 16_384;

/**
 * Build vertex normals incrementally using Three.js BufferGeometry's operation
 * order and Float32Attribute write points. Each next() call processes no more
 * than the configured number of triangles or vertices.
 *
 * @param {ArrayLike<number>} positions xyz position components
 * @param {ArrayLike<number> | null} index triangle indices, or null for soup
 * @param {{ triangleBudget?: number, vertexBudget?: number }} budgets
 * @returns {Generator<{ phase: string, completed: number, total: number, progress: number }, Float32Array, void>}
 */
export function* generateVertexNormals(positions, index = null, budgets = {}) {
  if (!positions || !Number.isSafeInteger(positions.length) || positions.length % 3 !== 0) {
    throw new TypeError('positions must be an array-like xyz component list');
  }
  if (index !== null && (!index || !Number.isSafeInteger(index.length) || index.length % 3 !== 0)) {
    throw new TypeError('index must be null or an array-like triangle index list');
  }

  const triangleBudget = budgets.triangleBudget ?? 2048;
  const vertexBudget = budgets.vertexBudget ?? 4096;
  if (!Number.isSafeInteger(triangleBudget) || triangleBudget < 1 || triangleBudget > MAX_TRIANGLE_BUDGET) {
    throw new RangeError(`triangleBudget must be between 1 and ${MAX_TRIANGLE_BUDGET}`);
  }
  if (!Number.isSafeInteger(vertexBudget) || vertexBudget < 1 || vertexBudget > MAX_VERTEX_BUDGET) {
    throw new RangeError(`vertexBudget must be between 1 and ${MAX_VERTEX_BUDGET}`);
  }

  const vertexCount = positions.length / 3;
  const triangleCount = (index === null ? vertexCount : index.length) / 3;
  const normals = new Float32Array(positions.length);
  const progress = (phase, completed, total) => ({
    phase,
    completed,
    total,
    progress: total === 0 ? 1 : completed / total,
  });

  yield progress('accumulate', 0, triangleCount);
  let triangle = 0;
  while (triangle < triangleCount) {
    const end = Math.min(triangle + triangleBudget, triangleCount);
    for (; triangle < end; triangle++) {
      const ai = index === null ? triangle * 3 : index[triangle * 3];
      const bi = index === null ? triangle * 3 + 1 : index[triangle * 3 + 1];
      const ci = index === null ? triangle * 3 + 2 : index[triangle * 3 + 2];
      if (index !== null) {
        for (let corner = 0; corner < 3; corner++) {
          const vertexIndex = index[triangle * 3 + corner];
          if (!Number.isInteger(vertexIndex) || vertexIndex < 0 || vertexIndex >= vertexCount) {
            throw new RangeError(`index[${triangle * 3 + corner}] must reference an existing vertex`);
          }
        }
      }
      const a = ai * 3;
      const b = bi * 3;
      const c = ci * 3;

      const cbx = positions[c] - positions[b];
      const cby = positions[c + 1] - positions[b + 1];
      const cbz = positions[c + 2] - positions[b + 2];
      const abx = positions[a] - positions[b];
      const aby = positions[a + 1] - positions[b + 1];
      const abz = positions[a + 2] - positions[b + 2];
      const nx = cby * abz - cbz * aby;
      const ny = cbz * abx - cbx * abz;
      const nz = cbx * aby - cby * abx;

      if (index === null) {
        normals[a] = nx; normals[a + 1] = ny; normals[a + 2] = nz;
        normals[b] = nx; normals[b + 1] = ny; normals[b + 2] = nz;
        normals[c] = nx; normals[c + 1] = ny; normals[c + 2] = nz;
      } else {
        normals[a] += nx; normals[a + 1] += ny; normals[a + 2] += nz;
        normals[b] += nx; normals[b + 1] += ny; normals[b + 2] += nz;
        normals[c] += nx; normals[c + 1] += ny; normals[c + 2] += nz;
      }
    }
    yield progress('accumulate', triangle, triangleCount);
  }

  yield progress('normalize', 0, vertexCount);
  let vertex = 0;
  while (vertex < vertexCount) {
    const end = Math.min(vertex + vertexBudget, vertexCount);
    for (; vertex < end; vertex++) {
      const offset = vertex * 3;
      for (let component = 0; component < 3; component++) {
        if (!Number.isFinite(positions[offset + component])) {
          throw new TypeError(`positions[${offset + component}] must be finite`);
        }
      }
      const x = normals[offset];
      const y = normals[offset + 1];
      const z = normals[offset + 2];
      const length = Math.sqrt(x * x + y * y + z * z);
      const inverseLength = length ? 1 / length : 1;
      normals[offset] = x * inverseLength;
      normals[offset + 1] = y * inverseLength;
      normals[offset + 2] = z * inverseLength;
    }
    yield progress('normalize', vertex, vertexCount);
  }

  return normals;
}
