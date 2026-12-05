export const CHUNK_LOD_SCAN_INTERVAL_MS = 100;

/** Decide whether active chunk LODs need a fresh player-distance scan. */
export function shouldScanChunkLod({
  now,
  lastScanAt = -Infinity,
  intervalMs = CHUNK_LOD_SCAN_INTERVAL_MS,
  chunkChanged = false,
  membershipChanged = false,
  force = false,
} = {}) {
  return force || chunkChanged || membershipChanged || now - lastScanAt >= intervalMs;
}
