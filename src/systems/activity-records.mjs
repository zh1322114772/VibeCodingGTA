import { routes } from './regional-activities.mjs';
import { REGIONS } from '../world/manifest.mjs';
import { marketKey } from './street-life.mjs';

const trials = {footTrial:'Foot', carTrial:'Car', boatTrial:'Boat'};
const kinds = new Set([...routes.keys(), 'coast','streetcar','lighthouse','harbor','boatRun','range','airMail', ...Object.keys(trials)]);
for (const region of REGIONS) kinds.add(marketKey(region.id));
export const knownActivity = kind => kinds.has(kind);

export function cleanActivityRecords(records) {
  const clean = {};
  for (const kind of kinds) {
    const record = records?.[kind];
    if (!Number.isSafeInteger(record?.wins) || record.wins < 1) continue;
    const entry = clean[kind] = {wins:Math.min(99999,record.wins)};
    if (Object.hasOwn(trials,kind) && Number.isFinite(record.best) && record.best > 0 && record.best <= 86400)
      entry.best = record.best;
  }
  return clean;
}

export function recordFinish(records, {kind, elapsedSeconds}) {
  if (!knownActivity(kind)) return '';
  const record = records[kind] ??= {wins:0};
  record.wins = Math.min(99999,record.wins + 1);
  if (Object.hasOwn(trials,kind) && Number.isFinite(elapsedSeconds) && elapsedSeconds > 0
      && elapsedSeconds <= 86400 && elapsedSeconds < (record.best ?? Infinity)) {
    record.best = elapsedSeconds;
    return 'Personal best · ' + elapsedSeconds.toFixed(1) + ' s';
  }
  return record.wins === 1 ? 'First finish' : 'Finish ' + record.wins;
}

export function activitySummary(records) {
  const completed = [...routes.keys()].filter(kind => records[kind]).length;
  const bests = Object.entries(trials).flatMap(([kind,label]) =>
    records[kind]?.best ? [label + ' ' + records[kind].best.toFixed(1) + ' s'] : []);
  const visits=REGIONS.filter(region=>records[marketKey(region.id)]).length;
  if(visits)bests.push(visits+'/'+REGIONS.length+' market favours');
  return [completed + '/' + routes.size + ' regional routes complete', ...bests].join(' · ');
}
