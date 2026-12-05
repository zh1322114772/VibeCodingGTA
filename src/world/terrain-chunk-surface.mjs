/**
 * Build a clipped terrain surface for one chunk, yielding after bounded row
 * batches during both the base-grid copy and triangle clipping passes.
 */
export function* buildTerrainChunkSurface({
  sourcePositions,
  sourceColors,
  landMask,
  coreMask,
  gridWidth,
  column,
  row,
  cellsPerChunk,
  stepX,
  stepZ,
  minX,
  minZ,
  boundaryPoint,
  rowsPerBatch = 2,
}) {
  if (!sourcePositions || typeof sourcePositions.length !== 'number' || sourcePositions.length % 3 !== 0) {
    throw new TypeError('Source positions must contain complete vertices');
  }
  if (!sourceColors || typeof sourceColors.length !== 'number' || sourceColors.length !== sourcePositions.length) {
    throw new TypeError('Source colors must match the source positions');
  }
  if (!landMask || typeof landMask.length !== 'number' || !coreMask || typeof coreMask.length !== 'number') {
    throw new TypeError('Terrain land and core masks are required');
  }
  if (!Number.isSafeInteger(gridWidth) || gridWidth < 2) throw new RangeError('Grid width must be at least two vertices');
  if (!Number.isSafeInteger(column) || column < 0 || !Number.isSafeInteger(row) || row < 0) {
    throw new RangeError('Chunk coordinates must be non-negative integers');
  }
  if (!Number.isSafeInteger(cellsPerChunk) || cellsPerChunk <= 0 || column * cellsPerChunk + cellsPerChunk >= gridWidth) {
    throw new RangeError('Chunk width must fit within the source grid');
  }
  if (!Number.isSafeInteger(rowsPerBatch) || rowsPerBatch <= 0) throw new RangeError('Rows per batch must be a positive integer');
  if (![stepX, stepZ, minX, minZ].every(Number.isFinite)) throw new TypeError('Terrain grid coordinates must be finite');
  if (typeof boundaryPoint !== 'function') throw new TypeError('A terrain boundary point callback is required');

  const sourceVertexCount = sourcePositions.length / 3;
  const maskLength = Math.min(landMask.length, coreMask.length);
  const startX = column * cellsPerChunk;
  const startZ = row * cellsPerChunk;
  const side = cellsPerChunk + 1;
  const lastSource = (startZ + cellsPerChunk) * gridWidth + startX + cellsPerChunk;
  if (lastSource >= sourceVertexCount || lastSource >= maskLength) {
    throw new RangeError('Chunk rows must fit within the source terrain data');
  }

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  // Keep the base grid contiguous before appending any clipped boundary verts.
  for (let rowStart = 0; rowStart <= cellsPerChunk; rowStart += rowsPerBatch) {
    const rowEnd = Math.min(rowStart + rowsPerBatch, cellsPerChunk + 1);
    for (let localZ = rowStart; localZ < rowEnd; localZ++) {
      const gridZ = startZ + localZ;
      for (let localX = 0; localX <= cellsPerChunk; localX++) {
        const gridX = startX + localX;
        const sourceIndex = gridZ * gridWidth + gridX;
        const sourceOffset = sourceIndex * 3;
        positions.push(sourcePositions[sourceOffset], sourcePositions[sourceOffset + 1], sourcePositions[sourceOffset + 2]);
        colors.push(sourceColors[sourceOffset], sourceColors[sourceOffset + 1], sourceColors[sourceOffset + 2]);
        uvs.push((minX + gridX * stepX) / 180, (minZ + gridZ * stepZ) / 180);
      }
    }
    yield { phase: 'copy', completedRows: rowEnd, totalRows: cellsPerChunk + 1 };
  }

  function sampleTerrainVertex(sourceIndex) {
    const gridX = sourceIndex % gridWidth;
    const gridZ = Math.floor(sourceIndex / gridWidth);
    const localX = gridX - startX;
    const localZ = gridZ - startZ;
    const localIndex = localZ * side + localX;
    const sourceOffset = sourceIndex * 3;
    const worldX = minX + gridX * stepX;
    const worldZ = minZ + gridZ * stepZ;
    const localOffset = localIndex * 3;
    return {
      sourceIndex,
      localIndex,
      worldX,
      worldZ,
      u: worldX / 180,
      v: worldZ / 180,
      x: positions[localOffset],
      y: positions[localOffset + 1],
      z: positions[localOffset + 2],
      color: colors.slice(localOffset, localOffset + 3),
      inside: Boolean(landMask[sourceIndex] && !coreMask[sourceIndex]),
    };
  }

  function emitTerrainTriangle(sourceTriangle, localTriangle) {
    const vertices = sourceTriangle.map(sampleTerrainVertex);
    if (vertices.every(vertex => vertex.inside)) {
      indices.push(...localTriangle);
      return;
    }

    const polygon = [];
    let previous = vertices[vertices.length - 1];
    for (const current of vertices) {
      if (current.inside) {
        if (!previous.inside) polygon.push(boundaryPoint(previous, current));
        polygon.push(current);
      } else if (previous.inside) {
        polygon.push(boundaryPoint(previous, current));
      }
      previous = current;
    }
    if (polygon.length < 3) return;

    const start = positions.length / 3;
    for (const vertex of polygon) {
      positions.push(vertex.x, vertex.y, vertex.z);
      colors.push(...vertex.color);
      uvs.push(vertex.u, vertex.v);
    }
    for (let index = 1; index < polygon.length - 1; index++) {
      indices.push(start, start + index, start + index + 1);
    }
  }

  for (let rowStart = 0; rowStart < cellsPerChunk; rowStart += rowsPerBatch) {
    const rowEnd = Math.min(rowStart + rowsPerBatch, cellsPerChunk);
    for (let localZ = rowStart; localZ < rowEnd; localZ++) {
      for (let localX = 0; localX < cellsPerChunk; localX++) {
        const a = localZ * side + localX;
        const b = a + 1;
        const c = a + side;
        const d = c + 1;
        const sourceA = (startZ + localZ) * gridWidth + startX + localX;
        const sourceB = sourceA + 1;
        const sourceC = sourceA + gridWidth;
        const sourceD = sourceC + 1;
        emitTerrainTriangle([sourceA, sourceC, sourceB], [a, c, b]);
        emitTerrainTriangle([sourceB, sourceC, sourceD], [b, c, d]);
      }
    }
    yield { phase: 'clip', completedRows: rowEnd, totalRows: cellsPerChunk };
  }

  return { positions, colors, uvs, indices };
}
