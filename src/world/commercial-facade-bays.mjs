const BAY_WINDOW_KITS = new Set(['midrise-commercial', 'office-tower', 'apartment']);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Select upper-floor commercial windows for projecting bay treatment. */
export function shouldUseCommercialFacadeBay(parcel, faceIndex, floor, windowIndex) {
  if (!parcel || !BAY_WINDOW_KITS.has(parcel.kit)) return false;
  if (typeof parcel.id !== 'string' || !parcel.id || !Number.isInteger(parcel.palette)
    || !Number.isInteger(faceIndex) || faceIndex < 0 || faceIndex > 3
    || !Number.isInteger(floor) || floor < 0
    || !Number.isInteger(windowIndex) || windowIndex < 0) {
    throw new RangeError('Commercial facade bays need a stable parcel and valid window indices');
  }
  if (floor === 0) return false;
  return stableHash(`${parcel.id}:${parcel.palette}:${faceIndex}:${floor}:${windowIndex}:bay`) % 5 === 0;
}
