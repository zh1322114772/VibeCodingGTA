import test from 'node:test';
import assert from 'node:assert/strict';
import { groupFacadeDetailsByCell } from '../src/world/facade-detail-cell-groups.mjs';

test('groups facade details in bounded resumable batches', () => {
  const details = Array.from({ length: 37 }, (_, index) => ({ index, cell: String(index % 3) }));
  const iterator = groupFacadeDetailsByCell(details, item => item.cell, { batchSize: 8 });
  const progress = [];
  let result = iterator.next();
  while (!result.done) {
    progress.push(result.value);
    result = iterator.next();
  }

  assert.deepEqual(progress.map(({ completed }) => completed), [8, 16, 24, 32, 37]);
  assert.deepEqual([...result.value].map(([key, items]) => [key, items.map(item => item.index)]), [
    ['0', [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36]],
    ['1', [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34]],
    ['2', [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35]],
  ]);
});

test('validates resumable facade grouping inputs', () => {
  assert.throws(() => groupFacadeDetailsByCell([], null).next(), /cell key function/);
  assert.throws(() => groupFacadeDetailsByCell([], () => 'cell', { batchSize: 0 }).next(), /Batch size/);
});
import { BoxGeometry, Color, Frustum, Group, InstancedMesh, Matrix4, PerspectiveCamera, Sphere } from 'three';
import { createFacadeVisibilityPass } from '../src/world/facade-visibility.mjs';

test('window visibility follows a rotating camera and restores transforms and tints after an empty frame', () => {
  const update = createFacadeVisibilityPass();
  const camera = new PerspectiveCamera(60, 1, .1, 100);
  const geometry = new BoxGeometry(1, 1, .1);
  geometry.computeBoundingSphere();
  const group = new Group();
  group.position.x = 3;
  const source = [[-3, -8], [6, -8], [-3, 8], [-12, 8], [2, -8]].map(([x,z]) =>
    new Matrix4().makeScale(1, 1.5, .3).setPosition(x, 0, z));
  const mesh = new InstancedMesh(geometry, undefined, source.length);
  source.forEach((matrix, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, new Color(i, 1, 0));
  });
  group.add(mesh);
  group.userData.facadeDetailMeshes = [mesh];
  group.updateMatrixWorld();
  const counts = [];
  for (const yaw of [0, Math.PI, Math.PI / 2, -.8, 0]) {
    camera.rotation.y = yaw;
    camera.updateMatrixWorld();
    const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const expected = source.map((_, i) => i).filter(i => frustum.intersectsSphere(
      new Sphere().copy(geometry.boundingSphere).applyMatrix4(source[i]).applyMatrix4(mesh.matrixWorld)));
    update(camera, [group], geometry);
    counts.push(mesh.count);
    assert.equal(mesh.count, expected.length);
    expected.forEach((id, index) => {
      const matrix = new Matrix4(), color = new Color();
      mesh.getMatrixAt(index, matrix);
      mesh.getColorAt(index, color);
      assert.ok(matrix.equals(new Matrix4().fromArray(Float32Array.from(source[id].elements))));
      assert.equal(color.r, id);
    });
    const version = mesh.instanceMatrix.version;
    update(camera, [group], geometry);
    assert.equal(mesh.instanceMatrix.version, version);
  }
  assert.ok(counts.includes(0));
  assert.equal(counts[0], counts.at(-1));
});

test('window culling retains edge intersections and skips shadow casters and unrelated meshes', () => {
  const update = createFacadeVisibilityPass();
  const camera = new PerspectiveCamera(90, 1, .1, 100);
  camera.updateMatrixWorld();
  const geometry = new BoxGeometry(2, 1, .1);
  const group = new Group();
  function batch(shape, castShadow = false) {
    const mesh = new InstancedMesh(shape, undefined, 2);
    mesh.castShadow = castShadow;
    mesh.setMatrixAt(0, new Matrix4().makeTranslation(30, 0, -5));
    mesh.setMatrixAt(1, new Matrix4().makeTranslation(5.5, 0, -5));
    mesh.setColorAt(0, new Color('red'));
    mesh.setColorAt(1, new Color('blue'));
    group.add(mesh);
    return mesh;
  }
  const windows = batch(geometry), shadows = batch(geometry, true), other = batch(new BoxGeometry());
  group.userData.facadeDetailMeshes = [windows, shadows, other];
  group.updateMatrixWorld();
  update(camera, [group], geometry);
  assert.equal(windows.count, 1);
  assert.equal(shadows.count, 2);
  assert.equal(other.count, 2);
  camera.position.z = 40;
  camera.updateMatrixWorld();
  update(camera, [group], geometry);
  assert.equal(windows.count, 2);
  const first = new Color();
  windows.getColorAt(0, first);
  assert.equal(first.getHex(), 0xff0000);
});
