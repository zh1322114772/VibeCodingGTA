/** Build a stable face-ID index for feature IDs shaped as `${faceId}:...`. */
export function indexUrbanFeaturesByFace(features) {
  if (!Array.isArray(features)) throw new TypeError('Urban features must be an array');
  const byFace = new Map();
  for (const feature of features) {
    const separator = typeof feature?.id === 'string' ? feature.id.indexOf(':') : -1;
    if (separator <= 0) continue;
    const faceId = feature.id.slice(0, separator);
    let faceFeatures = byFace.get(faceId);
    if (!faceFeatures) byFace.set(faceId, faceFeatures = []);
    faceFeatures.push(feature);
  }
  return byFace;
}

/** Append generated features without changing the order already in the index. */
export function appendUrbanFeaturesForFace(index, faceId, features) {
  if (!(index instanceof Map)) throw new TypeError('Urban face index must be a Map');
  if (typeof faceId !== 'string' || !faceId) throw new TypeError('Urban face ID must be a non-empty string');
  if (!Array.isArray(features)) throw new TypeError('Urban features must be an array');
  let faceFeatures = index.get(faceId);
  if (!faceFeatures) index.set(faceId, faceFeatures = []);
  faceFeatures.push(...features);
  return faceFeatures;
}
