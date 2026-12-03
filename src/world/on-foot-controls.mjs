export function cameraRelativeFootMovement(cameraYaw, input = {}) {
  const forward = Number(Boolean(input.forward)) - Number(Boolean(input.back));
  const right = Number(Boolean(input.right)) - Number(Boolean(input.left));
  const sin = Math.sin(cameraYaw);
  const cos = Math.cos(cameraYaw);
  return {
    x: sin * forward + cos * right,
    z: cos * forward - sin * right,
  };
}
