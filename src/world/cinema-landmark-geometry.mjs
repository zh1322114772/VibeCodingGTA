const FACES = [
  [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]],
  [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]],
  [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]],
  [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]],
  [[1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1]],
  [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]],
];

/**
 * A single, colored mesh for the streamed Sunset Cinema landmark. Dimensions
 * are normalized to the landmark's authored footprint and height, so the
 * caller can keep its existing bounds, instancing and collision profile.
 */
export function createCinemaLandmarkGeometry(THREE, { skirt = 0 } = {}) {
  if (!THREE?.BufferGeometry || !THREE?.Float32BufferAttribute) {
    throw new TypeError('A Three.js namespace is required');
  }

  const positions = [];
  const colors = [];
  const indices = [];
  const color = hex => new THREE.Color(hex);

  function box(x, y, z, width, height, depth, tint) {
    const hx = width / 2, hy = height / 2, hz = depth / 2;
    for (const face of FACES) {
      const offset = positions.length / 3;
      for (const [sx, sy, sz] of face) {
        positions.push(x + sx * hx, y + sy * hy, z + sz * hz);
        colors.push(tint.r, tint.g, tint.b);
      }
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
    }
  }

  const limestone = color('#bd9a76');
  const paleStone = color('#e3c69c');
  const shadowStone = color('#735b4a');
  const tealGlass = color('#31545a');
  const litGlass = color('#a4a18a');
  const oxblood = color('#673d37');
  const brass = color('#d2a657');

  // Main Art Deco massing and the three readable setbacks at the roofline.
  box(0, .37, 0, .98, .70, .98, limestone);
  box(0, .735, 0, 1.015, .055, 1.015, paleStone);
  box(0, .80, 0, .83, .12, .83, paleStone);
  box(0, .875, 0, .65, .075, .65, limestone);
  box(0, .932, 0, .45, .055, .45, paleStone);
  box(0, .965, 0, .22, .04, .22, brass);

  // Deep base, corner piers and fluted vertical pilasters.
  // Extend only the foundation below grade on sloped lots.
  box(0, .075 - skirt / 2, 0, 1.005, .15 + skirt, 1.005, shadowStone);
  for (const x of [-.465, .465]) {
    for (const z of [-.465, .465]) box(x, .405, z, .055, .58, .055, paleStone);
  }
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i += 1) {
      const t = i * .122;
      box(t, .415, side * .502, .018, .56, .012, paleStone);
      box(side * .502, .415, t, .012, .56, .018, paleStone);
    }
  }

  // Framed, inset windows on every elevation keep the landmark legible from
  // the street approaches while preserving one instanced draw call per chunk.
  for (const level of [.215, .365, .515]) {
    for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
      const offset = i * .122;
      const pane = (i + Math.round(level * 100)) % 3 === 0 ? litGlass : tealGlass;
      for (const side of [-1, 1]) {
        box(offset, level, side * .503, .083, .085, .012, shadowStone);
        box(offset, level, side * .511, .061, .064, .009, pane);
        box(side * .503, level, offset, .012, .085, .083, shadowStone);
        box(side * .511, level, offset, .009, .064, .061, pane);
      }
    }
  }

  // Marquees and entrance canopies on both street-facing ends. The brass
  // border, dark sign field and bulb row read at normal driving distance.
  for (const side of [-1, 1]) {
    box(0, .212, side * .527, .76, .118, .045, brass);
    box(0, .212, side * .553, .72, .096, .012, oxblood);
    for (let i = -8; i <= 8; i += 1) {
      const bulb = i % 4 === 0 ? paleStone : brass;
      box(i * .041, .173, side * .562, .012, .009, .008, bulb);
    }
    // SUNSET in five rows of illuminated brass. Mirror the layout on the rear.
    const letters = [[7,4,7,1,7],[5,5,5,5,7],[17,25,21,19,17],[7,4,7,1,7],[7,4,6,4,7],[7,2,2,2,2]];
    let column = -11.5;
    for (const rows of letters) {
      const columns = rows[0] === 17 ? 5 : 3;
      for (let row = 0; row < 5; row++) {
        for (let i = 0; i < columns; i++) {
          if (rows[row] & (1 << (columns - i - 1))) {
            box(side * (column + i + .5) * .012, .244 - row * .013, side * .561, .012, .013, .004, paleStone);
          }
        }
      }
      column += columns + 1;
    }

    // Keep both glazed entrances below the canopy, at sidewalk level.
    box(0, .148, side * .53, .48, .016, .06, shadowStone);
    box(0, .07, side * .518, .15, .14, .032, brass);
    box(0, .071, side * .535, .128, .126, .008, tealGlass);
    box(0, .07, side * .54, .006, .14, .008, brass);
    for (const x of [-.014,.014]) box(x, .053, side * .543, .003, .034, .005, brass);
  }

  // A projecting vertical blade sign, kept within the landmark footprint.
  box(.365, .34, -.52, .10, .25, .035, oxblood);
  box(.365, .34, -.541, .07, .21, .012, brass);
  for (const y of [.265, .31, .355, .40, .445]) {
    box(.365, y, -.55, .035, .012, .008, paleStone);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
