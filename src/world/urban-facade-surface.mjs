const SURFACES = Object.freeze({
  'office-tower': Object.freeze({ finish: 'curtain-wall', roughness: .38, metalness: .18, bumpScale: .018,
    variants: Object.freeze([
      { columns: 16, floors: 16, reveal: .19, spandrelEvery: 4, spandrel: .16 },
      { columns: 14, floors: 12, reveal: .16, spandrelEvery: 3, spandrel: .13 },
      { columns: 18, floors: 14, reveal: .22, spandrelEvery: 5, spandrel: .17 },
      { columns: 20, floors: 20, reveal: .18, spandrelEvery: 4, spandrel: .2 },
    ]) }),
  'art-deco': Object.freeze({ finish: 'limestone-block', roughness: .84, metalness: .02, bumpScale: .028,
    variants: Object.freeze([
      { courseHeight: 40, blockWidth: 96, joint: .18, stoneShade: .045 },
      { courseHeight: 32, blockWidth: 72, joint: .15, stoneShade: .06 },
      { courseHeight: 48, blockWidth: 120, joint: .2, stoneShade: .035 },
      { courseHeight: 56, blockWidth: 80, joint: .17, stoneShade: .052 },
    ]) }),
  'midrise-commercial': Object.freeze({ finish: 'running-bond-brick', roughness: .94, metalness: .01, bumpScale: .04,
    variants: Object.freeze([
      { brickWidth: 48, courseHeight: 20, mortar: .22, headerEvery: 5 },
      { brickWidth: 36, courseHeight: 16, mortar: .19, headerEvery: 6 },
      { brickWidth: 60, courseHeight: 24, mortar: .24, headerEvery: 4 },
      { brickWidth: 40, courseHeight: 28, mortar: .2, headerEvery: 5 },
    ]) }),
  apartment: Object.freeze({ finish: 'stucco-panel', roughness: .91, metalness: .015, bumpScale: .035,
    variants: Object.freeze([
      { columns: 8, rows: 10, relief: 'balanced', reveal: .11, spandrelEvery: 3 },
      { columns: 6, rows: 8, relief: 'horizontal', reveal: .09, spandrelEvery: 4 },
      { columns: 10, rows: 12, relief: 'vertical', reveal: .13, spandrelEvery: 3 },
      { columns: 5, rows: 14, relief: 'horizontal', reveal: .1, spandrelEvery: 5 },
    ]) }),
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
    const { columns, floors, reveal, spandrelEvery, spandrel } = style;
    for (let column = 0; column < columns; column += 1) {
      const left = Math.round(column * size / columns);
      const width = Math.ceil(size / columns);
      context.fillStyle = column % 2 ? 'rgba(255,255,255,.035)' : 'rgba(28,43,49,.025)';
      context.fillRect(left, 0, width, size);
      context.fillStyle = `rgba(26,43,50,${reveal})`;
      context.fillRect(left, 0, 1.4, size);
      const paneLeft = left + 2;
      context.fillStyle = 'rgba(119,153,163,.055)';
      context.fillRect(paneLeft, 3, Math.max(1, width - 4), size - 6);
    }
    for (let floor = 0; floor <= floors; floor += 1) {
      const y = Math.round(floor * size / floors);
      const spandrelBand = floor > 0 && floor % spandrelEvery === 0;
      context.fillStyle = `rgba(35,45,48,${spandrelBand ? spandrel : .28})`;
      context.fillRect(0, y, size, spandrelBand ? 3 : 1.6);
      context.fillStyle = 'rgba(255,255,255,.16)';
      context.fillRect(0, y + 2, size, 1);
    }
  } else if (style.finish === 'limestone-block') {
    const { courseHeight, blockWidth, joint, stoneShade } = style;
    for (let row = 0; row <= size / courseHeight; row += 1) {
      const y = row * courseHeight;
      context.fillStyle = `rgba(64,55,47,${joint})`;
      context.fillRect(0, y, size, 2);
      const offset = row % 2 ? blockWidth / 2 : 0;
      for (let x = -blockWidth + offset; x <= size; x += blockWidth) {
        context.fillStyle = `rgba(112,96,78,${stoneShade})`;
        context.fillRect(x + 2, y + 2, blockWidth - 4, courseHeight - 4);
        context.fillStyle = `rgba(57,50,43,${joint * .8})`;
        context.fillRect(x, y, 1.5, courseHeight);
        context.fillStyle = 'rgba(255,255,255,.12)';
        context.fillRect(x + 2, y + 2, 1, courseHeight - 4);
      }
    }
  } else if (style.finish === 'running-bond-brick') {
    const { brickWidth, courseHeight, mortar, headerEvery } = style;
    for (let row = 0; row <= size / courseHeight; row += 1) {
      const y = row * courseHeight;
      const headerCourse = row > 0 && row % headerEvery === 0;
      context.fillStyle = `rgba(67,48,39,${headerCourse ? mortar + .04 : mortar})`;
      context.fillRect(0, y, size, headerCourse ? 2.5 : 1.5);
      const offset = row % 2 ? brickWidth / 2 : 0;
      for (let x = -brickWidth + offset; x <= size; x += brickWidth) {
        context.fillStyle = `rgba(72,49,39,${mortar})`;
        context.fillRect(x, y, 1.5, courseHeight);
        context.fillStyle = 'rgba(139,84,60,.045)';
        context.fillRect(x + 2, y + 2, brickWidth - 4, courseHeight - 4);
        context.fillStyle = 'rgba(255,255,255,.1)';
        context.fillRect(x + 2, y + 2, brickWidth - 4, 1);
      }
    }
  } else {
    const { columns, rows, relief, reveal, spandrelEvery } = style;
    for (let row = 1; row < rows; row += 1) {
      const y = Math.round(row * size / rows);
      const spandrelBand = row % spandrelEvery === 0;
      context.fillStyle = `rgba(75,70,63,${spandrelBand ? .16 : .11})`;
      context.fillRect(0, y, size, spandrelBand ? 2 : 1.2);
      context.fillStyle = 'rgba(255,255,255,.17)';
      context.fillRect(0, y + 2, size, 1);
    }
    if (relief !== 'horizontal') {
      const vertical = relief === 'vertical';
      const verticalCount = vertical ? columns * 2 : columns;
      for (let column = 1; column < verticalCount; column += 1) {
        const x = Math.round(column * size / verticalCount);
        context.fillStyle = `rgba(75,70,63,${reveal})`;
        context.fillRect(x, 0, 1.5, size);
        context.fillStyle = 'rgba(255,255,255,.1)';
        context.fillRect(x + 2, 0, 1, size);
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
