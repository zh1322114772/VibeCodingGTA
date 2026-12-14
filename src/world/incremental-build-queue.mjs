/**
 * Frame-budgeted queue for resumable iterators. Each examined job consumes a
 * work slot, including stale jobs that are cancelled before their next step.
 * Priority work has a FIFO lane; after four priority steps, queued regular
 * work gets a turn before priority resumes.
 */
export class IncrementalBuildQueue {
  #jobs = new Map();
  #now;
  #latency = { count: 0, totalMs: 0, lastMs: 0, maxMs: 0, slowestKey: null };

  constructor({ now = () => performance.now() } = {}) {
    this.#now = now;
  }

  // Wall time includes time between slices and asynchronous preparation.
  // Keep aggregate values only so completed chunks can be garbage collected.
  get completionLatency() {
    const { count, totalMs, lastMs, maxMs, slowestKey } = this.#latency;
    return { count, totalMs, lastMs, maxMs, slowestKey, meanMs: count ? totalMs / count : 0 };
  }

  #commit(node) {
    node.job.commit?.(node.job);
    const elapsed = this.#now() - node.enqueuedAt;
    const stats = this.#latency;
    stats.count++;
    stats.lastMs = elapsed;
    stats.totalMs += elapsed;
    if (stats.count === 1 || elapsed > stats.maxMs) {
      stats.maxMs = elapsed;
      stats.slowestKey = node.key;
    }
  }
  #completedSinceLastFrame = [];
  #errorsSinceLastFrame = [];
  #head = null;
  #tail = null;
  #priorityHead = null;
  #priorityTail = null;
  #lastFrameId = null;
  #priorityStepsSinceRegular = 0;

  static PRIORITY_BURST_STEPS = 4;

  get size() { return this.#jobs.size; }

  #append(node) {
    const priority = node.priority;
    const tail = priority ? this.#priorityTail : this.#tail;
    node.previous = tail;
    node.next = null;
    if (tail) tail.next = node;
    else if (priority) this.#priorityHead = node;
    else this.#head = node;
    if (priority) this.#priorityTail = node;
    else this.#tail = node;
    node.queued = true;
  }

  #unlink(node) {
    if (!node.queued) return;
    const priority = node.priority;
    if (node.previous) node.previous.next = node.next;
    else if (priority) this.#priorityHead = node.next;
    else this.#head = node.next;
    if (node.next) node.next.previous = node.previous;
    else if (priority) this.#priorityTail = node.previous;
    else this.#tail = node.previous;
    node.previous = null;
    node.next = null;
    node.queued = false;
  }

  #dispose(job) {
    try { job.iterator.return?.(); }
    finally { job.dispose?.(); }
  }

  #finishPrepared(node, isCurrent, prepareError = null) {
    const { key, job } = node;
    if (this.#jobs.get(key) !== node) {
      if (node.cancelled) {
        node.cancelled = false;
        try { this.#dispose(job); }
        catch (error) { this.#errorsSinceLastFrame.push(error); }
      }
      return;
    }
    let current;
    try { current = isCurrent(job); }
    catch (error) {
      this.#jobs.delete(key);
      try { this.#dispose(job); }
      catch (disposeError) { this.#errorsSinceLastFrame.push(disposeError); }
      this.#errorsSinceLastFrame.push(error);
      return;
    }
    if (!current) {
      this.#jobs.delete(key);
      try { this.#dispose(job); }
      catch (error) { this.#errorsSinceLastFrame.push(error); }
      return;
    }

    this.#jobs.delete(key);
    node.preparing = false;
    if (prepareError) job.prepareError = prepareError;
    try {
      this.#commit(node);
      this.#completedSinceLastFrame.push(job);
    } catch (error) {
      try { this.#dispose(job); }
      catch (disposeError) { this.#errorsSinceLastFrame.push(disposeError); }
      this.#errorsSinceLastFrame.push(error);
    }
  }

  enqueue(job, { priority = false } = {}) {
    if (!job || typeof job.key !== 'string' || !job.key || !job.iterator?.next) {
      throw new TypeError('Incremental build jobs need a key and iterator');
    }
    if (typeof priority !== 'boolean') throw new TypeError('Build job priority must be a boolean');
    this.cancel(job.key);
    const node = { key: job.key, job, enqueuedAt: this.#now(), priority, previous: null, next: null, queued: false };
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
    const completed = this.#completedSinceLastFrame.splice(0), errors = this.#errorsSinceLastFrame.splice(0);
    if (frameId === this.#lastFrameId || maxSteps === 0) return { steps: [], completed, errors, examined: 0, cancelled: 0 };
    this.#lastFrameId = frameId;
    const steps = [];
    const frameStartedAt = clock();
    let examined = 0, cancelled = 0;

    while ((this.#head || this.#priorityHead) && examined < maxSteps
      && clock() - frameStartedAt < budgetMs) {
      const hasPriority = Boolean(this.#priorityHead);
      const hasRegular = Boolean(this.#head);
      const takePriority = hasPriority && (!hasRegular
        || this.#priorityStepsSinceRegular < IncrementalBuildQueue.PRIORITY_BURST_STEPS);
      const node = takePriority ? this.#priorityHead : this.#head;
      if (takePriority) this.#priorityStepsSinceRegular++;
      else this.#priorityStepsSinceRegular = 0;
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
        const commitStartedAt = clock();
        let preparation = null;
        try { preparation = job.prepareBeforeCommit?.(job) ?? null; }
        catch (error) { job.prepareError = error; }
        if (preparation && typeof preparation.then === 'function') {
          node.preparing = true;
          Promise.resolve(preparation).then(
            () => this.#finishPrepared(node, isCurrent),
            error => this.#finishPrepared(node, isCurrent, error),
          );
        } else {
          this.#jobs.delete(key);
          completed.push(job);
          try { this.#commit(node); }
          catch (error) {
            this.#dispose(job);
            throw error;
          }
        }
        commitDurationMs = clock() - commitStartedAt;
      } else if (this.#jobs.get(key) === node) this.#append(node);

      steps.push({ job, value: result.value, phase: result.done ? 'finalize' : result.value?.phase, durationMs: clock() - startedAt, commitDurationMs });
    }
    return { steps, completed, errors, examined, cancelled };
  }
}
