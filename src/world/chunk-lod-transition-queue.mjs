const LOD_RANK = Object.freeze({ skyline: 0, coarse: 1, simplified: 2, full: 3 });

function compareJobs(a, b) {
  const aPromotes = LOD_RANK[a.targetLod] > LOD_RANK[a.currentLod];
  const bPromotes = LOD_RANK[b.targetLod] > LOD_RANK[b.currentLod];
  if (aPromotes !== bPromotes) return aPromotes ? -1 : 1;

  // Bring nearby detail in first, and retire the farthest full-detail chunks first.
  const distanceOrder = aPromotes
    ? a.distanceSquared - b.distanceSquared
    : b.distanceSquared - a.distanceSquared;
  return distanceOrder || a.key.localeCompare(b.key);
}

function isValidJob(job) {
  return job
    && typeof job.key === 'string'
    && job.key.length > 0
    && job.group != null
    && Object.hasOwn(LOD_RANK, job.currentLod)
    && Object.hasOwn(LOD_RANK, job.targetLod)
    && job.currentLod !== job.targetLod
    && Number.isFinite(job.distanceSquared)
    && job.distanceSquared >= 0;
}

/**
 * A replaceable, deduplicated queue for chunk LOD transitions.
 *
 * Each scan replaces the pending desired work, so movement or eviction cancels
 * stale entries. Consumers take a strict maximum number of jobs per frame and
 * revalidate each job against live chunk ownership before applying it.
 */
export class ChunkLodTransitionQueue {
  #jobs = new Map();
  #lastTakenFrameId = null;
  #ordered = [];
  #nodesByKey = new Map();
  #cursor = 0;

  get size() {
    return this.#jobs.size;
  }

  sync(jobs) {
    if (!Array.isArray(jobs)) throw new TypeError('Chunk LOD jobs must be an array');
    const next = new Map();
    for (const job of jobs) {
      if (!isValidJob(job)) continue;
      next.set(job.key, job);
    }
    this.#jobs = next;
    this.#ordered = [...next.values()].map(job => ({ job })).sort((a, b) => compareJobs(a.job, b.job));
    this.#nodesByKey = new Map(this.#ordered.map(node => [node.job.key, node]));
    this.#cursor = 0;
  }

  cancel(key) {
    const cancelled = this.#jobs.delete(key);
    if (cancelled) {
      const node = this.#nodesByKey.get(key);
      if (node) node.job = null;
      this.#nodesByKey.delete(key);
    }
    return cancelled;
  }

  clear() {
    this.#jobs.clear();
    this.#ordered = [];
    this.#nodesByKey.clear();
    this.#cursor = 0;
  }

  take(maxJobs, isCurrent = () => true) {
    if (!Number.isInteger(maxJobs) || maxJobs < 0) {
      throw new RangeError('Chunk LOD job limit must be a non-negative integer');
    }
    if (typeof isCurrent !== 'function') throw new TypeError('Chunk LOD validator must be a function');
    if (maxJobs === 0 || this.#jobs.size === 0) return [];

    const taken = [];
    let examined = 0;
    while (this.#cursor < this.#ordered.length && examined < maxJobs) {
      const node = this.#ordered[this.#cursor++];
      const job = node?.job;
      examined += 1;
      if (!job || this.#jobs.get(job.key) !== job) continue;
      this.#jobs.delete(job.key);
      this.#nodesByKey.delete(job.key);
      node.job = null;
      if (isCurrent(job)) taken.push(job);
    }
    if (this.#cursor >= this.#ordered.length) {
      this.#ordered = [];
      this.#nodesByKey.clear();
      this.#cursor = 0;
    }
    return taken;
  }

  takeForFrame(frameId, maxJobs, isCurrent = () => true) {
    if (!Number.isSafeInteger(frameId) || frameId < 0) {
      throw new RangeError('Chunk LOD frame ID must be a non-negative safe integer');
    }
    if (frameId === this.#lastTakenFrameId) return [];
    const taken = this.take(maxJobs, isCurrent);
    if (taken.length) this.#lastTakenFrameId = frameId;
    return taken;
  }
}
