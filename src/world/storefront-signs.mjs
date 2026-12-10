export const STOREFRONT_SIGN_LABELS = Object.freeze([
  'THE BLUE NOTE', 'SUNSET DINER', 'NOVA HOTEL', 'PALM ROOM',
  'ORCHID CLUB', 'STARLIGHT', 'CAMEO THEATRE', 'MOONLIT CAFE',
  'GOLDEN HOUR', 'OCEAN MARKET', 'NEON PALACE', 'VISTA MOTEL',
  'VELVET LOUNGE', 'MERCURY BAR', 'SILVER SCREEN', 'CORAL KITCHEN',
  'MIDNIGHT CLUB', 'BAY STREET', 'MARINA GRILL', 'BLUE PALM',
  'NIGHT OWL', 'LUNA SOCIAL', 'ROYAL ARCADE', 'SUNBEAM CAFE',
  'ELECTRIC ROOM', 'THE MARQUEE', 'COASTLINE', 'GARDEN HOTEL',
  'PALM COURT', 'NORTH STAR', 'TIDELINE', 'CITRUS HOUSE',
]);

const SIGN_BACKINGS = Object.freeze(['#183d42', '#4d2639', '#263a58', '#6a3b20', '#354b35']);
const ATLAS_COLUMNS = 8;
const ATLAS_ROWS = 4;

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createStorefrontSign(parcel) {
  if (!parcel || !['art-deco', 'midrise-commercial'].includes(parcel.kit)) return null;
  const { id, x, z, y = 0, width, depth, rotation = 0 } = parcel;
  if (typeof id !== 'string' || !id || ![x, z, y, width, depth, rotation].every(Number.isFinite)
    || width <= 0 || depth <= 0) {
    throw new RangeError('Storefront signs need a stable id and finite parcel dimensions');
  }

  const hash = stableHash(`${id}:${parcel.palette ?? 0}`);
  return Object.freeze({
    labelIndex: hash % STOREFRONT_SIGN_LABELS.length,
    backingIndex: Math.floor(hash / STOREFRONT_SIGN_LABELS.length) % SIGN_BACKINGS.length,
    backingColor: SIGN_BACKINGS[Math.floor(hash / STOREFRONT_SIGN_LABELS.length) % SIGN_BACKINGS.length],
    width: Math.min(5.8, width * .29),
    height: .76,
    localY: 3.72,
    localZ: depth / 2 + .33,
    center: Object.freeze([x, y, z]),
    rotation,
  });
}

export function* buildStorefrontSignGeometryDataIncrementally(signs, { batchSize = 16 } = {}) {
  if (!Array.isArray(signs)) throw new TypeError('Storefront signs must be an array');
  if (!Number.isSafeInteger(batchSize) || batchSize <= 0) {
    throw new RangeError('Storefront sign geometry batch size must be a positive safe integer');
  }
  const positions = [], uvs = [], indices = [];
  for (let signIndex = 0; signIndex < signs.length; signIndex += 1) {
    const { parcel, sign } = signs[signIndex];
    if (!parcel || !sign || !Number.isInteger(sign.labelIndex)
      || sign.labelIndex < 0 || sign.labelIndex >= STOREFRONT_SIGN_LABELS.length) {
      throw new RangeError('Storefront sign placement is invalid');
    }
    const { x, y = 0, z, rotation = 0, depth } = parcel;
    if (![x, y, z, rotation, depth, sign.width, sign.height, sign.localY, sign.localZ].every(Number.isFinite)) {
      throw new RangeError('Storefront sign geometry needs finite transforms and dimensions');
    }

    const cosine = Math.cos(rotation), sine = Math.sin(rotation);
    const base = positions.length / 3;
    const [centerX, , centerZ] = sign.center;
    const row = Math.floor(sign.labelIndex / ATLAS_COLUMNS);
    const column = sign.labelIndex % ATLAS_COLUMNS;
    const u0 = column / ATLAS_COLUMNS, u1 = (column + 1) / ATLAS_COLUMNS;
    const v1 = 1 - row / ATLAS_ROWS, v0 = 1 - (row + 1) / ATLAS_ROWS;
    for (const [localX, vertical, u, v] of [
      [-sign.width / 2, -sign.height / 2, u0, v0],
      [sign.width / 2, -sign.height / 2, u1, v0],
      [sign.width / 2, sign.height / 2, u1, v1],
      [-sign.width / 2, sign.height / 2, u0, v1],
    ]) {
      const localZ = depth / 2 + .48;
      positions.push(centerX + cosine * localX + sine * localZ,
        y + sign.localY + vertical,
        centerZ - sine * localX + cosine * localZ);
      uvs.push(u, v);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);

    const completed = signIndex + 1;
    if (completed % batchSize === 0) yield { completed, total: signs.length, batchSize };
  }
  if (signs.length % batchSize !== 0 && signs.length > 0) {
    yield { completed: signs.length, total: signs.length, batchSize };
  }
  return Object.freeze({ positions, uvs, indices });
}

export function buildStorefrontSignGeometryData(signs) {
  const builder = buildStorefrontSignGeometryDataIncrementally(signs);
  let step;
  do { step = builder.next(); } while (!step.done);
  return step.value;
}

export function createStorefrontSignAtlas(context, cellSize = 256) {
  if (!context || typeof context.fillRect !== 'function' || typeof context.fillText !== 'function') {
    throw new TypeError('A 2D canvas context is required for the storefront atlas');
  }
  if (!Number.isFinite(cellSize) || cellSize < 64) throw new RangeError('Sign atlas tiles must be at least 64 pixels');

  context.canvas.width = ATLAS_COLUMNS * cellSize;
  context.canvas.height = ATLAS_ROWS * cellSize;
  const borderColors = ['#d4ad68', '#c7c7ba', '#e0b778', '#c5a8a2', '#c7d7c4'];
  STOREFRONT_SIGN_LABELS.forEach((label, index) => {
    const x = (index % ATLAS_COLUMNS) * cellSize;
    const y = Math.floor(index / ATLAS_COLUMNS) * cellSize;
    const inset = Math.round(cellSize * .075);
    context.fillStyle = '#10272a';
    context.fillRect(x, y, cellSize, cellSize);
    context.fillStyle = SIGN_BACKINGS[index % SIGN_BACKINGS.length];
    context.fillRect(x + inset, y + inset, cellSize - inset * 2, cellSize - inset * 2);
    context.strokeStyle = borderColors[index % borderColors.length];
    context.lineWidth = Math.max(2, Math.round(cellSize * .018));
    context.strokeRect(x + inset * 1.6, y + inset * 1.6, cellSize - inset * 3.2, cellSize - inset * 3.2);
    let fontSize = Math.round(cellSize * .17);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    do {
      context.font = `700 ${fontSize}px Arial, sans-serif`;
      if (context.measureText(label).width <= cellSize - inset * 3.8) break;
      fontSize -= 2;
    } while (fontSize > 16);
    context.fillStyle = '#f4e6c4';
    context.fillText(label, x + cellSize / 2, y + cellSize * .5, cellSize - inset * 3.8);
    context.fillStyle = borderColors[index % borderColors.length];
    context.fillRect(x + cellSize * .36, y + cellSize * .69, cellSize * .28, Math.max(2, cellSize * .014));
  });
  return context.canvas;
}
