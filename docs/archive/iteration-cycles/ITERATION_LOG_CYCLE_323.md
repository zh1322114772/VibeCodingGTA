# Cycle 323 — targeted A13 gap connectors and control direction

## Scope

- Close the four exact 1 m A13 pockets that remained above the 100 m² unprogrammed-gap limit after the gap amenity and planting planners.
- Correct the reported A/D on-foot left/right reversal.
- Add cardinal-heading downhill/uphill pose coverage without changing the car’s visual model.
- Keep building quality, materials, shadows, LOD, and view distance unchanged.

## Implementation

- Added `planUrbanA13GapConnectors`, which proposes 1.8 m corridor geometry attached to the connected public-path network. It checks raster containment, connected-component area after routing, and clearance from hard planting/furnishing obstacles.
- Scoped runtime planning to the four exact residual bounds measured by the preceding 1 m audit. The worker converts accepted routes into the existing public-surface `connectorRoutes` and combines their corridor quads and network segments with the face’s path plan. This keeps connector geometry in the same rendering path as existing pedestrian routes.
- The first exact audit found only three of four target bounds were attempted: target bounds were rounded to 0.1 m while completion keys used 0.001 m. Replaced that mismatch with explicit target-index tracking. The next audit accepted all four routes.
- Corrected the camera-relative screen-right vector in `cameraRelativeFootMovement`; A now maps to camera-left and D to camera-right at all four cardinal headings.
- Added four-heading uphill/downhill cases to `vehicle-surface-pose.test.mjs`. The helper and main loop already calculate and apply vehicle pitch; the live slope report still needs instrumentation on a confirmed drive.

## Validation

- Exact A13 audit: `node scripts/audit-urban-a13-gaps.mjs` exits 0 at 1 m resolution. All eight faces have `largestUnprogrammedGapM2: 0`. Four routes of 1.81–1.89 m reduce the measured components from 103, 118, 103, and 103 m² to 64, 99, 83, and 65 m². Raw open components remain listed; the geometry-based component evidence classifies those as locally programmed. This does not replace the visual review.
- Focused connector tests: 4/4 pass, including explicit target bounds, exact containment, route attachment, obstacle clearance, and post-route component sizes.
- Focused A/D tests: 6/6 pass. Focused vehicle-surface-pose and road/bridge tests pass; the bridge/ramp suite passes 15/15.
- Full suite: `npm.cmd test`, 682/682 tests across 104 modules.
- Production build: `npm.cmd run build` passes. Vite retains the existing bundle advisory; the main JS asset is about 1.325 MB before gzip.
- Local browser worker: `urbanBlockLayoutWorkerPlanning.totalMs` 28,794.4 ms, response 33,440.8 ms; it produced 4 gap connector routes and 20 quads. This misses the 15 s worker-response target and is not a hardware performance pass. Gap-planting planning accounts for about 10.33 s of worker time; optimization is in progress.
- One existing Playwright tab was inspected without starting or resetting the saved city. It remains on the local title screen, so the new path surfaces have not received eye-level visual review. No additional tabs were opened.

## Evidence and remaining work

- Audit: `artifacts/playtests/cycle323/a13-audit-cycle323-gap-connectors-targeted-v3.json`
- Test log: `artifacts/playtests/cycle323/npm-test-cycle323-post-connectors.log`
- Build log: `artifacts/playtests/cycle323/npm-build-cycle323-post-connectors.log`
- The A13 geometric gap subgate passes; A13 remains Partial until six Downtown/Neon Mile High-quality eye-level views pass.
- Continue the 15 s loading optimization without reducing scene quality. Verify the path spurs visually, test A/D in a live started session, and drive a known uphill/downhill route while inspecting sampled surface height and applied car pitch.
- User-directed work cutoff: December 15, 2026 at 11:59 PM America/New_York. Keep the Goal active through that cutoff.
- No commit or push was made in this cycle because live visual acceptance and the loading target remain open; preserve this result locally and push a coherent verified checkpoint once those acceptance checks are reviewable.
