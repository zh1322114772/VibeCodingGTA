const DEFAULT_MAX_SAMPLES_PER_WINDOW = 36_000;

function percentile(sortedValues, fraction) {
  if (!sortedValues.length) return null;
  const index = Math.max(0, Math.ceil(fraction * sortedValues.length) - 1);
  return sortedValues[index];
}

function summarize(values, count, totalRecorded, droppedSamples) {
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(count / 2);
  const median = count === 0
    ? null
    : count % 2 === 0
      ? (sorted[middle - 1] + sorted[middle]) / 2
      : sorted[middle];

  return {
    count,
    totalRecorded,
    droppedSamples,
    medianMs: median,
    p95Ms: percentile(sorted, .95),
    p99Ms: percentile(sorted, .99),
    over50Ms: sorted.filter(value => value > 50).length,
    over100Ms: sorted.filter(value => value > 100).length,
  };
}

function emptyWindow(name, capacity) {
  return {
    name,
    rafIntervalsMs: new Float64Array(capacity),
    cpuWorkMs: new Float64Array(capacity),
    count: 0,
    nextIndex: 0,
    totalRecorded: 0,
    droppedSamples: 0,
    invalidSamples: 0,
  };
}

function snapshotWindow(window, active) {
  const rafIntervalsMs = window.rafIntervalsMs.subarray(0, window.count);
  const cpuWorkMs = window.cpuWorkMs.subarray(0, window.count);
  return {
    name: window.name,
    active,
    invalidSamples: window.invalidSamples,
    rafInterval: summarize(rafIntervalsMs, window.count, window.totalRecorded, window.droppedSamples),
    cpuWork: summarize(cpuWorkMs, window.count, window.totalRecorded, window.droppedSamples),
  };
}

/**
 * Collects a bounded set of RAF intervals and CPU frame-work measurements per named phase.
 * Percentiles use nearest-rank selection; the median averages the two middle values for an
 * even sample count. Only the most recent `maxSamplesPerWindow` valid samples are retained.
 */
export function createFrameTimeSamples({ maxSamplesPerWindow = DEFAULT_MAX_SAMPLES_PER_WINDOW } = {}) {
  if (!Number.isInteger(maxSamplesPerWindow) || maxSamplesPerWindow < 1) {
    throw new RangeError('Frame-time sample capacity must be a positive integer');
  }

  const windows = new Map();
  let activeWindowName = null;

  function snapshot(name) {
    if (name !== undefined) {
      const window = windows.get(name);
      return window ? snapshotWindow(window, name === activeWindowName) : null;
    }

    return {
      activeWindowName,
      windows: Object.fromEntries([...windows].map(([windowName, window]) => [
        windowName,
        snapshotWindow(window, windowName === activeWindowName),
      ])),
    };
  }

  return {
    /** Start a fresh named measurement window, preserving other named windows. */
    start(name) {
      if (typeof name !== 'string' || name.trim().length === 0) return false;
      const windowName = name.trim();
      windows.set(windowName, emptyWindow(windowName, maxSamplesPerWindow));
      activeWindowName = windowName;
      return true;
    },

    /** Record one RAF interval and one CPU-work duration in milliseconds. */
    record(sample = {}) {
      if (activeWindowName === null) return false;
      const window = windows.get(activeWindowName);
      const rafIntervalMs = sample?.rafIntervalMs;
      const cpuWorkMs = sample?.cpuWorkMs;
      if (![rafIntervalMs, cpuWorkMs].every(value => Number.isFinite(value) && value >= 0)) {
        window.invalidSamples += 1;
        return false;
      }

      const index = window.nextIndex;
      window.rafIntervalsMs[index] = rafIntervalMs;
      window.cpuWorkMs[index] = cpuWorkMs;
      window.nextIndex = (index + 1) % maxSamplesPerWindow;
      if (window.count === maxSamplesPerWindow) {
        window.droppedSamples += 1;
      } else {
        window.count += 1;
      }
      window.totalRecorded += 1;
      return true;
    },

    /** End the active window and return its final snapshot, or null if none is active. */
    end() {
      if (activeWindowName === null) return null;
      const endedName = activeWindowName;
      activeWindowName = null;
      return snapshotWindow(windows.get(endedName), false);
    },

    /** Reset one named window, or all windows when no name is supplied. */
    reset(name) {
      if (name === undefined) {
        windows.clear();
        activeWindowName = null;
        return true;
      }
      if (typeof name !== 'string' || !windows.has(name)) return false;
      windows.set(name, emptyWindow(name, maxSamplesPerWindow));
      return true;
    },

    /** Return a named window, or all current windows if no name is supplied. */
    snapshot,
  };
}
