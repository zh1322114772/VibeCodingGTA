export function findNearestStoppedTrafficVehicle(vehicles, x, z, maxDistance = 4.8) {
  let nearest = null, distance = maxDistance;
  for (const vehicle of vehicles) {
    if (vehicle.proxyIndex !== undefined || vehicle.owner === 'player' || !vehicle.stopped || vehicle.currentSpeed >= .06) continue;
    const candidateDistance = Math.hypot(x - vehicle.g.position.x, z - vehicle.g.position.z);
    if (candidateDistance < distance) {
      nearest = vehicle;
      distance = candidateDistance;
    }
  }
  return nearest;
}

export function transferStoppedTrafficVehicle(vehicle, traffic) {
  if (!vehicle || vehicle.proxyIndex !== undefined || vehicle.owner === 'player' || !vehicle.stopped || vehicle.currentSpeed >= .06) return false;
  const index = traffic.indexOf(vehicle);
  if (index < 0) return false;
  vehicle.owner = 'player';
  traffic.splice(index, 1);
  return true;
}
