/** Convert generated terrain mesh data into GPU-ready arrays in resumable batches. */
export function* buildTerrainChunkGeometryData(
  { positions, colors, uvs, indices } = {},
  { valuesPerBatch = 4096, trianglesPerBatch = 512, verticesPerBatch = 4096 } = {},
) {
  if (!positions || typeof positions.length !== 'number' || positions.length % 3 !== 0
      || !colors || colors.length !== positions.length
      || !uvs || uvs.length !== positions.length / 3 * 2
      || !indices || typeof indices.length !== 'number' || indices.length % 3 !== 0) {
    throw new TypeError('Terrain mesh attributes must contain matching positions, colors, UVs and triangles');
  }
  for (const [name, value] of Object.entries({ valuesPerBatch, trianglesPerBatch, verticesPerBatch })) {
    if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError(`${name} must be a positive safe integer`);
  }

  const vertexCount = positions.length / 3;
  const copyFloatAttribute = function* (source, phase) {
    const target = new Float32Array(source.length);
    for (let start = 0; start < source.length; start += valuesPerBatch) {
      const end = Math.min(start + valuesPerBatch, source.length);
      for (let index = start; index < end; index += 1) target[index] = source[index];
      yield { phase, completedValues: end, totalValues: source.length };
    }
    return target;
  };

  const positionData = yield* copyFloatAttribute(positions, 'position-copy');
  const colorData = yield* copyFloatAttribute(colors, 'color-copy');
  const uvData = yield* copyFloatAttribute(uvs, 'uv-copy');
  const indexData = vertexCount <= 65_535 ? new Uint16Array(indices.length) : new Uint32Array(indices.length);
  for (let start = 0; start < indices.length; start += valuesPerBatch) {
    const end = Math.min(start + valuesPerBatch, indices.length);
    for (let index = start; index < end; index += 1) {
      const vertex = indices[index];
      if (!Number.isSafeInteger(vertex) || vertex < 0 || vertex >= vertexCount) {
        throw new RangeError('Terrain triangle references a missing vertex');
      }
      indexData[index] = vertex;
    }
    yield { phase: 'index-copy', completedValues: end, totalValues: indices.length };
  }

  // Match BufferGeometry.computeVertexNormals(): add each unnormalized face
  // normal to its three indexed vertices, then normalize every vertex once.
  const normals = new Float32Array(positionData.length);
  const triangleCount = indexData.length / 3;
  for (let triangleStart = 0; triangleStart < indexData.length; triangleStart += trianglesPerBatch * 3) {
    const triangleEnd = Math.min(triangleStart + trianglesPerBatch * 3, indexData.length);
    for (let index = triangleStart; index < triangleEnd; index += 3) {
      const a = indexData[index] * 3;
      const b = indexData[index + 1] * 3;
      const c = indexData[index + 2] * 3;
      const abx = positionData[a] - positionData[b];
      const aby = positionData[a + 1] - positionData[b + 1];
      const abz = positionData[a + 2] - positionData[b + 2];
      const cbx = positionData[c] - positionData[b];
      const cby = positionData[c + 1] - positionData[b + 1];
      const cbz = positionData[c + 2] - positionData[b + 2];
      const nx = cby * abz - cbz * aby;
      const ny = cbz * abx - cbx * abz;
      const nz = cbx * aby - cby * abx;
      for (const offset of [a, b, c]) {
        normals[offset] += nx;
        normals[offset + 1] += ny;
        normals[offset + 2] += nz;
      }
    }
    yield {
      phase: 'normal-accumulate',
      completedTriangles: triangleEnd / 3,
      totalTriangles: triangleCount,
    };
  }

  for (let vertexStart = 0; vertexStart < vertexCount; vertexStart += verticesPerBatch) {
    const vertexEnd = Math.min(vertexStart + verticesPerBatch, vertexCount);
    for (let vertex = vertexStart; vertex < vertexEnd; vertex += 1) {
      const offset = vertex * 3;
      const length = Math.hypot(normals[offset], normals[offset + 1], normals[offset + 2]);
      if (length > 0) {
        normals[offset] /= length;
        normals[offset + 1] /= length;
        normals[offset + 2] /= length;
      }
    }
    yield { phase: 'normal-normalize', completedVertices: vertexEnd, totalVertices: vertexCount };
  }

  return { positions: positionData, colors: colorData, uvs: uvData, indices: indexData, normals };
}
