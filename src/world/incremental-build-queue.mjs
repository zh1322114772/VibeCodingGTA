/**
 * Frame-budgeted queue for resumable iterators. Each examined job consumes a
 * work slot, including stale jobs that are cancelled before their next step.
 */
export class IncrementalBuildQueue {
  #jobs = new Map();
  #head = null;
  #tail = null;
  #lastFrameId = null;

  get size() { return this.#jobs.size; }

  #append(node) {
    node.previous = this.#tail;
    node.next = null;
    if (this.#tail) this.#tail.next = node;
    else this.#head = node;
    this.#tail = node;
    node.queued = true;
  }

  #unlink(node) {
    if (!node.queued) return;
    if (node.previous) node.previous.next = node.next;
    else this.#head = node.next;
    if (node.next) node.next.previous = node.previous;
    else this.#tail = node.previous;
    node.previous = null;
    node.next = null;
    node.queued = false;
  }

  #dispose(job) {
    try { job.iterator.return?.(); }
    finally { job.dispose?.(); }
  }

  enqueue(job) {
    if (!job || typeof job.key !== 'string' || !job.key || !job.iterator?.next) {
      throw new TypeError('Incremental build jobs need a key and iterator');
    }
    this.cancel(job.key);
    const node = { key: job.key, job, previous: null, next: null, queued: false };
    this.#jobs.set(job.key, node);
    this.#append(node);
  }

  cancel(key) {
    const node = this.#jobs.get(key);
    if (!node) return false;
    this.#jobs.delete(key);
    this.#unlink(node);
    this.#dispose(node.job);
    return true;
  }

  clear() {
    for (const key of [...this.#jobs.keys()]) this.cancel(key);
  }

  processFrame(frameId, maxSteps, isCurrent = () => true, { budgetMs = Infinity, clock = () => performance.now() } = {}) {
    if (!Number.isSafeInteger(frameId) || frameId < 0) throw new RangeError('Frame ID must be a non-negative safe integer');
    if (!Number.isInteger(maxSteps) || maxSteps < 0) throw new RangeError('Step limit must be a non-negative integer');
    if (!(budgetMs >= 0) || Number.isNaN(budgetMs)) throw new RangeError('Time budget must be non-negative');
    if (typeof clock !== 'function') throw new TypeError('Clock must be a function');
    if (frameId === this.#lastFrameId || maxSteps === 0) return { steps: [], completed: [], examined: 0, cancelled: 0 };
    this.#lastFrameId = frameId;
    const steps = [], completed = [];
    const frameStartedAt = clock();
    let examined = 0, cancelled = 0;

    while (this.#head && examined < maxSteps
      && (examined === 0 || clock() - frameStartedAt < budgetMs)) {
      const node = this.#head;
      this.#unlink(node);
      examined++;
      const { key, job } = node;
      if (this.#jobs.get(key) !== node) continue;
      let current;
      try { current = isCurrent(job); }
      catch (error) {
        if (this.#jobs.get(key) === node) {
          this.#jobs.delete(key);
          this.#dispose(job);
        }
        throw error;
      }
      if (this.#jobs.get(key) !== node) continue;
      if (!current) {
        this.#jobs.delete(key);
        this.#dispose(job);
        cancelled++;
        continue;
      }

      let result;
      const startedAt = clock();
      try { result = job.iterator.next(); }
      catch (error) {
        if (this.#jobs.get(key) === node) {
          this.#jobs.delete(key);
          this.#dispose(job);
        }
        throw error;
      }
      if (this.#jobs.get(key) !== node) {
        steps.push({ job, value: result.value, phase: result.done ? 'finalize' : result.value?.phase, durationMs: clock() - startedAt, commitDurationMs: 0 });
        continue;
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
      } else if (this.#jobs.get(key) === node) this.#append(node);

      steps.push({ job, value: result.value, phase: result.done ? 'finalize' : result.value?.phase, durationMs: clock() - startedAt, commitDurationMs });
    }
    return { steps, completed, examined, cancelled };
  }
}
