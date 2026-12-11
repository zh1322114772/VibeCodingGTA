/** Requeue full-detail courtyard stages that were cancelled before they committed. */
export function retryMissingCourtyardBuilds(groups, queueBuild) {
  if (!groups || typeof groups[Symbol.iterator] !== 'function') {
    throw new TypeError('Expected an iterable of chunk groups');
  }
  if (typeof queueBuild !== 'function') throw new TypeError('Expected a courtyard build callback');

  let queued = 0;
  for (const group of groups) {
    const state = group?.userData;
    if (!state || state.lodLevel !== 'full' || state.fullDetailRequested !== true
      || state.courtyardBuilt === true || state.courtyardBuildTarget === 'full') continue;
    queueBuild(group);
    queued += 1;
  }
  return queued;
}
