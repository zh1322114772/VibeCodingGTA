export function cameraRelativeFootMovement(cameraYaw, input = {}) {
  const forward = Number(Boolean(input.forward)) - Number(Boolean(input.back));
  const right = Number(Boolean(input.right)) - Number(Boolean(input.left));
  const sin = Math.sin(cameraYaw);
  const cos = Math.cos(cameraYaw);
  return {
    // The camera trails a heading of (sin(yaw), cos(yaw)). In Three.js its
    // rendered screen-right axis is (-cos(yaw), sin(yaw)); A uses its inverse.
    x: sin * forward - cos * right,
    z: cos * forward + sin * right,
  };
}

/** Apply an on-foot step using the game's axis-separated collision resolution. */
export function resolveFootMovementStep(position, delta, isBlocked, onBlocked = () => {}) {
  if (!position || !delta || ![position.x, position.z, delta.x, delta.z].every(Number.isFinite)
      || typeof isBlocked !== 'function' || typeof onBlocked !== 'function') {
    throw new TypeError('Foot movement steps need a finite position/delta and collision callbacks');
  }

  let x = position.x, z = position.z;
  const candidateX = position.x + delta.x;
  const candidateZ = position.z + delta.z;
  if (!isBlocked(candidateX, z)) x = candidateX;
  else onBlocked(candidateX, z, 'x');
  if (!isBlocked(x, candidateZ)) z = candidateZ;
  else onBlocked(x, candidateZ, 'z');

  return Object.freeze({ x, z, deltaX: x - position.x, deltaZ: z - position.z });
}

/** Keep the prior facing when a collision leaves no actual foot displacement. */
export function footYawFromDisplacement(deltaX, deltaZ, previousYaw) {
  if (![deltaX, deltaZ, previousYaw].every(Number.isFinite)) {
    throw new RangeError('Foot-facing direction needs finite displacement and prior yaw');
  }
  return Math.hypot(deltaX, deltaZ) > 1e-8 ? Math.atan2(deltaX, deltaZ) : previousYaw;
}
