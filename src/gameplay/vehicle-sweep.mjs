/** Return the first contact type along the attempted displacement, including the endpoint. */
export function firstVehicleContact(start, end, isBlocked, maxStepMeters = 0.45) {
  if (!start || !end || !Number.isFinite(start.x) || !Number.isFinite(start.z)
      || !Number.isFinite(end.x) || !Number.isFinite(end.z)
      || typeof isBlocked !== 'function' || !Number.isFinite(maxStepMeters) || maxStepMeters <= 0) {
    throw new TypeError('Swept vehicle movement needs finite endpoints, a blocker, and a positive step');
  }

  const dx = end.x - start.x, dz = end.z - start.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / maxStepMeters));
  for (let step = 1; step <= steps; step += 1) {
    const fraction = step / steps;
    const contact = isBlocked(step === steps ? end.x : start.x + dx * fraction,
      step === steps ? end.z : start.z + dz * fraction, fraction, step, steps);
    if (contact) return contact;
  }
  return null;
}

export function sweptVehiclePathBlocked(...args) {
  return Boolean(firstVehicleContact(...args));
}
