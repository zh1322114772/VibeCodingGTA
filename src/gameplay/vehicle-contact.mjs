function depthOnVehicleAxis(first, second, padding, dx, dz,
  firstCosine, firstSine, secondCosine, secondSine, axisX, axisZ) {
  const firstRadius = (first.halfWidth + padding) * Math.abs(firstCosine * axisX - firstSine * axisZ)
    + (first.halfLength + padding) * Math.abs(firstSine * axisX + firstCosine * axisZ);
  const secondRadius = (second.halfWidth + padding) * Math.abs(secondCosine * axisX - secondSine * axisZ)
    + (second.halfLength + padding) * Math.abs(secondSine * axisX + secondCosine * axisZ);
  return firstRadius + secondRadius - Math.abs(dx * axisX + dz * axisZ);
}

function hasValidContactDimensions(body) {
  return Boolean(body && Number.isFinite(body.x) && Number.isFinite(body.z) && Number.isFinite(body.yaw)
    && Number.isFinite(body.halfWidth) && body.halfWidth > 0
    && Number.isFinite(body.halfLength) && body.halfLength > 0
    && Number.isFinite(body.y) && Number.isFinite(body.height) && body.height > 0);
}

function penetration(first, second, padding = 0) {
  if (!hasValidContactDimensions(first)) throw new RangeError('First vehicle contact body needs finite positive dimensions');
  if (!hasValidContactDimensions(second)) throw new RangeError('Second vehicle contact body needs finite positive dimensions');
  if (!Number.isFinite(padding) || padding < 0) throw new RangeError('Vehicle contact padding must be non-negative');
  if (first.y + first.height <= second.y || second.y + second.height <= first.y) return 0;

  const firstCosine = Math.cos(first.yaw), firstSine = Math.sin(first.yaw);
  const secondCosine = Math.cos(second.yaw), secondSine = Math.sin(second.yaw);
  const dx = second.x - first.x, dz = second.z - first.z;
  const a = depthOnVehicleAxis(first, second, padding, dx, dz,
    firstCosine, firstSine, secondCosine, secondSine, firstCosine, -firstSine);
  if (a <= 0) return 0;
  const b = depthOnVehicleAxis(first, second, padding, dx, dz,
    firstCosine, firstSine, secondCosine, secondSine, firstSine, firstCosine);
  if (b <= 0) return 0;
  const c = depthOnVehicleAxis(first, second, padding, dx, dz,
    firstCosine, firstSine, secondCosine, secondSine, secondCosine, -secondSine);
  const d = depthOnVehicleAxis(first, second, padding, dx, dz,
    firstCosine, firstSine, secondCosine, secondSine, secondSine, secondCosine);
  return Math.max(0, Math.min(a,b,c,d));
}

export function vehicleBodiesOverlap(first, second, padding = 0) {
  return penetration(first, second, padding) > 0;
}

// A traffic car can already be touching the player after a junction turn.
// Allow a small escape step only when both the penetration and proximity
// decrease. New contacts, stationary overlaps and pushes inward still block.
export function vehicleMoveBlocked(start, candidate, other, padding = 0) {
  const depth = penetration(candidate, other, padding);
  if (!depth) return false;
  const before = { ...candidate, x:start.x, z:start.z, y:start.y, yaw:start.yaw };
  const distanceSquared = body => (body.x-other.x)**2 + (body.z-other.z)**2;
  return distanceSquared(candidate) <= distanceSquared(before)
    || depth >= penetration(before, other, padding);
}
