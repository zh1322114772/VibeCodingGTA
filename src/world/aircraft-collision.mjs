function finiteRectangle(box) {
  return box && [box.x, box.z, box.yaw, box.width, box.depth].every(Number.isFinite)
    && box.width > 0 && box.depth > 0;
}

function axes(yaw) {
  const cosine = Math.cos(yaw), sine = Math.sin(yaw);
  // Three.js scene yaw: local +X is (cos, -sin), local +Z is (sin, cos).
  return [[cosine, -sine], [sine, cosine]];
}

function centerWithLocalOffset(box) {
  const offsetX = Number.isFinite(box.offsetX) ? box.offsetX : 0;
  const offsetZ = Number.isFinite(box.offsetZ) ? box.offsetZ : 0;
  const cosine = Math.cos(box.yaw), sine = Math.sin(box.yaw);
  return {
    x: box.x + cosine * offsetX + sine * offsetZ,
    z: box.z - sine * offsetX + cosine * offsetZ,
  };
}

/**
 * Test an aircraft OBB against one visible obstacle OBB, including vertical
 * overlap. Positions are scene-local X/Z meters. `aircraft.y` is the plane
 * group's Y; `bottomOffset` and `topOffset` describe its visible vertical
 * extent relative to that origin. Obstacle `y` is its bottom and `height` its
 * vertical extent. Omit obstacle yaw only for axis-aligned bounds.
 *
 * Optional aircraft offsets move the footprint center in aircraft-local X/Z.
 * The actual plane mesh occupies about 8.4 m across, 5.4 m nose-to-tail, and
 * its footprint center is 0.13 m behind the group origin (local +Z is aft).
 */
export function aircraftOverlapsObstacle(aircraft, obstacle) {
  if (!finiteRectangle(aircraft) || !obstacle
      || ![obstacle.x, obstacle.z, obstacle.y, obstacle.height].every(Number.isFinite)
      || obstacle.height < 0) return false;

  const obstacleYaw = Number.isFinite(obstacle.yaw)
    ? obstacle.yaw : Number.isFinite(obstacle.rotation) ? obstacle.rotation : 0;
  const circular = obstacle.shape === 'circle';
  const obstacleWidth = Number.isFinite(obstacle.width) ? obstacle.width : obstacle.w;
  const obstacleDepth = Number.isFinite(obstacle.depth) ? obstacle.depth : obstacle.d;
  if (!Number.isFinite(obstacleYaw)) return false;
  if (circular ? (!Number.isFinite(obstacle.radius) || obstacle.radius <= 0)
    : (![obstacleWidth, obstacleDepth].every(Number.isFinite) || obstacleWidth <= 0 || obstacleDepth <= 0)) return false;

  const bottomOffset = Number.isFinite(aircraft.bottomOffset) ? aircraft.bottomOffset : 0;
  const topOffset = Number.isFinite(aircraft.topOffset) ? aircraft.topOffset : 0;
  if (topOffset <= bottomOffset) return false;
  const aircraftBottom = aircraft.y + bottomOffset;
  const aircraftTop = aircraft.y + topOffset;
  const obstacleTop = obstacle.y + obstacle.height;
  if (aircraftBottom >= obstacleTop || aircraftTop <= obstacle.y) return false;

  const aircraftCenter = centerWithLocalOffset(aircraft);
  const deltaX = aircraftCenter.x - obstacle.x, deltaZ = aircraftCenter.z - obstacle.z;
  const aircraftAxes = axes(aircraft.yaw);
  const halfAircraftWidth = aircraft.width / 2, halfAircraftDepth = aircraft.depth / 2;

  if (circular) {
    const localX = deltaX * aircraftAxes[0][0] + deltaZ * aircraftAxes[0][1];
    const localZ = deltaX * aircraftAxes[1][0] + deltaZ * aircraftAxes[1][1];
    const closestX = Math.max(-halfAircraftWidth, Math.min(halfAircraftWidth, localX));
    const closestZ = Math.max(-halfAircraftDepth, Math.min(halfAircraftDepth, localZ));
    return (localX - closestX) ** 2 + (localZ - closestZ) ** 2 < obstacle.radius ** 2;
  }

  const obstacleAxes = axes(obstacleYaw);
  const halfObstacleWidth = obstacleWidth / 2, halfObstacleDepth = obstacleDepth / 2;

  for (const [axisX, axisZ] of [...aircraftAxes, ...obstacleAxes]) {
    const centerDistance = Math.abs(deltaX * axisX + deltaZ * axisZ);
    const aircraftRadius = halfAircraftWidth * Math.abs(aircraftAxes[0][0] * axisX + aircraftAxes[0][1] * axisZ)
      + halfAircraftDepth * Math.abs(aircraftAxes[1][0] * axisX + aircraftAxes[1][1] * axisZ);
    const obstacleRadius = halfObstacleWidth * Math.abs(obstacleAxes[0][0] * axisX + obstacleAxes[0][1] * axisZ)
      + halfObstacleDepth * Math.abs(obstacleAxes[1][0] * axisX + obstacleAxes[1][1] * axisZ);
    if (centerDistance >= aircraftRadius + obstacleRadius) return false;
  }
  return true;
}

/** Test an aircraft against the component volumes returned by building collision. */
export function aircraftOverlapsCollisionVolumes(aircraft, volumes) {
  if (!Array.isArray(volumes)) return false;
  return volumes.some(volume => volume && aircraftOverlapsObstacle(aircraft, {
    x: volume.x,
    z: volume.z,
    y: Number.isFinite(volume.y) ? volume.y : 0,
    height: volume.h,
    width: Number.isFinite(volume.w) ? volume.w : volume.width,
    depth: Number.isFinite(volume.d) ? volume.d : volume.depth,
    yaw: Number.isFinite(volume.rotation) ? volume.rotation : 0,
    shape: volume.shape,
    radius: volume.radius,
  }));
}

export const AIRCRAFT_COLLISION_FOOTPRINT = Object.freeze({
  width: 8.4,
  depth: 5.4,
  offsetX: 0,
  offsetZ: -0.13,
  bottomOffset: 0.08,
  topOffset: 2.76,
});
