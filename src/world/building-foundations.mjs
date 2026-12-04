const DEFAULTS = Object.freeze({
  margin: 0.3,
  maxSegmentLength: 3,
  minimumWallHeight: 0.42,
  entryClearWidth: 2.8,
});

function parcelPoint(parcel, localX, localZ) {
  const cosine = Math.cos(parcel.rotation ?? 0);
  const sine = Math.sin(parcel.rotation ?? 0);
  return {
    x: parcel.x + cosine * localX + sine * localZ,
    z: parcel.z - sine * localX + cosine * localZ,
  };
}

/**
 * Describe short retaining foundation faces where a flat building pad meets
 * sloped rendered ground. Coordinates and sampled heights are scene-local.
 */
export function createBuildingFoundationSegments(parcel, sampleGround, options = {}) {
  if (!parcel || typeof sampleGround !== 'function'
      || ![parcel.x, parcel.z, parcel.width, parcel.depth, parcel.y].every(Number.isFinite)
      || parcel.width <= 0 || parcel.depth <= 0) return Object.freeze([]);

  const settings = { ...DEFAULTS, ...options };
  const halfWidth = parcel.width / 2 + settings.margin;
  const halfDepth = parcel.depth / 2 + settings.margin;
  const edges = [
    { from: [-halfWidth, -halfDepth], to: [halfWidth, -halfDepth], front: false },
    { from: [halfWidth, -halfDepth], to: [halfWidth, halfDepth], front: false },
    { from: [halfWidth, halfDepth], to: [-halfWidth, halfDepth], front: true },
    { from: [-halfWidth, halfDepth], to: [-halfWidth, -halfDepth], front: false },
  ];
  const segments = [];

  for (const edge of edges) {
    const [startX, startZ] = edge.from;
    const [endX, endZ] = edge.to;
    const length = Math.hypot(endX - startX, endZ - startZ);
    const steps = Math.max(1, Math.ceil(length / settings.maxSegmentLength));
    let previous = null;

    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const localX = startX + (endX - startX) * t;
      const localZ = startZ + (endZ - startZ) * t;
      const point = parcelPoint(parcel, localX, localZ);
      const sample = sampleGround(point.x, point.z);
      const current = { ...point, groundY: Number.isFinite(sample) ? sample : parcel.y, localX, localZ };

      if (previous) {
        const isEntryOpening = edge.front
          && Math.abs((previous.localX + current.localX) / 2) < settings.entryClearWidth / 2;
        const largestRise = Math.max(
          Math.abs(previous.groundY - parcel.y),
          Math.abs(current.groundY - parcel.y),
        );
        if (!isEntryOpening && largestRise >= settings.minimumWallHeight) {
          segments.push(Object.freeze({
            a: Object.freeze({ x: previous.x, z: previous.z, groundY: previous.groundY }),
            b: Object.freeze({ x: current.x, z: current.z, groundY: current.groundY }),
            padY: parcel.y,
          }));
        }
      }
      previous = current;
    }
  }

  return Object.freeze(segments);
}
