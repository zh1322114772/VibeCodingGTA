export function createCityAlert() {
  let level = 0, phase = 'clear', target = null, unseen = 0;
  return {
    get level() { return level; },
    get phase() { return phase; },
    get secondsToDecay() { return level && phase === 'search' ? Math.ceil(15 - unseen) : null; },
    get target() { return target; },
    report(point) {
      level = Math.min(5, level + 1);
      target = { ...point };
      phase = 'investigate';
      unseen = 0;
    },
    tick(seconds, sighting) {
      if (!level) return;
      if (sighting) {
        phase = 'pursuit';
        target = { ...sighting };
        unseen = 0;
        return;
      }
      unseen += seconds;
      if (phase === 'pursuit' || unseen >= 4) phase = 'search';
      while (level && unseen >= 15) {
        unseen -= 15;
        level--;
      }
      if (!level) {
        target = null;
        phase = 'clear';
      }
    },
  };
}
