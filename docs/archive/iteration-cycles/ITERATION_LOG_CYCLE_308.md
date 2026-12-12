# Playtest Cycle 308 — 2026-12-09

**Base:** `35e90f18d8cdb1792d225247354ecf5fa3874819` on `master`.

The delivery specification already records the user-directed stop at `2026-12-15 23:59 America/New_York`; work continues through that date. No duplicate deadline clause was needed.

## Changes

- Expanded the bounded A13 divider search: up to 128 cuts, a component-sized search budget capped at 96, a 128-iteration limit, and four half-cell offsets.
- Connector planning now accepts valid routes that reduce total open turf even when the largest connected component is unchanged, then prefers routes that reduce the largest component too.
- Kept face, road, path, planting, and tree clearance checks. Building shells, facade detail, materials, shadows, LOD, and quality settings were not changed.

## Results

- The 1 m A13 audit reports largest openings `[450, 1529, 1068, 934, 240, 874, 567, 453]` m², with 6,115 m² summed across per-face maxima. Cycle 307 measured `[476, 1708, 1470, 945, 240, 1818, 894, 466]` m² (8,017 m² summed). The planner reserves 1,655 residual beds and 15 connector routes. **All eight faces still exceed the 100 m² limit; A13 remains Partial.** Residual garden planning measured 11,458 ms; profile this worker cost against player-visible loading.
- Road-grade audit passed for 229 roads and 8 bridges with no over-grade, off-land, invalid endpoint, or invalid surface-profile findings.
- A fresh isolated 1920×1080 Neon Mile view retained detailed storefronts, facade, sign, awning, planted beds, road, sidewalk, and sedan. Broad turf setback remains. This was a third-person view; graphics quality and console counts were not recorded, so it does not satisfy the six-view High-quality gate. The existing save was not cleared, and all review tabs were closed.

## Validation and next work

Full `npm.cmd test`, focused A13 tests, `npm.cmd run build`, syntax checks, and CRLF-aware diff checks passed. The build transformed 146 modules and retains the existing Vite >500 kB advisory. The A13 audit exits 1 as expected while the threshold remains unmet. Continue clearance-safe turf reduction, measure worker response time, and complete the six-view visual and gameplay/map checks before advancing acceptance statuses.

Evidence: [`artifacts/playtests/cycle-308/`](../artifacts/playtests/cycle-308/).

## Git

Implementation/evidence commit `9fd3bad9a1a8084aecd992b28404f3f131812dc5` was fast-forwarded to `origin/master` through the GitHub API with expected base `35e90f18d8cdb1792d225247354ecf5fa3874819`; the remote branch ref was verified afterward.
