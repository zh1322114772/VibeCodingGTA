const METRO_CORES = new Set(['downtown', 'neon-mile', 'port-azure']);

function hashText(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Place benches, trash bins, and fire hydrants along clear urban sidewalks. */
export function generateUrbanStreetFurniture(roads, {
  roadHalfWidth,
  isLand = () => true,
  nearJunction = () => false,
  isClear = () => true,
} = {}) {
  if (!Array.isArray(roads)) throw new TypeError('Roads must be an array');
  if (typeof roadHalfWidth !== 'function') throw new TypeError('Road half-width function is required');
  for (const [name, callback] of [['land test', isLand], ['junction test', nearJunction], ['clearance test', isClear]]) {
    if (typeof callback !== 'function') throw new TypeError(`${name} must be a function`);
  }

  const items = [];
  for (const road of roads) {
    if (road.bridge || !road.sidewalk || !METRO_CORES.has(road.from)) continue;
    const halfWidth = roadHalfWidth(road);
    if (!Number.isFinite(halfWidth) || halfWidth <= 1) throw new RangeError(`Road ${road.id ?? '(unknown)'} has an invalid half-width`);
    const segments = [];
    let length = 0;
    for (let index = 1; index < road.points.length; index += 1) {
      const [ax, az] = road.points[index - 1], [bx, bz] = road.points[index];
      const dx = bx - ax, dz = bz - az, segmentLength = Math.hypot(dx, dz);
      if (segmentLength < 1e-6) continue;
      segments.push({ ax, az, dx, dz, length: segmentLength, start: length });
      length += segmentLength;
    }
    if (length < 100) continue;

    const pointAt = distance => {
      const segment = segments.find(item => distance <= item.start + item.length) ?? segments.at(-1);
      const t = Math.max(0, Math.min(1, (distance - segment.start) / segment.length));
      const nx = -segment.dz / segment.length, nz = segment.dx / segment.length;
      return { x: segment.ax + segment.dx * t, z: segment.az + segment.dz * t, dx: segment.dx / segment.length, dz: segment.dz / segment.length, nx, nz };
    };

    const add = (type, station, preferredSide, offset) => {
      for (const side of [preferredSide, -preferredSide]) {
        for (const shift of [0, -8, 8, -16, 16]) {
          const adjustedStation = station + shift;
          if (adjustedStation < 24 || adjustedStation > length - 24) continue;
          const center = pointAt(adjustedStation);
          if (nearJunction(road, center.x, center.z)) continue;
          const x = center.x + center.nx * offset * side;
          const z = center.z + center.nz * offset * side;
          if (!isLand(x, z) || !isClear(x, z, type, road)) continue;
          items.push(Object.freeze({
            id: `${road.id}-${type}-${Math.round(adjustedStation)}-${side}`,
            type,
            edgeId: road.id,
            station: adjustedStation,
            side,
            x,
            z,
            // Three.js yaw rotates a local +X axis toward positive world Z when
            // the angle is negative, so keep the stored heading render-ready.
            yaw: Math.atan2(-center.dz, center.dx),
          }));
          return;
        }
      }
    };

    const seed = hashText(road.id);
    for (let station = 38 + seed % 17; station < length - 24; station += 62) {
      add('trash-bin', station, (Math.floor(station / 62) + (seed & 1)) % 2 === 0 ? 1 : -1, halfWidth + 1.68);
    }
    for (let station = 58 + (seed >>> 4) % 29; station < length - 24; station += 112) {
      // Keep the hydrant beyond the sidewalk's 2.15 m outer edge so its
      // 0.22 m body does not intrude into the pedestrian clearway.
      add('hydrant', station, (Math.floor(station / 112) + ((seed >>> 1) & 1)) % 2 === 0 ? 1 : -1, halfWidth + 2.4);
    }
    for (let station = 104 + (seed >>> 8) % 37; station < length - 24; station += 168) {
      add('bench', station, (seed >>> 12) & 1 ? 1 : -1, halfWidth + 2.62);
    }
  }

  return Object.freeze(items);
}
