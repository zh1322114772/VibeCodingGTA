const DEFAULT_BATCH_SIZE = 16;

/**
 * Populate a preallocated InstancedMesh in stable entry order, yielding once
 * after each batch. The final batch also marks its buffers dirty and computes
 * the bounding sphere before yielding.
 */
export function populateInstanceBatches(mesh, entries, writeInstance, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Options must be an object');
  const { batchSize = DEFAULT_BATCH_SIZE } = options;
  if (!mesh || typeof mesh !== 'object' || !mesh.instanceMatrix || typeof mesh.instanceMatrix !== 'object'
    || typeof mesh.computeBoundingSphere !== 'function') {
    throw new TypeError('A preallocated instanced mesh is required');
  }
  if (!Array.isArray(entries)) throw new TypeError('Entries must be an array');
  if (typeof writeInstance !== 'function') throw new TypeError('Instance callback must be a function');
  if (!Number.isInteger(batchSize) || batchSize <= 0) throw new RangeError('Batch size must be a positive integer');
  if (!Number.isInteger(mesh.count) || mesh.count < 0 || entries.length > mesh.count) {
    throw new RangeError('Mesh capacity must be a non-negative integer that covers all entries');
  }
  if (mesh.instanceColor != null && typeof mesh.instanceColor !== 'object') throw new TypeError('Mesh instanceColor must be an object when present');

  return (function* populateBatches() {
    const totalCount = entries.length;
    for (let startIndex = 0; startIndex < totalCount; startIndex += batchSize) {
      const endIndex = Math.min(startIndex + batchSize, totalCount);
      for (let index = startIndex; index < endIndex; index++) {
        writeInstance(entries[index], index, mesh);
      }
      if (endIndex === totalCount) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
      yield { phase: 'instances', completed: endIndex, total: totalCount };
    }
    if (totalCount === 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  })();
}
