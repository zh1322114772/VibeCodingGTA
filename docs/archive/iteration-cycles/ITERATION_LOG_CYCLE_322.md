# Iteration Log — Cycle 322

**Date:** 2026-12-10  
**Scope:** Preserve High-quality scene output while reducing world-layout planning work.

## Changes

- Indexed initial urban furnishing features by block face once and kept each face's feature order stable as residual beds and groundcover are appended.
- Stored occupied A13 raster cells as integer indices instead of allocating one `{x, z, u, v}` object per cell. Polygon checks now take scalar X/Z coordinates and avoid temporary sample arrays. Candidate segment lists and rotation terms are reused; component traversal still visits left, right, up, down in its original order.
- Added the face-index regression to the standard `npm test` script.
- Preserved the rendered layout and furnishing totals. No building geometry, materials, shadows, LOD or view distance were changed.

## Validation and measurements

- `npm test`: 652 passing tests across 99 test modules, zero failures.
- `npm run build`: pass (151 modules; existing ~1.32 MB main-bundle warning remains).
- `git -c core.whitespace=cr-at-eol diff --check`: pass.
- Exact 1 m A13 audit remains failed: max unprogrammed gaps by face are `[588, 202, 148, 327, 117, 323, 200, 0]` m²; `meets100m2GapLimit` and `visualGatePassed` are false. Output counts remain 1,323 residual beds, 17 connector routes, 231 connector quads and 1,469 meadow quads.
- Two High-quality local Playwright runs after the changes measured planner time at 16.51 s and 16.55 s, worker response at 20.85 s and 21.12 s, and active chunks at 9 after entering. The earlier single pre-index run measured 17.87 s planner / 22.58 s response; this suggests an approximately 7% reduction but is too few samples to claim a stable causal gain. The 15 s target remains open. These local browser automation samples do not represent RTX 3080-class performance.
- Console errors were zero after the final runtime run. All Playwright tabs created for this review were closed.

## Status

- No acceptance gate advances. A13 remains Partial; overall and weighted estimates remain 50%/48%.
- The active-work cutoff remains **2026-12-15 23:59 America/New_York** as recorded in the delivery spec and index. Keep the Goal active.
- No push was made. The working tree still contains unfinished A13 and other in-progress changes, so it is not a coherent publishable checkpoint.

