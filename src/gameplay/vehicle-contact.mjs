function separatedOnVehicleAxis(first, second, padding, dx, dz,
  firstCosine, firstSine, secondCosine, secondSine, axisX, axisZ) {
  const firstRadius = (first.halfWidth + padding) * Math.abs(firstCosine * axisX - firstSine * axisZ)
    + (first.halfLength + padding) * Math.abs(firstSine * axisX + firstCosine * axisZ);
  const secondRadius = (second.halfWidth + padding) * Math.abs(secondCosine * axisX - secondSine * axisZ)
    + (second.halfLength + padding) * Math.abs(secondSine * axisX + secondCosine * axisZ);
  return Math.abs(dx * axisX + dz * axisZ) >= firstRadius + secondRadius;
}

function hasValidContactDimensions(body) {
  return Boolean(body && Number.isFinite(body.x) && Number.isFinite(body.z) && Number.isFinite(body.yaw)
    && Number.isFinite(body.halfWidth) && body.halfWidth > 0
    && Number.isFinite(body.halfLength) && body.halfLength > 0
    && Number.isFinite(body.y) && Number.isFinite(body.height) && body.height > 0);
}

/** Test visible, vertically overlapping vehicle OBBs with a small safety pad. */
export function vehicleBodiesOverlap(first, second, padding = 0) {
  if (!hasValidContactDimensions(first)) throw new RangeError('First vehicle contact body needs finite positive dimensions');
  if (!hasValidContactDimensions(second)) throw new RangeError('Second vehicle contact body needs finite positive dimensions');
  if (!Number.isFinite(padding) || padding < 0) throw new RangeError('Vehicle contact padding must be non-negative');
  if (first.y + first.height <= second.y || second.y + second.height <= first.y) return false;

  const firstCosine = Math.cos(first.yaw), firstSine = Math.sin(first.yaw);
  const secondCosine = Math.cos(second.yaw), secondSine = Math.sin(second.yaw);
  const dx = second.x - first.x, dz = second.z - first.z;
  return !separatedOnVehicleAxis(first, second, padding, dx, dz,
    firstCosine, firstSine, secondCosine, secondSine, firstCosine, -firstSine)
    && !separatedOnVehicleAxis(first, second, padding, dx, dz,
      firstCosine, firstSine, secondCosine, secondSine, firstSine, firstCosine)
    && !separatedOnVehicleAxis(first, second, padding, dx, dz,
      firstCosine, firstSine, secondCosine, secondSine, secondCosine, -secondSine)
    && !separatedOnVehicleAxis(first, second, padding, dx, dz,
      firstCosine, firstSine, secondCosine, secondSine, secondSine, secondCosine);
}
