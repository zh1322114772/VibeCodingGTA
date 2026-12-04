const SURFACES = Object.freeze({
  'office-tower': Object.freeze({ finish: 'curtain-wall', roughness: .38, metalness: .18, bumpScale: .018,
    variants: Object.freeze([{ columns: 16, floors: 16 }, { columns: 14, floors: 12 }, { columns: 18, floors: 14 }, { columns: 20, floors: 20 }]) }),
  'art-deco': Object.freeze({ finish: 'limestone-block', roughness: .84, metalness: .02, bumpScale: .028,
    variants: Object.freeze([{ courseHeight: 40, blockWidth: 96 }, { courseHeight: 32, blockWidth: 72 }, { courseHeight: 48, blockWidth: 120 }, { courseHeight: 56, blockWidth: 80 }]) }),
  'midrise-commercial': Object.freeze({ finish: 'running-bond-brick', roughness: .94, metalness: .01, bumpScale: .04,
    variants: Object.freeze([{ brickWidth: 48, courseHeight: 20 }, { brickWidth: 36, courseHeight: 16 }, { brickWidth: 60, courseHeight: 24 }, { brickWidth: 40, courseHeight: 28 }]) }),
  apartment: Object.freeze({ finish: 'stucco-panel', roughness: .91, metalness: .015, bumpScale: .035,
    variants: Object.freeze([{ columns: 8, rows: 10, relief: 'balanced' }, { columns: 6, rows: 8, relief: 'horizontal' }, { columns: 10, rows: 12, relief: 'vertical' }, { columns: 5, rows: 14, relief: 'horizontal' }]) }),
});

function hash(x, y) {
  let value = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return (value ^ (value >>> 16)) >>> 0;
}

export function urbanFacadeSurfaceStyle(kit, variant = 0) {
  if (!Number.isInteger(variant) || variant < 0 || variant > 3) {
    throw new RangeError(`Urban facade variant must be an integer from 0 to 3: ${variant}`);
  }
  const surface = SURFACES[kit];
  if (!surface) return null;
  const { variants, ...base } = surface;
  return Object.freeze({ ...base, variant, ...variants[variant] });
}

/** Build a tile sized, neutral facade map; the per-parcel material tint supplies district color. */
export function createUrbanFacadeTexture(THREE, kit, variant = 0) {
  const style = urbanFacadeSurfaceStyle(kit, variant);
  if (!style) throw new RangeError(`Unsupported urban facade kit: ${kit}`);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Urban facade textures need a 2D canvas context');

  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const grain = ((hash(x >> 2, y >> 2) % 15) - 7) + ((hash(x, y) % 7) - 3);
    const shade = Math.max(0, Math.min(255, 235 + grain));
    const pixel = (y * size + x) * 4;
    image.data[pixel] = shade;
    image.data[pixel + 1] = shade;
    image.data[pixel + 2] = shade;
    image.data[pixel + 3] = 255;
  }
  context.putImageData(image, 0, 0);

  if (style.finish === 'curtain-wall') {
    const { columns, floors } = style;
    for (let column = 0; column < columns; column += 1) {
      const left = Math.round(column * size / columns);
      const width = Math.ceil(size / columns);
      context.fillStyle = column % 2 ? 'rgba(255,255,255,.035)' : 'rgba(28,43,49,.025)';
      context.fillRect(left, 0, width, size);
      context.fillStyle = 'rgba(36,48,53,.22)';
      context.fillRect(left, 0, 1.4, size);
    }
    for (let floor = 0; floor <= floors; floor += 1) {
      const y = Math.round(floor * size / floors);
      context.fillStyle = 'rgba(35,45,48,.28)';
      context.fillRect(0, y, size, 1.6);
      context.fillStyle = 'rgba(255,255,255,.16)';
      context.fillRect(0, y + 2, size, 1);
    }
  } else if (style.finish === 'limestone-block') {
    const { courseHeight, blockWidth } = style;
    for (let row = 0; row <= size / courseHeight; row += 1) {
      const y = row * courseHeight;
      context.fillStyle = 'rgba(64,55,47,.18)';
      context.fillRect(0, y, size, 1.5);
      const offset = row % 2 ? blockWidth / 2 : 0;
      for (let x = -blockWidth + offset; x <= size; x += blockWidth) {
        context.fillStyle = 'rgba(70,60,50,.13)';
        context.fillRect(x, y, 1.2, courseHeight);
        context.fillStyle = 'rgba(255,255,255,.14)';
        context.fillRect(x + 2, y + 2, 1, courseHeight - 4);
      }
    }
  } else if (style.finish === 'running-bond-brick') {
    const { brickWidth, courseHeight } = style;
    for (let row = 0; row <= size / courseHeight; row += 1) {
      const y = row * courseHeight;
      context.fillStyle = 'rgba(67,48,39,.22)';
      context.fillRect(0, y, size, 1.4);
      const offset = row % 2 ? brickWidth / 2 : 0;
      for (let x = -brickWidth + offset; x <= size; x += brickWidth) {
        context.fillStyle = 'rgba(65,48,40,.2)';
        context.fillRect(x, y, 1.2, courseHeight);
        context.fillStyle = 'rgba(255,255,255,.12)';
        context.fillRect(x + 2, y + 2, brickWidth - 4, 1);
      }
    }
  } else {
    const { columns, rows, relief } = style;
    for (let row = 1; row < rows; row += 1) {
      const y = Math.round(row * size / rows);
      context.fillStyle = 'rgba(75,70,63,.11)';
      context.fillRect(0, y, size, 1.2);
      context.fillStyle = 'rgba(255,255,255,.17)';
      context.fillRect(0, y + 2, size, 1);
    }
    if (relief !== 'horizontal') {
      const vertical = relief === 'vertical';
      const verticalCount = vertical ? columns * 2 : columns;
      for (let column = 1; column < verticalCount; column += 1) {
        const x = Math.round(column * size / verticalCount);
        context.fillStyle = 'rgba(75,70,63,.08)';
        context.fillRect(x, 0, 1, size);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
