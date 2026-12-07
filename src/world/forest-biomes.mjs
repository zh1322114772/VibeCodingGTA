export const FOREST_STANDS = Object.freeze([
  Object.freeze({ id: 'pinewood-core', regionId: 'pinewood', minX: 1325, maxX: 2785, minZ: -3475, maxZ: -2030, spacing: 8.9, limit: 14_500, edgePhase: 0.42 }),
  Object.freeze({ id: 'northern-west', regionId: 'northern-range', minX: -420, maxX: 620, minZ: -4050, maxZ: -3120, spacing: 9.2, limit: 6_000, edgePhase: 2.16 }),
  Object.freeze({ id: 'northern-east', regionId: 'northern-range', minX: 560, maxX: 1070, minZ: -3870, maxZ: -3430, spacing: 10.2, limit: 1_500, edgePhase: 1.31 }),
  // Connected lower-slope stands fill the broad western and eastern faces
  // around the alpine core. A treeline cap preserves exposed high ridges;
  // the shared road and parcel masks keep the timber edge legible.
  Object.freeze({ id: 'northern-west-slope', regionId: 'northern-range', minX: -1650, maxX: -500, minZ: -4450, maxZ: -2750, spacing: 9.1, limit: 11_000, maxElevation: 680, edgePhase: 0.78 }),
  Object.freeze({ id: 'northern-east-slope', regionId: 'northern-range', minX: 625, maxX: 1450, minZ: -4200, maxZ: -2650, spacing: 9.1, limit: 8_000, maxElevation: 660, edgePhase: 2.72 }),
  Object.freeze({ id: 'pinewood-north-connector', regionId: 'pinewood', minX: 920, maxX: 1660, minZ: -4250, maxZ: -2675, spacing: 8.9, limit: 8_500, maxElevation: 730, edgePhase: 1.92 }),
]);

export const FOREST_CLEARINGS = Object.freeze([
  Object.freeze({ x: 2000, z: -2800, rx: 55, rz: 45 }),
  Object.freeze({ x: 100, z: -3400, rx: 115, rz: 90 }),
  Object.freeze({ x: 2200, z: -2450, rx: 65, rz: 70 }),
]);

export function isInsideForestStand(x, z, stand) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !stand) return false;
  if (x > stand.maxX || z > stand.maxZ) return false;

  const centerX = (stand.minX + stand.maxX) * 0.5;
  const centerZ = (stand.minZ + stand.maxZ) * 0.5;
  const radiusX = (stand.maxX - stand.minX) * 0.5;
  const radiusZ = (stand.maxZ - stand.minZ) * 0.5;
  const dx = (x - centerX) / radiusX;
  const dz = (z - centerZ) / radiusZ;
  const angle = Math.atan2(dz, dx);
  const edge = 1
    + 0.05 * Math.sin(angle * 3 + stand.edgePhase)
    + 0.026 * Math.sin(angle * 7 - stand.edgePhase * 0.8)
    + 0.012 * Math.sin(angle * 13 + stand.edgePhase * 1.7);
  return dx * dx + dz * dz <= edge * edge;
}

export function forestStandAt(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)
      || FOREST_CLEARINGS.some(clear => ((x - clear.x) / clear.rx) ** 2 + ((z - clear.z) / clear.rz) ** 2 < 1)) return null;
  return FOREST_STANDS.find(stand => isInsideForestStand(x, z, stand)) ?? null;
}
