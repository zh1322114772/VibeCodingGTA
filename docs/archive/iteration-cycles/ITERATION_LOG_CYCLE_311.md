# Playtest Cycle 311 — 2026-12-10

**Base:** `ad693c311433a8801849c2567de84be9f45a4c98` on `master`.

The user-directed work stop is already specified in [06-delivery-and-evaluation.md](spec/06-delivery-and-evaluation.md): **2026-12-15 23:59 America/New_York**. It also requires automatic pushes of worthwhile verified checkpoints.

## Findings

- The actual on-foot D input at camera yaw π/2 moved +1.779 m on Z and −0.093 m on X, aligned with `cameraRight`; the player then returned to the saved Neon Mile position `(871.115, -755.529)`. Cycle 310 had already checked four cardinal headings.
- Live Downtown and Golden Valley views showed open civic grounds and farm fields. A separate source and screenshot review found no coordinate-offset reproduction: the Civic Plaza interaction/building matches the radar, and the Golden Valley crossroads and field arrangement match its sparse map. The empty foreground is an under-detail concern; the screenshots used debug teleport and do not verify collision or safe walking.
- Added a debug-only `vehicleContactProbe` that reports building, tree, streetlight, moving-traffic, parked-car, bridge-support and unsupported-surface contacts using the runtime collision predicates. It does not change vehicle behavior or visual quality. A live probe placed over `road-traffic-71` returned that vehicle as the moving-traffic blocker. An 8 m, four-heading read-only scan around `(867.126, -944)` found no contact at that location at that sample time, so it does not reproduce Cycle 310's 4.17 m driving impact.
- One Canvas2D `willReadFrequently` warning was produced by repeated manual minimap `getImageData` reads during arrow inspection; the app emitted no runtime errors in these observations. The Playwright browser was closed after the check.

## A13 gate

- The ≤100 m² maximum-gap requirement remains open. A same-run baseline audit on the checked Neon Mile face measured an 881 m² largest gap and 5,443.2 ms residual-garden planning.
- Two bounded experiments were reverted: comparing every divider offset measured 887 m² and 6,218.4 ms; allowing dividers beyond the precomputed meadow mask measured 890 m² and 5,317.4 ms. Neither improved the acceptance result. The current A13 implementation remains at the Cycle 310 baseline.
- After those reverts, gap-site tests passed 2/2 and residual-garden tests passed 14/14. The full `npm.cmd test` suite also passed (exit 0).

## Evidence

- [Downtown Civic Plaza view](../artifacts/playtests/cycle-311/downtown-civic-plaza.jpg)
- [Golden Valley roadside and farm view](../artifacts/playtests/cycle-311/golden-valley-roadside.jpeg)

## Validation and next work

- `node --check src/main.js` passed; `git diff --check` passed after normalizing the inserted lines.
- `npm.cmd run build` passed with 146 modules transformed. Vite continues to report its existing advisory for output chunks over 500 kB; the production JavaScript bundle is about 1.31 MB before gzip.
- Use the new probe to record an exact vehicle start pose, direction and blocker identity on the next real collision reproduction; test bridge approaches separately. Continue A13 geometry work without relaxing exact clearance. Preserve High visual quality during any streaming changes and improve the under-detailed open areas.

## Git

Implementation/evidence commit `4e5f70a74af119a05bc109ac6a57c2c40088671c` was pushed to `origin/master` with expected base `ad693c311433a8801849c2567de84be9f45a4c98`, `force:false`. GitHub confirmed the update, and the remote ref was verified at the implementation commit. The local `master` and `origin/master` refs were synchronized and the worktree is clean.
