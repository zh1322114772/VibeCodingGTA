# Iteration Log — Cycle 317

**Date:** 2026-12-10  
**Base:** local `master` at `6be1bb3950fbad6bc4c6b5901bd16358afc41834`; publication targets current `master` content without replacing later remote history.

## Path clearance and quality

- Removed the A13 landscape-bed exception that allowed planter footprints to touch narrow planned walking routes. All generated furnishings now use the shared access-path clearance margin.
- Added a Lantern Forecourt regression that verifies each landscape bed stays at least the 0.48 m on-foot collision radius beyond the path half-width.
- High-quality building geometry, facade detail, materials, shadows, LOD, draw distance, and visual tier were not reduced.
- The saved 1920×1080 High-quality view still shows angular repeated garden beds and broad turf around the forecourt. This remains a visual-design defect; this change was limited to route clearance.

## Validation and live review

- Full `npm.cmd test` and `npm.cmd run build` pass after the clearance change and scanline audit regression. The A13 audit command still exits 1 at its 100 m² requirement; no new per-face gap maxima are reported here.
- At 1920×1080 High after chunks settled, 120 stationary frame-work samples were p50 7.7 ms, p95 9.4 ms, p99/max 10.2 ms, with zero frames at or above 50 ms. A 180-frame short-drive sample was p50 10.3 ms, p95 12.6 ms, p99 21.7 ms, max 24.8 ms, with zero frames at or above 50 ms and zero chunk-build frames. These are brief local samples, not a sustained performance pass.
- The worker layout took about 14.9 s to plan and 19.5 s to respond in the fresh sample; loading/startup remains a major open issue.
- Actual A/D input at one clear road point moved in the expected camera-relative directions at four cardinal camera yaws. The four-site controls and minimap parity gate remains unverified.
- Screenshot: `artifacts/playtests/cycle-317/lantern-path-clearance.png`.

## Status

- No acceptance gate advances: A13 remains Partial, overall implementation remains 50%, and weighted traceability remains 48%.
- The reported invisible barriers, citywide map/building parity, road-network design, sustained moving-drive performance, and visual-quality targets remain open.
- Active work remains authorized through **2026-12-15 23:59 America/New_York**. Keep the Goal active.

## GitHub publication

- The verified source, tests, and cycle reports were published to remote `master` with normal fast-forward commits and no force push. Implementation commits: `173f47d4` (audit rasterizer), `59b8035f` (differential tests), `b9815913` (path clearance), and `d5121740` (clearance regression). Cycle report and progress commits: `ee1dbd7a`, `68a2d812`, and `be983b79`.
