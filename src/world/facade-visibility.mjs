import { Frustum, Matrix4, Sphere } from 'three';

// Static, opaque, non-shadow-casting window batches only. Keep the original
// aggregate sphere for Three's culling even when the visible prefix is empty.
export function createFacadeVisibilityPass() {
  const sources = new WeakMap();
  const projection = new Matrix4(), local = new Matrix4(), instance = new Matrix4();
  const frustum = new Frustum(), sphere = new Sphere();

  function capture(mesh) {
    const matrices = mesh.instanceMatrix.array.slice();
    const colors = mesh.instanceColor.array.slice();
    const indices = new Int32Array(mesh.count);
    const bounds = new Float64Array(mesh.count * 4);
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    for (let i = 0; i < mesh.count; i++) {
      indices[i] = i;
      instance.fromArray(matrices, 16 * i);
      sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(instance);
      sphere.center.toArray(bounds, 4 * i);
      bounds[4 * i + 3] = sphere.radius + 0.001;
    }
    const source = { matrices, colors, indices, bounds };
    sources.set(mesh, source);
    return source;
  }

  function filter(mesh) {
    frustum.setFromProjectionMatrix(local.multiplyMatrices(projection, mesh.matrixWorld));
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    if (!frustum.intersectsSphere(mesh.boundingSphere)) return; // Renderer skips this entire cell.
    const { matrices, colors, indices, bounds } = sources.get(mesh) ?? capture(mesh);
    let count = 0, changed = false;
    for (let i = 0; i < indices.length; i++) {
      sphere.center.fromArray(bounds, 4 * i);
      sphere.radius = bounds[4 * i + 3];
      if (!frustum.intersectsSphere(sphere)) continue;
      // Preserve source order. A stationary camera needs no buffer uploads.
      if (indices[count] !== i) {
        indices[count] = i;
        mesh.instanceMatrix.array.set(matrices.subarray(i * 16, i * 16 + 16), count * 16);
        mesh.instanceColor.array.set(colors.subarray(i * 3, i * 3 + 3), count * 3);
        changed = true;
      }
      count++;
    }
    mesh.count = count;
    if (changed) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }

  return function update(camera, chunks, geometry) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    for (const group of chunks) {
      if (!group.visible) continue;
      for (const mesh of group.userData.facadeDetailMeshes ?? []) {
        if (mesh.geometry === geometry && mesh.visible && mesh.frustumCulled && !mesh.castShadow) filter(mesh);
      }
    }
  };
}
