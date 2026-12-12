# Iteration Log — Cycle 321

**Date:** 2026-12-10  
**Base:** local `master`; this work remains in the existing dirty checkout.

## Player chunk progress under frame pressure

- Changed the adaptive incremental streaming policy so a pending player terrain chunk receives at most one atomic build step with a 0.5 ms budget when measured frame headroom is zero. Other queued jobs still wait for measured headroom.
- The active player chunk key is recorded when world streaming plans it. The first live run caught an initialization-order error when an earlier setup call reached the queue before vehicle state existed; the cached key removes that dependency.
- Updated the Downtown Market Commons regression from 17 to 20 preserved lots. The current unchanged building/road data contains 20 lots in the measured face; no building or garden geometry changed.
- No building geometry, materials, shadows, LOD boundary or view distance was reduced.

## Validation

- Ran all 125 `tests/*.test.mjs` files directly because `node --test` cannot spawn its worker process in this sandbox (`EPERM`): 673 passing tests, zero failures. Captured output: `artifacts/playtests/cycle321/full-test-direct.log`.
- `npm run build` passes (151 modules; existing large-main-bundle warning remains).
- `git -c core.whitespace=cr-at-eol diff --check` reports no whitespace errors.
- Local High-quality Playwright smoke check at `http://127.0.0.1:4178`: after clicking Enter, 9 full-detail chunks were active with no pending terrain activations within 0.5 s. Final console error count is zero. Screenshot: `artifacts/playtests/cycle321/spawn-high.png`.
- This smoke check did not force the zero-headroom fallback, so the fallback is verified by the policy unit test rather than a saturated live frame.
- The local browser reported the layout worker response at 22.6 s and worker planning at 17.9 s. Installation used 142.7 ms CPU over 370.5 ms wall time. Treat these as automation-environment measurements; they do not establish target GPU performance, and the 15 s play-ready goal remains open.
- The strict 1 m A13 gate remains failed with maximum unprogrammed gaps `[588, 202, 148, 327, 117, 323, 200, 0]` m². No acceptance percentage advances.

## Goal and publishing status

- The active-work cutoff is **2026-12-15 23:59 America/New_York**, already recorded in the delivery specification and index. Keep the Goal active until that time or until every mandatory gate is actually verified.
- No push was made in this cycle. The overall working tree contains unfinished A13 and other unreviewed changes; keep those local until a coherent, verified checkpoint can be published without bundling unrelated work.

