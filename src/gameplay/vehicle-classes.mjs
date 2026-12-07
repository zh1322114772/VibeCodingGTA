export const VEHICLE_CLASSES = Object.freeze([
  Object.freeze({ id: 'compact', label: 'Compact', paint: '#5b9d83', widthScale: .92, heightScale: .91, lengthScale: .84, massKg: 1050, acceleration: 18, reverseAcceleration: 13, brakeMultiplier: .006, topSpeed: 32, reverseSpeed: 11, steeringGain: 1.12, wheelbase: 2.28, audio: Object.freeze({ waveform: 'triangle', baseFrequency: 172, speedScale: 44, volume: .029, cutoff: 390 }) }),
  Object.freeze({ id: 'sedan', label: 'Sedan', paint: '#d6774f', widthScale: 1, heightScale: 1, lengthScale: 1, massKg: 1450, acceleration: 16, reverseAcceleration: 12, brakeMultiplier: .008, topSpeed: 34, reverseSpeed: 10, steeringGain: 1, wheelbase: 2.6, audio: Object.freeze({ waveform: 'sawtooth', baseFrequency: 220, speedScale: 42, volume: .045, cutoff: 420 }) }),
  Object.freeze({ id: 'sports', label: 'Sports car', paint: '#bd5447', widthScale: 1.02, heightScale: .84, lengthScale: 1.08, massKg: 1320, acceleration: 23, reverseAcceleration: 15, brakeMultiplier: .004, topSpeed: 46, reverseSpeed: 13, steeringGain: 1.18, wheelbase: 2.72, audio: Object.freeze({ waveform: 'sawtooth', baseFrequency: 285, speedScale: 74, volume: .049, cutoff: 780 }) }),
  Object.freeze({ id: 'suv', label: 'SUV', paint: '#688c9b', widthScale: 1.12, heightScale: 1.15, lengthScale: 1.06, massKg: 2050, acceleration: 14, reverseAcceleration: 11, brakeMultiplier: .01, topSpeed: 31, reverseSpeed: 9, steeringGain: .82, wheelbase: 2.86, audio: Object.freeze({ waveform: 'triangle', baseFrequency: 144, speedScale: 36, volume: .05, cutoff: 320 }) }),
  Object.freeze({ id: 'pickup', label: 'Pickup', paint: '#bd9a59', widthScale: 1.12, heightScale: 1.08, lengthScale: 1.18, massKg: 2250, acceleration: 13, reverseAcceleration: 10, brakeMultiplier: .012, topSpeed: 29, reverseSpeed: 8, steeringGain: .76, wheelbase: 3.02, audio: Object.freeze({ waveform: 'square', baseFrequency: 160, speedScale: 39, volume: .052, cutoff: 340 }) }),
  Object.freeze({ id: 'delivery-van', label: 'Delivery van', paint: '#d3c8a6', widthScale: 1.1, heightScale: 1.23, lengthScale: 1.25, massKg: 2400, acceleration: 11, reverseAcceleration: 9, brakeMultiplier: .014, topSpeed: 25, reverseSpeed: 7, steeringGain: .68, wheelbase: 3.12, audio: Object.freeze({ waveform: 'sawtooth', baseFrequency: 124, speedScale: 32, volume: .047, cutoff: 280 }) })
]);

export function getVehicleClass(id) {
  return VEHICLE_CLASSES.find(vehicle => vehicle.id === id) ?? VEHICLE_CLASSES[0];
}

export function nextVehicleClass(id) {
  const index = VEHICLE_CLASSES.findIndex(vehicle => vehicle.id === id);
  return VEHICLE_CLASSES[(index + 1 + VEHICLE_CLASSES.length) % VEHICLE_CLASSES.length];
}

export function roadVehiclePerformance(condition = 100) {
  const health = Number.isFinite(condition) ? Math.max(0, Math.min(100, condition)) : 100;
  return { acceleration: .45 + .55 * health / 100, topSpeed: .6 + .4 * health / 100 };
}

export function roadSteeringAuthority(speed) {
  if (!Number.isFinite(speed)) return 1;
  return 1 / (1 + Math.max(0, Math.abs(speed) - 1) * .3);
}

export function engineVehiclePerformance(condition = 100, type = 'plane') {
  const health = Number.isFinite(condition) ? Math.max(0, Math.min(100, condition)) : 100;
  const wear = health / 100;
  const minimum = type === 'boat' ? { acceleration: .4, topSpeed: .65 } : { acceleration: .35, topSpeed: .6 };
  return {
    acceleration: minimum.acceleration + (1 - minimum.acceleration) * wear,
    topSpeed: minimum.topSpeed + (1 - minimum.topSpeed) * wear,
  };
}

export function vehicleHalfExtents(vehicle, yaw = 0, padding = .2) {
  const sin = Math.abs(Math.sin(yaw)), cos = Math.abs(Math.cos(yaw));
  const halfWidth = 1.025 * vehicle.widthScale, halfLength = 2.05 * vehicle.lengthScale;
  return { x: halfWidth * cos + halfLength * sin + padding, z: halfWidth * sin + halfLength * cos + padding };
}

export function stepRoadVehicle(speed, inputs, dt, vehicle = getVehicleClass('sedan'), condition = 100) {
  const accelerating = Boolean(inputs.accelerating), reversing = Boolean(inputs.reverse);
  const performance = roadVehiclePerformance(condition);
  const massFactor = 1450 / vehicle.massKg;
  let nextSpeed = accelerating ? speed + vehicle.acceleration * performance.acceleration * massFactor * dt : reversing ? speed - vehicle.reverseAcceleration * performance.acceleration * massFactor * dt : speed * Math.pow(.62, dt);
  if (inputs.braking) nextSpeed *= Math.pow(vehicle.brakeMultiplier, dt);
  const topSpeed = vehicle.topSpeed * performance.topSpeed;
  nextSpeed = Math.max(-vehicle.reverseSpeed * performance.topSpeed, Math.min(topSpeed, nextSpeed));
  const speedForSteering = Math.min(1, Math.abs(nextSpeed) / 2.5);
  const steeringAuthority = roadSteeringAuthority(nextSpeed);
  // Visual tire angle follows the steering rack, while speedForSteering only
  // damps how quickly the chassis can yaw at walking speed.
  const wheelSteeringScale = steeringAuthority * vehicle.steeringGain;
  const steeringAngle = Math.max(-1, Math.min(1, inputs.steer || 0))
    * .48 * vehicle.steeringGain * steeringAuthority * speedForSteering;
  const yawDelta = Math.tan(steeringAngle) * nextSpeed / vehicle.wheelbase * dt;
  return { speed: nextSpeed, yawDelta, steeringAuthority, wheelSteeringScale };
}
