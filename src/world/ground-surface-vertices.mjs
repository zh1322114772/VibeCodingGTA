/** Set each X/Z vertex to sampled rendered ground plus a small visible lift. */
export function groundSurfaceVertexPositions(positions, heightAt, lift = 0.03) {
  if (!ArrayBuffer.isView(positions) || positions.length % 3 !== 0
      || typeof heightAt !== 'function' || !Number.isFinite(lift)) {
    throw new TypeError('Grounded surfaces need a packed position buffer, height sampler, and finite lift');
  }
  for (let index = 0; index < positions.length; index += 3) {
    const x = positions[index], z = positions[index + 2], ground = heightAt(x, z);
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(ground)) {
      throw new RangeError('Grounded surface coordinates and sampled elevations must be finite');
    }
    positions[index + 1] = ground + lift;
  }
  return positions;
}
