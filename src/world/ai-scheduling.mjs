const NEAR_PEDESTRIAN_DISTANCE_METERS = 120;
const MID_PEDESTRIAN_DISTANCE_METERS = 500;

/**
 * Return the collision/obstacle refresh interval for a wandering pedestrian.
 * Pose animation still updates every simulation step; only its expensive
 * static-world collision query is scheduled at the spec's near/distant rates.
 */
export function pedestrianObstacleRefreshSeconds(distanceMeters) {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) return 0.2;
  if (distanceMeters <= NEAR_PEDESTRIAN_DISTANCE_METERS) return 0.05;
  if (distanceMeters <= MID_PEDESTRIAN_DISTANCE_METERS) return 0.1;
  return 0.2;
}
