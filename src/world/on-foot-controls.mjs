export function cameraRelativeFootMovement(cameraYaw, input = {}) {
  const forward = Number(Boolean(input.forward)) - Number(Boolean(input.back));
  const right = Number(Boolean(input.right)) - Number(Boolean(input.left));
  const sin = Math.sin(cameraYaw);
  const cos = Math.cos(cameraYaw);
  return {
    // With the camera looking along (sin(yaw), cos(yaw)), screen-right is
    // (cos(yaw), -sin(yaw)); left input must use its negative.
    x: sin * forward + cos * right,
    z: cos * forward - sin * right,
  };
}
