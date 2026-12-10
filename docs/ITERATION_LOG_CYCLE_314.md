# Iteration Log — Cycle 314

**Base:** `511a442eb1509c35903dba96c330e4afee0f91e1` on `master`.

## Defect and change

- The development collision overlay threw `RangeError` when called from the game. `setCollisionOverlay` spreads `legacyToWorld(x, z)`, which returns `{ x, z }`, while `queryCollisionOverlayBounds` only accepted `{ worldX, worldZ }`.
- The query now accepts that `{ x, z }` world-point shape as well as explicit `worldX/worldZ`. A regression test exercises the exact runtime argument shape. No gameplay collision rules, geometry, rendering quality, or visual assets changed.

## Live verification

- Reproduced the original overlay error in the running game before the fix.
- After rebuilding, the Neon Mile overlay at local `(838.55, -944)` returned 141 candidates and 43 visible collider bounds at 40 m; at 128 m it returned 794 candidates and 454 visible bounds. Both runs reported zero invalid and zero truncated bounds. The overlay then hid cleanly.
- Inspected the saved High-quality screenshot at `artifacts/playtests/cycle-314/collision-overlay-neon-mile.png`; the outlines are visible over the inspected building frontage and fixtures.
- The same location's foot probe was clear. The car probe intersected a regional building footprint, but this point is about 32 m from the nearest road centerline and is not evidence of the reported road barrier. The barrier defect remains open.

## Validation

- `node tests/collision-overlay-query.test.mjs`: 3/3 pass.
- `npm.cmd test`: exit 0; 95 files and 633 tests pass.
- `npm.cmd run build`: exit 0. The existing Vite bundle-size advisory remains; the main bundle is 1,311.15 kB before gzip.
- `git -c core.whitespace=cr-at-eol diff --check`: pass.

## Acceptance status

This restores collision-overlay diagnostics but does not close the invisible-barrier, minimap/world alignment, road-layout, or driving-performance gates. Acceptance estimates remain 50% overall / 48% weighted. High visual quality is preserved. Project-review tab closed after the observation.

## Publish

Published as `5567e9611021bd7291c872fce9273a5cbf93ce92` by a non-forced compare-and-swap update from `511a442eb1509c35903dba96c330e4afee0f91e1`. GitHub confirms the checkpoint contains the query fix, its regression test, and this iteration log. This publication record is in the follow-up docs commit.