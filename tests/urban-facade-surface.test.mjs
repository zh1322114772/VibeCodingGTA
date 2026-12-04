import test from 'node:test';
import assert from 'node:assert/strict';
import { createUrbanFacadeTexture, urbanFacadeSurfaceStyle } from '../src/world/urban-facade-surface.mjs';

const KITS = ['office-tower', 'art-deco', 'midrise-commercial', 'apartment'];

test('urban building kits receive distinct surface families and stable material response', () => {
  const finishes = new Set();
  for (const kit of KITS) {
    const style = urbanFacadeSurfaceStyle(kit);
    assert.ok(style, `${kit} must have a facade surface`);
    assert.ok(style.roughness >= 0 && style.roughness <= 1);
    assert.ok(style.metalness >= 0 && style.metalness <= 1);
    assert.ok(style.bumpScale > 0);
    finishes.add(style.finish);
    assert.deepEqual(style, urbanFacadeSurfaceStyle(kit));
  }
  assert.equal(finishes.size, KITS.length);
  assert.equal(urbanFacadeSurfaceStyle('detached-house'), null);
});

test('each urban kit has four deterministic, visibly structured surface variants', () => {
  for (const kit of KITS) {
    const variants = [0, 1, 2, 3].map(variant => urbanFacadeSurfaceStyle(kit, variant));
    assert.equal(new Set(variants.map(style => JSON.stringify(style))).size, 4, `${kit} variants must differ`);
    assert.ok(variants.every(style => style.finish === variants[0].finish), `${kit} keeps its material family`);
    assert.deepEqual(urbanFacadeSurfaceStyle(kit), variants[0], 'omitted variant remains variant 0');
  }
});

test('urban facade variants reject non-integer and out-of-range indices', () => {
  for (const variant of [-1, 4, 1.5, NaN]) {
    assert.throws(() => urbanFacadeSurfaceStyle('office-tower', variant), RangeError);
  }
});

test('horizontal apartment relief has continuous courses without partial vertical marks', () => {
  const previousDocument = globalThis.document;
  const rectsByVariant = new Map();
  try {
    globalThis.document = {
      createElement() {
        const rects = [];
        const context = {
          fillRect: (...rect) => rects.push(rect),
          createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
          putImageData() {},
        };
        rectsByVariant.set(currentVariant, rects);
        return { width: 0, height: 0, getContext: () => context };
      },
    };

    let currentVariant = 1;
    createUrbanFacadeTexture({
      CanvasTexture: class { constructor(canvas) { this.canvas = canvas; } },
      SRGBColorSpace: 'srgb',
      ClampToEdgeWrapping: 'clamp',
    }, 'apartment', currentVariant);
    currentVariant = 3;
    createUrbanFacadeTexture({
      CanvasTexture: class { constructor(canvas) { this.canvas = canvas; } },
      SRGBColorSpace: 'srgb',
      ClampToEdgeWrapping: 'clamp',
    }, 'apartment', currentVariant);

    for (const variant of [1, 3]) {
      const rects = rectsByVariant.get(variant);
      assert.ok(rects.some(([, , width, height]) => width === 512 && height === 1.2), 'horizontal course shadow spans the tile');
      assert.ok(rects.every(([, , width, height]) => width !== 1 || height <= 1), 'horizontal relief has no vertical marks');
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
