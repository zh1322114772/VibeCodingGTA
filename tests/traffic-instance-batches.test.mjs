import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createTrafficInstanceBatches } from '../src/world/traffic-instance-batches.mjs';

function makeFixture() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(10, 2, 0);
  camera.lookAt(10, 0.5, 25);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const sharedMaterials = {
    body: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42 }),
    cabin: new THREE.MeshStandardMaterial({ color: '#334455' }),
    trim: new THREE.MeshStandardMaterial({ color: '#303b3a' }),
    headlights: new THREE.MeshStandardMaterial({ color: '#fff0bc', emissive: '#ffe09a' }),
    brakeOff: new THREE.MeshStandardMaterial({ color: '#b64d3b', emissive: '#e84e38', emissiveIntensity: 0.08 }),
    brakeOn: new THREE.MeshStandardMaterial({ color: '#b64d3b', emissive: '#e84e38', emissiveIntensity: 1.8 }),
    wheels: new THREE.MeshStandardMaterial({ color: '#202020' }),
    hubs: new THREE.MeshStandardMaterial({ color: '#b9c0bc' }),
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  const wheelGeometry = new THREE.CylinderGeometry(0.31, 0.31, 0.22, 48);
  const hubGeometry = new THREE.CylinderGeometry(0.14, 0.14, 0.025, 32);
  const vehicle = (x, z, color, braking = false, trafficRegion = 'neon-mile') => {
    const g = new THREE.Group();
    g.position.set(x, 0.2, z);
    g.rotation.y = 0.4;
    g.scale.set(1.1, 0.9, 1.2);
    scene.add(g);
    const body = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color }));
    const cabin = new THREE.Mesh(box, sharedMaterials.cabin);
    const trim = new THREE.Mesh(box, sharedMaterials.trim);
    const headlights = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: '#fff0bc', emissive: '#ffe09a' }));
    const brakes = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: '#b64d3b', emissive: '#e84e38' }));
    body.position.y = 0.2;
    cabin.position.set(0, 0.7, -0.3);
    trim.position.set(0, 0.35, 0.2);
    headlights.position.set(0, 0.4, -1.8);
    brakes.position.set(0, 0.4, 1.8);
    g.add(body, cabin, trim, headlights, brakes);
    const wheels = [], hubs = [];
    for (const xSign of [-1, 1]) for (const zSign of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeometry, sharedMaterials.wheels);
      wheel.position.set(xSign * 0.95, 0.31, zSign * 1.15);
      wheel.rotation.z = Math.PI / 2;
      g.add(wheel);
      wheels.push(wheel);
      const hub = new THREE.Mesh(hubGeometry, sharedMaterials.hubs);
      hub.position.set(xSign * 1.075, 0.31, zSign * 1.15);
      hub.rotation.z = Math.PI / 2;
      g.add(hub);
      hubs.push(hub);
    }
    return { g, braking, trafficRegion, wheels, trafficParts: { body, cabin, trim, headlights, brakes, wheels, hubs } };
  };
  const vehicles = [vehicle(10, 20, '#cf583d', true), vehicle(30, 40, '#317e8a'), vehicle(260, 20, '#dbab45', false, 'downtown')];
  return { scene, camera, vehicles, sharedMaterials };
}

test('traffic batches preserve vehicle meshes and frustum-cull off-screen cars before instancing', () => {
  const { scene, camera, vehicles, sharedMaterials } = makeFixture();
  const registered = [];
  const renderer = createTrafficInstanceBatches({ THREE, scene, camera, vehicles, materials: sharedMaterials,
    registerWorldFrustumMesh(mesh, category, chunkId) { registered.push({ mesh, category, chunkId }); scene.add(mesh); } });
  const stats = renderer.update();

  assert.deepEqual(stats, { totalVehicles: 3, visibleVehicles: 2, frustumCulledVehicles: 1, occupiedRegions: 1, activeMeshes: 8 });
  assert.ok(vehicles.every(vehicle => vehicle.g.children.length === 0), 'per-car visible meshes are detached after batching');
  assert.equal(scene.children.filter(child => child.isInstancedMesh).length, 16);
  assert.equal(scene.children.filter(child => child.isInstancedMesh && child.count > 0).length, 8);
  assert.equal(registered.length, 16);
  assert.ok(registered.every(entry => entry.category === 'traffic vehicles' && entry.chunkId.includes(':')));

  const firstCellBody = scene.children.find(child => child.isInstancedMesh
    && child.userData.trafficBatchPart === 'body' && child.count === 2);
  assert.ok(firstCellBody);
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
  firstCellBody.getMatrixAt(0, matrix);
  matrix.decompose(position, rotation, scale);
  assert.deepEqual(position.toArray().map(value => +value.toFixed(3)), [10, 0.38, 20]);
  const color = new THREE.Color();
  firstCellBody.getColorAt(0, color);
  assert.equal(color.getHexString(), 'cf583d');

  scene.remove(vehicles[1].g);
  const afterTakeover = renderer.update(vehicles);
  assert.equal(afterTakeover.visibleVehicles, 1);
  assert.equal(afterTakeover.occupiedRegions, 1);
  assert.ok(scene.children.filter(child => child.isInstancedMesh).every(mesh => mesh.count <= vehicles.length * 4));

  vehicles[2].g.position.set(12, 0.2, 35);
  const afterCameraMove = renderer.update(vehicles);
  assert.equal(afterCameraMove.visibleVehicles, 2);
  assert.equal(afterCameraMove.occupiedRegions, 2);
  assert.equal(afterCameraMove.activeMeshes, 14);
  camera.position.set(260, 2, 0);
  camera.lookAt(260, 0.5, 25);
  camera.updateMatrixWorld(true);
  const afterFrustumShift = renderer.update(vehicles);
  assert.equal(afterFrustumShift.visibleVehicles, 0);
  assert.ok(scene.children.filter(child => child.isInstancedMesh).every(mesh => mesh.count === 0));

  renderer.dispose();
  assert.equal(scene.children.filter(child => child.isInstancedMesh).length, 0);
});

test('traffic batch construction rejects incomplete car geometry', () => {
  const scene = new THREE.Scene();
  assert.throws(() => createTrafficInstanceBatches({ THREE, scene, vehicles: [], materials: {} }), TypeError);
});
