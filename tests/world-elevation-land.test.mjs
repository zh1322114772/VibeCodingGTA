import assert from 'node:assert/strict';
import { isLegacyBay, isWorldLand, WORLD_MANIFEST, worldElevation, worldElevationOnLand } from '../src/world/manifest.mjs';

function previousWorldLand(x, z) {
  const { minX, maxX, minZ, maxZ } = WORLD_MANIFEST.envelope;
  if (!Number.isFinite(x) || !Number.isFinite(z) || x < minX || x > maxX || z < minZ || z > maxZ) return false;
  const legacyOrigin = WORLD_MANIFEST.legacyOrigin;
  const localX = legacyOrigin.localX + (x - legacyOrigin.worldX);
  const localZ = legacyOrigin.localZ + (legacyOrigin.reflectZ ? -(z - legacyOrigin.worldZ) : z - legacyOrigin.worldZ);
  if (isLegacyBay(localX, localZ)) {
    const island = ((localX - 180) / 244) ** 2 + ((localZ + 645) / 184) ** 2 <= 1;
    const pier = localZ >= -278 && localZ <= -143 && localX >= 170 && localX <= 190;
    const causeway = localZ >= -485 && localZ <= -270 && localX >= 165 && localX <= 195;
    const wheelBranch = localZ >= -226 && localZ <= -184 && localX >= 174 && localX <= 226;
    const boatDock = localZ >= -494 && localZ <= -438 && localX >= 191 && localX <= 201;
    const bayPier = localZ >= -300 && localZ <= -256 && localX >= -126 && localX <= -114;
    return island || pier || causeway || wheelBranch || boatDock || bayPier;
  }

  const westCoast = -4520 + 170 * Math.sin(z * 0.0013) + 95 * Math.sin(z * 0.0031 + 1.4);
  const eastBay = 1680 * Math.exp(-(((z - 3400) / 1250) ** 2));
  const eastCoast = 4450 + 110 * Math.sin(z * 0.0011 + 0.6) - eastBay;
  const starfishKey = ((x - 4000) / 760) ** 2 + ((z - 3800) / 620) ** 2 <= 1;
  const lake = ((x + 1400) / 650) ** 2 + ((z + 2000) / 430) ** 2 < 1;
  return (x >= westCoast && x <= eastCoast || starfishKey) && !lake;
}

const landCoordinates = [
  { name: 'legacy city core', x: 1000, z: 1300 },
  { name: 'eastern coast edge', x: 4495, z: 0 },
  { name: 'main mountain peak', x: 120, z: -3500 },
  { name: 'Starfish Key', x: 4000, z: 3800 },
];

for (const { name, x, z } of landCoordinates) {
  assert.equal(isWorldLand(x, z), true, `${name} test coordinate must remain land`);
  assert.equal(worldElevationOnLand(x, z), worldElevation(x, z), `${name} elevation differs`);
}

assert.equal(worldElevation(5000, 0), 0, 'worldElevation must retain its non-land result');

let seed = 0x4c0a57;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 0x1_0000_0000;
};
const boundarySamples = [
  [-5000, -5000], [-5000, 5000], [5000, -5000], [5000, 5000],
  ...[-5000, -2000, -1000, 0, 1000, 2000, 3400, 3800, 5000].flatMap(z => [-5000, -4785, -4520, 2880, 4000, 4760, 5000].map(x => [x, z])),
];
for (const [x, z] of [...boundarySamples, ...Array.from({ length: 30_000 }, () => [random() * 10_000 - 5000, random() * 10_000 - 5000])]) {
  assert.equal(isWorldLand(x, z), previousWorldLand(x, z), `land mask changed at (${x}, ${z})`);
}

console.log('Land-only world elevation matches the checked API on representative land coordinates.');
