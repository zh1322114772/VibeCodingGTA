const MAX_YIELDED_FIELDS = 8;
const MAX_YIELDED_TEXT_LENGTH = 120;

function safeYieldedDetail(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const detail = {};
  for (const [key, field] of Object.entries(value)) {
    if (Object.keys(detail).length >= MAX_YIELDED_FIELDS) break;
    if (typeof field === 'string') detail[key] = field.slice(0, MAX_YIELDED_TEXT_LENGTH);
    else if (typeof field === 'boolean' || (typeof field === 'number' && Number.isFinite(field))) detail[key] = field;
    else if (Array.isArray(field)) detail[key] = { type: 'array', length: field.length };
  }
  return Object.keys(detail).length ? detail : null;
}

/** Keep a bounded, descending list of slow resumable-build step samples. */
export function recordSlowBuildStepSample(samples, {
  durationMs, phase, chunkKey, value,
}, { minDurationMs = 4, maxSamples = 12 } = {}) {
  if (!Array.isArray(samples)) throw new TypeError('Build step samples must be an array');
  if (!Number.isFinite(minDurationMs) || minDurationMs < 0
      || !Number.isSafeInteger(maxSamples) || maxSamples < 1) {
    throw new RangeError('Build step sample bounds are invalid');
  }
  if (!Number.isFinite(durationMs) || durationMs < minDurationMs) return false;

  samples.push({
    durationMs: +durationMs.toFixed(2),
    phase: typeof phase === 'string' ? phase.slice(0, 80) : 'unknown',
    chunkKey: typeof chunkKey === 'string' ? chunkKey.slice(0, 80) : null,
    yieldedDetail: safeYieldedDetail(value),
  });
  samples.sort((a, b) => b.durationMs - a.durationMs);
  if (samples.length > maxSamples) samples.length = maxSamples;
  return true;
}
