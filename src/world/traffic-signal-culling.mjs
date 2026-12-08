/** Select visible signals while preserving their source order and object identity. */
export function selectVisibleTrafficSignals(signals, isVisible) {
  if (!Array.isArray(signals)) throw new TypeError('signals must be an array');
  if (typeof isVisible !== 'function') throw new TypeError('isVisible must be a function');
  return signals.filter(isVisible);
}
