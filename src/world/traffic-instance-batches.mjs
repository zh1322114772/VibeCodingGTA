/** Batch visible traffic cars by region; frustum-test each car before writing instances. */
export function createTrafficInstanceBatches({ THREE, scene, camera, vehicles, materials, registerWorldFrustumMesh }) {
  if (!THREE?.InstancedMesh || !THREE?.Matrix4 || !THREE?.Frustum || !THREE?.Sphere
      || !scene?.add || !camera?.projectionMatrix || !Array.isArray(vehicles) || !vehicles.length
      || !materials || (registerWorldFrustumMesh !== undefined && typeof registerWorldFrustumMesh !== 'function')) {
    throw new TypeError('Traffic batching needs Three.js, a scene, camera, vehicles and materials');
  }
  for (const vehicle of vehicles) {
    const parts = vehicle?.trafficParts;
    if (!vehicle?.g || !parts || !['body', 'cabin', 'trim', 'headlights', 'brakes'].every(name => parts[name]?.isMesh)
        || !Array.isArray(parts.wheels) || parts.wheels.length !== 4
        || !Array.isArray(parts.hubs) || parts.hubs.length !== 4) {
      throw new TypeError('Every traffic vehicle must provide its body, lights, trim, wheels and hubs');
    }
  }

  const capacityByRegion = new Map();
  for (const vehicle of vehicles) {
    const regionId = vehicle.trafficRegion ?? 'legacy';
    capacityByRegion.set(regionId, (capacityByRegion.get(regionId) ?? 0) + 1);
  }
  const regions = new Map();
  const scratchMatrix = new THREE.Matrix4();
  const frustumMatrix = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const vehicleSphere = new THREE.Sphere(new THREE.Vector3(), 3.5);
  let lastStats = Object.freeze({ totalVehicles: vehicles.length, visibleVehicles: 0,
    frustumCulledVehicles: vehicles.length, occupiedRegions: 0, activeMeshes: 0 });

  const makeMesh = (region, part, source, material, capacity) => {
    const mesh = new THREE.InstancedMesh(source.geometry, material, capacity);
    mesh.name = `traffic-vehicles:${region.id}:${part}`;
    mesh.userData.trafficBatchPart = part;
    mesh.castShadow = source.castShadow;
    mesh.receiveShadow = source.receiveShadow;
    mesh.count = 0;
    if (registerWorldFrustumMesh) registerWorldFrustumMesh(mesh, 'traffic vehicles', `${region.id}:${part}`);
    else scene.add(mesh);
    return mesh;
  };
  const ensureRegion = regionId => {
    let region = regions.get(regionId);
    if (region) return region;
    const source = vehicles.find(vehicle => (vehicle.trafficRegion ?? 'legacy') === regionId).trafficParts;
    const capacity = capacityByRegion.get(regionId);
    region = { id: regionId, vehicles: [], meshes: {} };
    region.meshes.body = makeMesh(region, 'body', source.body, materials.body, capacity);
    region.meshes.cabin = makeMesh(region, 'cabin', source.cabin, materials.cabin, capacity);
    region.meshes.trim = makeMesh(region, 'trim', source.trim, materials.trim, capacity);
    region.meshes.headlights = makeMesh(region, 'headlights', source.headlights, materials.headlights, capacity);
    region.meshes.brakeOff = makeMesh(region, 'brake-off', source.brakes, materials.brakeOff, capacity);
    region.meshes.brakeOn = makeMesh(region, 'brake-on', source.brakes, materials.brakeOn, capacity);
    region.meshes.wheels = makeMesh(region, 'wheels', source.wheels[0], materials.wheels, capacity * 4);
    region.meshes.hubs = makeMesh(region, 'hubs', source.hubs[0], materials.hubs, capacity * 4);
    regions.set(regionId, region);
    return region;
  };

  // Keep the original local transforms as animation sources, but detach per-car
  // meshes after making the matching regional instance pools.
  for (const vehicle of vehicles) {
    const parts = vehicle.trafficParts;
    for (const part of [parts.body, parts.cabin, parts.trim, parts.headlights, parts.brakes,
      ...parts.wheels, ...parts.hubs]) {
      part.updateMatrix();
      vehicle.g.remove(part);
    }
    parts.body.material.dispose();
    parts.headlights.material.dispose();
    parts.brakes.material.dispose();
    vehicle.brakes = {
      get emissiveIntensity() { return vehicle.braking ? 1.8 : 0.08; },
      set emissiveIntensity(value) { vehicle.braking = Number(value) >= 1; },
    };
    ensureRegion(vehicle.trafficRegion ?? 'legacy').vehicles.push(vehicle);
  }

  const writePart = (mesh, index, vehicle, part) => {
    part.updateMatrix();
    scratchMatrix.multiplyMatrices(vehicle.g.matrix, part.matrix);
    mesh.setMatrixAt(index, scratchMatrix);
  };
  const updateMesh = mesh => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (mesh.count) mesh.computeBoundingSphere();
  };

  const update = (activeVehicles = vehicles) => {
    if (!Array.isArray(activeVehicles)) throw new TypeError('Active traffic vehicles must be an array');
    camera.updateMatrixWorld(true);
    frustumMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(frustumMatrix);
    for (const region of regions.values()) region.vehicles.length = 0;

    let activeVehicleCount = 0, occupiedRegions = 0, activeMeshes = 0;
    for (const vehicle of activeVehicles) {
      if (!vehicle?.g || vehicle.g.parent !== scene || vehicle.owner === 'player') continue;
      vehicleSphere.center.set(vehicle.g.position.x, vehicle.g.position.y + 0.8, vehicle.g.position.z);
      if (!frustum.intersectsSphere(vehicleSphere)) continue;
      const region = ensureRegion(vehicle.trafficRegion ?? 'legacy');
      if (region.vehicles.length >= capacityByRegion.get(region.id)) {
        throw new RangeError(`Traffic region ${region.id} exceeded its instance capacity`);
      }
      region.vehicles.push(vehicle);
    }

    for (const region of regions.values()) {
      const entries = region.vehicles, meshes = region.meshes, count = entries.length;
      if (!count) {
        for (const mesh of Object.values(meshes)) mesh.count = 0;
        continue;
      }
      occupiedRegions += 1;
      activeVehicleCount += count;
      let brakeOffCount = 0, brakeOnCount = 0;
      for (let index = 0; index < count; index += 1) {
        const vehicle = entries[index], parts = vehicle.trafficParts;
        vehicle.g.updateMatrix();
        writePart(meshes.body, index, vehicle, parts.body);
        meshes.body.setColorAt(index, parts.body.material.color);
        writePart(meshes.cabin, index, vehicle, parts.cabin);
        writePart(meshes.trim, index, vehicle, parts.trim);
        writePart(meshes.headlights, index, vehicle, parts.headlights);
        writePart(vehicle.braking ? meshes.brakeOn : meshes.brakeOff,
          vehicle.braking ? brakeOnCount++ : brakeOffCount++, vehicle, parts.brakes);
        for (let wheelIndex = 0; wheelIndex < 4; wheelIndex += 1) {
          const instanceIndex = index * 4 + wheelIndex;
          writePart(meshes.wheels, instanceIndex, vehicle, parts.wheels[wheelIndex]);
          writePart(meshes.hubs, instanceIndex, vehicle, parts.hubs[wheelIndex]);
        }
      }
      meshes.body.count = count;
      meshes.cabin.count = count;
      meshes.trim.count = count;
      meshes.headlights.count = count;
      meshes.brakeOff.count = brakeOffCount;
      meshes.brakeOn.count = brakeOnCount;
      meshes.wheels.count = count * 4;
      meshes.hubs.count = count * 4;
      for (const mesh of Object.values(meshes)) {
        updateMesh(mesh);
        if (mesh.count) activeMeshes += 1;
      }
    }
    lastStats = Object.freeze({ totalVehicles: activeVehicles.length, visibleVehicles: activeVehicleCount,
      frustumCulledVehicles: Math.max(0, activeVehicles.length - activeVehicleCount), occupiedRegions, activeMeshes });
    return lastStats;
  };

  return Object.freeze({ update, stats: () => lastStats, dispose() {
    for (const region of regions.values()) for (const mesh of Object.values(region.meshes)) {
      scene.remove(mesh);
      mesh.dispose();
    }
  } });
}
