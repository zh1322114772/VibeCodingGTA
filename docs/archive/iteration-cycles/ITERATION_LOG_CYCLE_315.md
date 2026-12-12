# Iteration Log — Cycle 315

**Date:** 2026-12-10  
**Base:** `69183e0247f2b0162f9b3e836f9e029305f5c939` on `master`.

## Live map and collision review

- At the four map-parity reference points, each authored road point projected to its exact scene-local position: Downtown `[1500, 1430]` → `[500, -130]`; Westbrook `[-1110, 1050]` → `[-2110, 250]`; Neon Mile boundary `[1915, 1866]` → `[915, -566]`; Golden Valley `[-2780, -360]` → `[-3780, 1660]`.
- The on-foot collision probe and a car contact probe aligned to the road tangent were clear at all four centers. This does not reproduce or close the user-reported barrier elsewhere.
- High-quality live captures at the boundary and Golden Valley show the player on the authored road, with the local radar centered on that location. They do not establish citywide map alignment or verify every rendered building corner against both map views. U02 remains open.
- A live car-marker raster spot-check at four cardinal yaw values found the marker’s lime pixels within the expected direction triangle. This is a limited heading check, not a full vehicle drive or map acceptance pass.
- No visual assets, building quality, materials, shadows, LOD, render distance, or gameplay collision rules changed. No source changes or automated tests were run in this review.

## Acceptance and resume

- Overall and weighted estimates remain 50% / 48%; no acceptance gate advances. The Dec 15, 2026 23:59 America/New_York stop remains recorded in `docs/spec/06-delivery-and-evaluation.md`.
- The invisible barrier, citywide minimap/building parity, road layout and detail, A13 coverage, and moving-drive performance remain open.
- Local captures: `artifacts/playtests/cycle-315/regional-boundary.png` and `artifacts/playtests/cycle-315/golden-valley-road.png`.
- After the browser review, the player was returned to Neon Mile near `(871, -756)`; the sole review tab was closed.
