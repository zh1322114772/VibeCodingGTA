export const RAIN_FRUSTUM_RADIUS = 54;

export function updateAnchoredFrustumSphere(sphere, anchor, radius) {
  if (!sphere?.center || typeof sphere.center.set !== 'function') {
    throw new TypeError('A sphere with a mutable center is required');
  }
  if (!anchor || ![anchor.x, anchor.y, anchor.z, radius].every(Number.isFinite) || radius < 0) {
    throw new RangeError('Frustum sphere anchor and radius must be finite and non-negative');
  }

  sphere.center.set(anchor.x, anchor.y, anchor.z);
  sphere.radius = radius;
  return sphere;
}
