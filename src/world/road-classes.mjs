const profile = (pavedWidthM, laneCount, speedLimitKph, shoulderWidthM, markingPattern) => Object.freeze({
  pavedWidthM,
  laneCount,
  speedLimitKph,
  shoulderWidthM,
  markingPattern,
});

/** Authored road engineering profiles; widths include paved shoulders. */
export const ROAD_CLASS_PROFILES = Object.freeze({
  highway: profile(15.2, 4, 100, 1.2, 'highway'),
  arterial: profile(14.4, 4, 70, 0.8, 'arterial'),
  'main-street': profile(14.4, 4, 50, 0.4, 'boulevard'),
  ramp: profile(6.8, 2, 40, 0.3, 'ramp'),
  boulevard: profile(14.4, 4, 50, 0.4, 'boulevard'),
  industrial: profile(10.4, 2, 50, 1, 'arterial'),
  collector: profile(11, 2, 40, 0.5, 'collector'),
  street: profile(7.6, 2, 30, 0, 'local'),
  local: profile(7.6, 2, 30, 0, 'local'),
  rural: profile(8.4, 2, 65, 0.8, 'rural'),
  mountain: profile(7.2, 2, 35, 0.4, 'mountain'),
  scenic: profile(8.4, 2, 45, 0.7, 'scenic'),
  causeway: profile(9.6, 2, 55, 0.8, 'causeway'),
});

export function withRoadClass(edge, roadClass) {
  const engineering = ROAD_CLASS_PROFILES[roadClass];
  if (!engineering) throw new RangeError(`Unknown road class: ${roadClass}`);
  const postedSpeedLimitKph = edge.postedSpeedLimitKph ?? engineering.speedLimitKph;
  if (!Number.isFinite(postedSpeedLimitKph) || postedSpeedLimitKph <= 0
      || postedSpeedLimitKph > engineering.speedLimitKph) {
    throw new RangeError(`Posted speed for ${roadClass} roads must be positive and no higher than its class limit`);
  }
  return Object.freeze({ ...edge, roadClass, ...engineering, speedLimitKph: postedSpeedLimitKph });
}
