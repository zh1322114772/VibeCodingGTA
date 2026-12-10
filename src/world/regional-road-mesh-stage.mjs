const ROAD_KINDS = [
  { kind: 'road', tileSize: 4, normals: true, receiveShadow: true },
  { kind: 'sidewalk', tileSize: 2, normals: true, receiveShadow: true },
  { kind: 'westbrookWalk', tileSize: 2, normals: true, receiveShadow: true },
  { kind: 'marking', tileSize: 0, normals: false, receiveShadow: false, renderOrder: 3 },
  { kind: 'yellowMarking', tileSize: 0, normals: false, receiveShadow: false, renderOrder: 3 },
  { kind: 'island', tileSize: 2, normals: true, receiveShadow: true },
];

export function isRegionalRoadTileBuildCurrent(job, { activeTerrainChunks, pendingTerrainChunks } = {}) {
  if (!job || typeof job.chunkKey !== 'string' || !job.group) return false;
  const groupIsActive = activeTerrainChunks?.get(job.chunkKey) === job.group;
  const groupIsPending = pendingTerrainChunks?.get(job.chunkKey) === job.group;
  return (groupIsActive || groupIsPending) && job.group.userData?.roadTileBuildTarget === 'queued';
}

export function hasRegionalRoadMeshStageData(batches) {
  return Boolean(batches && ROAD_KINDS.some(({ kind }) => batches[kind + 'Positions']?.length && batches[kind + 'Indices']?.length));
}

/** Build a detached, incrementally populated stage for one regional road chunk. */
export function* buildRegionalRoadMeshStage({
  staging,
  batches,
  THREE,
  materials,
  column,
  row,
  vertexBatchSize = 256,
  indexBatchSize = 512,
}) {
  if (!staging || typeof staging.add !== 'function') throw new TypeError('A detached staging group is required');
  if (!batches || typeof batches !== 'object') throw new TypeError('Road batches are required');
  if (!THREE || typeof THREE.BufferGeometry !== 'function' || typeof THREE.BufferAttribute !== 'function'
    || typeof THREE.Mesh !== 'function') throw new TypeError('Three.js geometry constructors are required');
  if (!materials || typeof materials !== 'object') throw new TypeError('Road materials are required');
  if (!Number.isInteger(column) || !Number.isInteger(row)) throw new TypeError('Chunk coordinates must be integers');
  if (!Number.isInteger(vertexBatchSize) || vertexBatchSize <= 0) throw new RangeError('Vertex batch size must be positive');
  if (!Number.isInteger(indexBatchSize) || indexBatchSize <= 0) throw new RangeError('Index batch size must be positive');

  const ownedGeometries = staging.userData.roadTileGeometries
    ?? (staging.userData.roadTileGeometries = []);
  if (!Array.isArray(ownedGeometries)) throw new TypeError('Staging roadTileGeometries must be an array');
  const initialGeometryCount = ownedGeometries.length;
  let totalVertices = 0;
  let totalIndices = 0;
  let completedKinds = 0;

  for (const { kind, tileSize, normals, receiveShadow, renderOrder } of ROAD_KINDS) {
    const positions = batches[kind + 'Positions'];
    const indices = batches[kind + 'Indices'];
    if (!positions?.length || !indices?.length) continue;
    if (positions.length % 3 !== 0) throw new RangeError(`${kind} position data must contain complete vertices`);
    const vertexCount = positions.length / 3;
    const positionArray = new Float32Array(positions.length);
    const uvArray = tileSize ? new Float32Array(vertexCount * 2) : null;

    const geometry = new THREE.BufferGeometry();
    ownedGeometries.push(geometry);
    for (let start = 0; start < vertexCount; start += vertexBatchSize) {
      const end = Math.min(start + vertexBatchSize, vertexCount);
      for (let vertex = start; vertex < end; vertex++) {
        const sourceOffset = vertex * 3;
        positionArray[sourceOffset] = positions[sourceOffset];
        positionArray[sourceOffset + 1] = positions[sourceOffset + 1];
        positionArray[sourceOffset + 2] = positions[sourceOffset + 2];
        if (uvArray) {
          const uvOffset = vertex * 2;
          uvArray[uvOffset] = positions[sourceOffset] / tileSize;
          uvArray[uvOffset + 1] = positions[sourceOffset + 2] / tileSize;
        }
      }
      totalVertices += end - start;
      yield { phase: 'vertices', kind, completed: end, total: vertexCount };
    }

    const IndexArray = vertexCount <= 65535 ? Uint16Array : Uint32Array;
    const indexArray = new IndexArray(indices.length);
    for (let start = 0; start < indices.length; start += indexBatchSize) {
      const end = Math.min(start + indexBatchSize, indices.length);
      for (let index = start; index < end; index++) indexArray[index] = indices[index];
      totalIndices += end - start;
      yield { phase: 'indices', kind, completed: end, total: indices.length };
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positionArray, 3));
    if (uvArray) geometry.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
    geometry.setIndex(new THREE.BufferAttribute(indexArray, 1));
    if (normals) geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, materials[kind]);
    mesh.name = `regional-${kind}-${column}:${row}`;
    mesh.receiveShadow = receiveShadow;
    if (renderOrder) mesh.renderOrder = renderOrder;
    staging.add(mesh);
    completedKinds++;
    yield { phase: 'kind-complete', kind, completed: completedKinds, total: ROAD_KINDS.length };
  }

  return {
    kindCount: completedKinds,
    vertexCount: totalVertices,
    indexCount: totalIndices,
    geometryCount: ownedGeometries.length - initialGeometryCount,
  };
}
