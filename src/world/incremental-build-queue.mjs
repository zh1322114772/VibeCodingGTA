/**
 * Frame-budgeted queue for resumable iterators. Each iterator step is one unit
 * of work; jobs are revalidated before every step so stale chunk work is
 * cancelled promptly.
 */
export class IncrementalBuildQueue {
  #jobs = new Map();
  #order = [];
  #lastFrameId = null;

  get size() { return this.#jobs.size; }

  enqueue(job) {
    if (!job || typeof job.key !== 'string' || !job.key || !job.iterator?.next) {
      throw new TypeError('Incremental build jobs need a key and iterator');
    }
    this.cancel(job.key);
    this.#jobs.set(job.key, job);
    this.#order.push(job.key);
  }

  cancel(key) {
    const job = this.#jobs.get(key);
    if (!job) return false;
    this.#jobs.delete(key);
    this.#order = this.#order.filter(queuedKey => queuedKey !== key);
    this.#dispose(job);
    return true;
  }

  #dispose(job) {
    try { job.iterator.return?.(); }
    finally { job.dispose?.(); }
  }

  clear() {
    for (const key of this.#jobs.keys()) this.cancel(key);
    this.#order = [];
  }

  processFrame(frameId, maxSteps, isCurrent = () => true, { budgetMs = Infinity, clock = () => performance.now() } = {}) {
    if (!Number.isSafeInteger(frameId) || frameId < 0) throw new RangeError('Frame ID must be a non-negative safe integer');
    if (!Number.isInteger(maxSteps) || maxSteps < 0) throw new RangeError('Step limit must be a non-negative integer');
    if (!(budgetMs >= 0) || Number.isNaN(budgetMs)) throw new RangeError('Time budget must be non-negative');
    if (typeof clock !== 'function') throw new TypeError('Clock must be a function');
    if (frameId === this.#lastFrameId || maxSteps === 0) return { steps: [], completed: [] };
    this.#lastFrameId = frameId;
    const steps = [], completed = [];
    const frameStartedAt = clock();
    let scanned = 0;
    while (this.#order.length && steps.length < maxSteps && scanned < this.#order.length + maxSteps
      && (steps.length === 0 || clock() - frameStartedAt < budgetMs)) {
      const key = this.#order.shift();
      scanned++;
      const job = this.#jobs.get(key);
      if (!job) continue;
      if (!isCurrent(job)) { this.cancel(key); continue; }
      let result;
      const startedAt = clock();
      try { result = job.iterator.next(); }
      catch (error) {
        this.#jobs.delete(key);
        this.#dispose(job);
        throw error;
      }
      let commitDurationMs = 0;
      if (result.done) {
        this.#jobs.delete(key);
        completed.push(job);
        const commitStartedAt = clock();
        try { job.commit?.(job); }
        catch (error) {
          this.#dispose(job);
          throw error;
        }
        commitDurationMs = clock() - commitStartedAt;
      } else this.#order.push(key);
      steps.push({ job, value: result.value, phase: result.done ? 'finalize' : result.value?.phase, durationMs: clock() - startedAt, commitDurationMs });
    }
    return { steps, completed };
  }
}
