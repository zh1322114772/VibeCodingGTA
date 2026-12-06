const DEFAULT_TELEPORT_DISTANCE = 32;

export function createRenderPoseBuffer(THREE, objects, {
  getMode = () => null,
  teleportDistance = DEFAULT_TELEPORT_DISTANCE,
} = {}) {
  if (!THREE?.Vector3 || !THREE?.Quaternion) {
    throw new TypeError('A Three.js namespace is required for render pose interpolation');
  }
  if (!Array.isArray(objects) || objects.some(object => !object?.position || !object?.quaternion || !object?.scale)) {
    throw new TypeError('Render pose objects must have position, quaternion, and scale transforms');
  }
  if (!Number.isFinite(teleportDistance) || teleportDistance <= 0) {
    throw new RangeError('Teleport distance must be positive and finite');
  }

  const entries = objects.map(object => ({
    object,
    previousPosition: object.position.clone(),
    currentPosition: object.position.clone(),
    previousQuaternion: object.quaternion.clone(),
    currentQuaternion: object.quaternion.clone(),
    previousScale: object.scale.clone(),
    currentScale: object.scale.clone(),
  }));
  const teleportDistanceSquared = teleportDistance * teleportDistance;
  let previousMode = getMode();
  let currentMode = previousMode;
  let snappedForDiscontinuity = false;

  function captureCurrent(entry) {
    entry.currentPosition.copy(entry.object.position);
    entry.currentQuaternion.copy(entry.object.quaternion);
    entry.currentScale.copy(entry.object.scale);
  }

  function copyCurrentToPrevious(entry) {
    entry.previousPosition.copy(entry.currentPosition);
    entry.previousQuaternion.copy(entry.currentQuaternion);
    entry.previousScale.copy(entry.currentScale);
  }

  function snap() {
    for (const entry of entries) {
      captureCurrent(entry);
      copyCurrentToPrevious(entry);
    }
    previousMode = getMode();
    currentMode = previousMode;
    snappedForDiscontinuity = true;
  }

  function beginStep() {
    for (const entry of entries) copyCurrentToPrevious(entry);
    previousMode = currentMode;
    snappedForDiscontinuity = false;
  }

  function endStep() {
    for (const entry of entries) captureCurrent(entry);
    currentMode = getMode();
    const crossedModeBoundary = currentMode !== previousMode;
    const teleported = entries.some(entry => entry.previousPosition.distanceToSquared(entry.currentPosition) > teleportDistanceSquared);
    if (crossedModeBoundary || teleported) {
      for (const entry of entries) copyCurrentToPrevious(entry);
      previousMode = currentMode;
      snappedForDiscontinuity = true;
    }
    return !snappedForDiscontinuity;
  }

  function apply(alpha) {
    const amount = Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
    for (const entry of entries) {
      entry.object.position.lerpVectors(entry.previousPosition, entry.currentPosition, amount);
      entry.object.quaternion.slerpQuaternions(entry.previousQuaternion, entry.currentQuaternion, amount);
      entry.object.scale.lerpVectors(entry.previousScale, entry.currentScale, amount);
    }
    return amount;
  }

  function restore() {
    for (const entry of entries) {
      entry.object.position.copy(entry.currentPosition);
      entry.object.quaternion.copy(entry.currentQuaternion);
      entry.object.scale.copy(entry.currentScale);
    }
  }

  return {
    beginStep,
    endStep,
    apply,
    restore,
    snap,
    get state() {
      return { objectCount: entries.length, currentMode, snappedForDiscontinuity };
    },
  };
}
