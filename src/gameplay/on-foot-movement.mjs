export const ON_FOOT_SPEEDS = Object.freeze({
  walk: 4,
  run: 6.5,
  sprint: 9,
});

export function getOnFootSpeed({ hasInput, running = false, sprinting = false }) {
  if (!hasInput) return 0;
  if (sprinting) return ON_FOOT_SPEEDS.sprint;
  if (running) return ON_FOOT_SPEEDS.run;
  return ON_FOOT_SPEEDS.walk;
}
