# Cycle 329 — 2026-12-11

## Streamed courtyard retry and A13 retest

Implementation/evidence checkpoint `0317773cd7d874cabcd2a3788224a8b177fc120b` was pushed to `origin/master` and the remote branch API confirmed the exact SHA. The push was non-forced.

The Neon Mile Lantern Garden now has a connected pedestrian approach from the reviewed arterial route through its existing signalized junction. Layered beds, varied trees, lamps and benches extend the public-space treatment. Its rendered stage is anchored to the entry-side chunk so it can stream while the player is on the approach, without changing geometry transforms.

The live failure was in streaming state: active chunk `27:27` owned the Lantern Garden plan and was at full detail, but reported `courtyardBuilt: false`, no build target and zero meshes/geometries after settling. A nearby active chunk had completed its courtyard. The build queue can cancel staged detail during chunk/LOD transitions; previously, a full-detail chunk with no remaining target did not retry until another LOD transition. A per-frame retry now requeues eligible full-detail courtyard stages and avoids duplicate work through the existing target flag.

The post-fix isolated High-quality view at `(963.6,-671.9)`, yaw `2.82`, confirms `courtyardBuilt: true`, 41 meshes and 9 geometries. The approach path and planted bed/palm are visible. The full six-view retest settled at all six points with 12 chunks, no pending work and zero console errors/warnings. It still shows large open turf in views 3–6 and wide asphalt/crosswalk areas in views 2–4. A13 remains Partial, its visual subgate fails, and no authoritative 1 m raster audit was run this cycle.

The four-worker benchmark showed about 25% lower Node worker time but approximately 0.33 GiB higher peak RSS than two workers; production remains at two. Geometry hashes matched across six samples. This benchmark is not browser DedicatedWorker evidence.

## Validation and acceptance

- `node tests/urban-courtyard-park.test.mjs` — 10/10 pass.
- `npm.cmd test` — pass.
- `npm.cmd run build` — pass, 155 modules; existing large-JS-chunk advisory remains.
- High-quality browser console errors/warnings — 0/0; isolated user save unchanged; review tabs closed.
- Overall estimate remains 50%; evidence-weighted traceability remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail).
- Building shells, facade detail, materials, shadows, LOD and quality settings were not reduced.
- The user suspects the earlier barrier issue is fixed but cannot provide a reproduction point; that gate remains unverified.

## Evidence

- Runtime build-state probe: `artifacts/playtests/cycle329/a13-courtyard-build-probe/`
- One-view post-fix confirmation: `artifacts/playtests/cycle329/a13-courtyard-retry-verification/`
- Six-view post-fix retest: `artifacts/playtests/cycle329/a13-post-retry-six-view/`
- Worker-count benchmark: `artifacts/playtests/cycle329/a13-worker-count-benchmark.json`

## Next work

Add connected, authored public-space treatments to the open turf shown by A13 views 3–6, reduce the broad empty asphalt/crosswalk areas without paving whole lots, and rerun the exact 1 m² gap audit and six-view review. Continue the outstanding four-site live map/building parity review, traffic behavior, full bridge/slope route, five-minute drive, 15-minute soak, and 15-second startup target. The active-work deadline is December 15, 2026 at 23:59 America/New_York.
