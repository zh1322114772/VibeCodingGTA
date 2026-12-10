import { urbanBuildingProfile, urbanBuildingVariantForParcel } from './urban-building-massing.mjs';

const FACE_FRAMES = Object.freeze([
  Object.freeze({ x: 0, z: 1, yaw: 0, width: 'width' }),
  Object.freeze({ x: 0, z: -1, yaw: Math.PI, width: 'width' }),
  Object.freeze({ x: 1, z: 0, yaw: Math.PI / 2, width: 'depth' }),
  Object.freeze({ x: -1, z: 0, yaw: -Math.PI / 2, width: 'depth' }),
]);

export function createBuildingFacadePanels(parcel, offset = 0.075) {
  if (parcel.style !== 'artdeco' || parcel.kit !== 'art-deco') return [];
  if (!Number.isFinite(offset) || offset < 0) throw new RangeError('Facade offset must be a non-negative number');

  const cos = Math.cos(parcel.rotation), sin = Math.sin(parcel.rotation);
  const variant = urbanBuildingVariantForParcel(parcel);
  const profile = urbanBuildingProfile(parcel.kit, variant);
  return profile.flatMap(section => FACE_FRAMES.map(face => {
    const sectionWidth = parcel.width * section.width;
    const sectionDepth = parcel.depth * section.depth;
    const localX = face.x * (face.width === 'width' ? 0 : sectionWidth / 2 + offset);
    const localZ = face.z * (face.width === 'width' ? sectionDepth / 2 + offset : 0);
    return Object.freeze({
      x: parcel.x + cos * localX + sin * localZ,
      y: parcel.y + (section.start + section.end) * parcel.height / 2,
      z: parcel.z - sin * localX + cos * localZ,
      yaw: parcel.rotation + face.yaw,
      width: parcel[face.width] * section[face.width],
      height: Math.max(0.1, (section.end - section.start) * parcel.height - 0.26),
    });
  }));
}

export function* buildFacadePanelGeometryDataIncrementally(panels, {
  tileWidth = 8,
  tileHeight = 12,
  batchSize = 16,
} = {}) {
  if (!Array.isArray(panels)) throw new TypeError('Facade panels must be an array');
  if (!Number.isFinite(tileWidth) || tileWidth <= 0 || !Number.isFinite(tileHeight) || tileHeight <= 0) {
    throw new RangeError('Facade texture tile dimensions must be positive');
  }
  if (!Number.isSafeInteger(batchSize) || batchSize <= 0) {
    throw new RangeError('Facade geometry batch size must be a positive safe integer');
  }

  const positions = [], uvs = [], indices = [];
  for (let panelIndex = 0; panelIndex < panels.length; panelIndex += 1) {
    const panel = panels[panelIndex];
    const { x, y, z, yaw, width, height } = panel;
    if (![x, y, z, yaw, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
      throw new RangeError('Facade panel dimensions and transform must be finite and positive');
    }
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const base = positions.length / 3;
    for (const [localX, localY, u, v] of [
      [-width / 2, -height / 2, 0, 0],
      [width / 2, -height / 2, width / tileWidth, 0],
      [width / 2, height / 2, width / tileWidth, height / tileHeight],
      [-width / 2, height / 2, 0, height / tileHeight],
    ]) {
      positions.push(x + cos * localX, y + localY, z - sin * localX);
      uvs.push(u, v);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);

    const completed = panelIndex + 1;
    if (completed % batchSize === 0) yield { completed, total: panels.length, batchSize };
  }
  if (panels.length % batchSize !== 0 && panels.length > 0) {
    yield { completed: panels.length, total: panels.length, batchSize };
  }
  return Object.freeze({ positions, uvs, indices });
}

export function buildFacadePanelGeometryData(panels, tileWidth = 8, tileHeight = 12) {
  const builder = buildFacadePanelGeometryDataIncrementally(panels, { tileWidth, tileHeight });
  let step;
  do { step = builder.next(); } while (!step.done);
  return step.value;
}
