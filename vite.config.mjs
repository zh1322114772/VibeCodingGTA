import { createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export default async function config({ command }) {
  if (command !== 'build') return { define: { __CITY_LAYOUT__: 'null' } };
  const load = file => import(pathToFileURL(resolve('src/world', file)).href);
  const { courtyardWorldCenters } = await load('authored-courtyards.mjs');
  const { planUrbanBlockLayout } = await load('urban-block-layout.mjs');
  const layout = await planUrbanBlockLayout({ courtyardCenters: courtyardWorldCenters });
  for (const key of Object.keys(layout.planningMetrics)) {
    if (key.endsWith('Ms')) delete layout.planningMetrics[key];
  }
  layout.planningMetrics.precomputed = true;
  const json = JSON.stringify(layout, (key, value) => {
    if (value instanceof Map || value instanceof Set || ArrayBuffer.isView(value)
        || (typeof value === 'number' && !Number.isFinite(value))) {
      throw new Error('Unsupported city layout field ' + key);
    }
    return value;
  });
  const source = gzipSync(json);
  if (gunzipSync(source).toString() !== json) throw new Error('City layout compression failed');
  const digest = createHash('sha256').update(source).digest('hex').slice(0,16);
  const fileName = 'assets/city-' + digest + '.bin';
  return {
    define: { __CITY_LAYOUT__: JSON.stringify(fileName) },
    plugins: [{
      name: 'city-layout',
      buildStart() { this.emitFile({ type: 'asset', fileName, source }); },
    }],
  };
}
