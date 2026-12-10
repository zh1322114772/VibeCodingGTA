# Playtest Cycle 310 — 2026-12-09

**Base:** `502a8c4b412d8de351ba2ac84c9e1c8a8e28f605` on `master`.

The user-directed hard stop is already recorded in `docs/spec/06-delivery-and-evaluation.md` as **2026-12-15 23:59 America/New_York**. This cycle confirmed the existing wording; no duplicate deadline change was needed.

## Live input observations

- Used the existing Neon Mile save for on-foot direction checks and a separate isolated Playwright context for vehicle checks. The saved graphics preset was High. No save was cleared; the original context was restored to its saved player and vehicle positions before closing.
- On foot, actual A/D input was tested at camera yaw 0, π/2, π, and −π/2. D displacement had positive alignment with `cameraRight` at every heading (dot products 1.381, 1.381, 1.314, 1.292 m); A alignment was negative at every heading (−1.314, −1.314, −1.381, −1.290 m). This verifies the cardinal input basis at the tested location.
- In an isolated context, actual W input was tested at all four vehicle headings from the Neon Mile starter-road pose. Measured displacements aligned with the expected forward vector `(-sin(yaw), -cos(yaw))`: south 5.017 m, east 5.182 m, north 5.017 m, west 4.169 m before impact.
- The westbound vehicle run encountered an obstacle after about 4.17 m despite a clear 0.8 m preflight probe; vehicle condition fell to 86%. A screenshot also shows a close vehicle-camera crop. These are unresolved collision/camera observations; this run does not establish that the full route is clear.
- The west-facing on-foot screenshot has a building support occluding most of the character. The four-heading vector checks establish input orientation, not obstacle-free travel or minimap-arrow accuracy. U02 remains **Partial**; four-location minimap/building parity, actual arrow comparison and collision/bridge acceptance remain outstanding.
- Isolated-context browser console had zero errors and warnings. Project review pages were closed after observation; no project URL remained open at handoff.

## Evidence

- On foot: [`foot-south.jpg`](../artifacts/playtests/cycle-310/foot-south.jpg), [`foot-east.jpg`](../artifacts/playtests/cycle-310/foot-east.jpg), [`foot-north.jpg`](../artifacts/playtests/cycle-310/foot-north.jpg), [`foot-west.jpg`](../artifacts/playtests/cycle-310/foot-west.jpg).
- Driving: [`car-south.jpg`](../artifacts/playtests/cycle-310/car-south.jpg), [`car-east.jpg`](../artifacts/playtests/cycle-310/car-east.jpg), [`car-north.jpg`](../artifacts/playtests/cycle-310/car-north.jpg), [`car-west.jpg`](../artifacts/playtests/cycle-310/car-west.jpg).

## Validation and next work

- Added a bounded fallback to the A13 divider search: it evaluates up to four largest over-target open components, sharing a total 96-candidate budget over component and offset attempts. It tries the next component only after geometry validation rejects every candidate for the larger one; the existing 128-iteration limit is unchanged.
- Focused A13 tests passed: gap dividers 11/11 and residual gardens 14/14. Both changed source modules passed `node --check`; `git diff --check` passed.
- Full `npm.cmd test` passed after the implementation; `npm.cmd run build` passed with 146 modules transformed. Vite still reports its existing advisory for large output chunks/assets.
- The post-change 1 m audit completed but did **not** meet the ≤100 m² gap gate. It measured 8 faces, 1,435 residual garden beds, 15 connector routes, 916 meadow-cover quads, and 5,443.7 ms residual-garden planning (Cycle 308: 11,458.3 ms, about 52.5% lower). Neon Mile still has an 881 m² unprogrammed gap. This is planning time only and does not establish live drive performance.
- Live High-quality performance used Chrome 158 on Windows, NVIDIA GeForce RTX 3080 / Direct3D 11, 16 logical CPUs, reported 32 GB device memory, and a 1543×766 CSS viewport at DPR 1.25. After initial chunk streaming settled at Neon Mile, the stationary 30-interval sample had JS frame work p50/p95/p99/max of 9/10/12/12 ms, render p50/p95/max of 7/8.1/9.9 ms, and rAF interval p50/p95/p99/max of 8.4/12.5/12.5/12.5 ms. Nine chunks were active; no new builds were queued during that sample.
- A separate 120-interval actual-W drive sample crossed the local 250 m streaming boundary from z=−944 to z=−958.76. JS frame work was 10.6/15.8/20.2/22.2 ms p50/p95/p99/max; render was 6.7/7.5/9.6 ms p50/p95/max; rAF interval was 12.5/16.7/20.7/25 ms p50/p95/p99/max. Streaming changed from 9 active chunks and 0 pending to 10 active and 2 pending, with one chunk build, up to 3 pending chunks and 6 queued incremental items. The final collision probe was walkable and unblocked. Console errors/warnings were zero. This short sample did not cross every region or test long-route performance.
- The full four-location live U02 parity and minimap-arrow review remains incomplete. Test major-road barriers and both straight and diagonal bridge traversal with actual controls. Capture the six required settled High-quality city views and continue safe-gap reduction; preserve building quality.
- Preserve High-quality building assets and rendering settings during framework/performance work.

## Git

## Git

Implementation/evidence commit `698a5d1e5eef1ea9c9c794593068172dd8b4f719` was pushed to `origin/master` with expected base `502a8c4b412d8de351ba2ac84c9e1c8a8e28f605`, `force:false`; GitHub confirmed and the remote ref was verified at the new SHA. The checkpoint includes the A13 implementation, tests, Cycle 310 log/manifest, and eight live-play screenshots.
