# Verification and roadmap

> Source: VibeCodingGTA_SPEC.md, Version 2.0.

## 13. Playwright verification harness

Audit every large world-spanning instanced batch outside the streamed terrain chunks. Divide static world props into bounded spatial cells and divide moving populations into bounded route segments so ordinary frustum culling can reject off-screen batches. Preserve source geometry, materials, animation, and shadow flags; refresh dynamic bounds from active instances or use conservative bounds that enclose the full motion range. The render diagnostic must reconcile registered, visible, culled, and skipped batch counts, and report wide unregistered instanced meshes for follow-up. Treat its frustum estimates separately from `renderer.info` counts.

Use Playwright throughout, via installed tool or local `@playwright/test`. Add npm scripts for dev/build/test/test:e2e (or equivalent documented commands). Use a local HTTP server, wait for a game-ready condition, attach console/pageerror/requestfailed listeners before navigation, use actual `page.keyboard.down/up`, `page.mouse`, pointer/touch events and DOM controls. Release keys in finally blocks, keep focus, record screenshots after state stabilizes. Automated input must be state-aware; use bounded poll conditions, not unbounded waits. Add a development-only read-only diagnostic interface (e.g. `window.__VIBE_DEBUG__.snapshot()`), exposing world seed, player position, mode, velocity, camera, mission, weather, collision counts, active chunks, frame metrics and map manifest summary. Test setup may use explicit debug teleport/time setters to sample distant regions or prepare scenarios, but all acceptance routes claiming gameplay completion must use real input after setup; at least one continuous cross-map journey must start at normal spawn without teleport. Never make normal game dependent on debug hooks. Do not use telemetry alone for visual assessment. Read actual screenshot images using available vision tooling and make concrete observations. If the environment cannot inspect images, record that visual gate as unverified.

For framework-only render optimization, confirm ordinary objects use valid camera-frustum bounds and dynamic instanced pools refresh bounds from active instances. Vertex-driven effects such as rain and wakes must refresh or conservatively anchor their bounds after each update; test that effects remain visible when inside the view and disappear when outside it. Compare ground, vehicle and flight camera far/fog values; verify visible roads, buildings, terrain silhouettes and shadow casters do not hard-clip before the fog fully obscures them. Inspect a near full-detail chunk during first activation and after an LOD upgrade: reduced proxies must not temporarily replace the selected full-detail appearance. Record camera/fog distances and frame samples, but do not treat those measurements alone as visual acceptance.

Keep the approved asset and geometry quality unchanged during framework optimization. Do not simplify existing building, road, vehicle, terrain or vegetation meshes, materials, shadows, or LOD boundaries to satisfy a renderer budget. Validate optimizations against a before/after view at the same coordinates, heading, quality preset and resolution, including a full-detail street view; any visible quality regression invalidates that optimization result.

Cover readable window rhythm on Art Deco proxies in both simplified and coarse tiers with unit tests; the simplified Neon Mile shell must not become a blank box while it is visible before opaque fog.

For camera-prioritized streaming, confirm the player chunk remains first, nearby forward-view chunks precede equally near rear chunks, and vehicle travel direction drives vehicle prefetch. Camera heading-sector changes reprioritize newly requested chunks. Chunk membership must follow the configured active and retention radii with hysteresis; report the actual active, retained, pending and settled counts after each change. Record normal activation time separately from development-only forced-build helpers. An adaptive scheduler may examine up to 512 iterator steps toward a 5 ms frame-work budget. Compute allowance from the prior frame's remaining 60 Hz budget after reserving 1 ms, round down to 0.5 ms, and schedule zero steps when no headroom remains; before the first finite frame sample, use a conservative 4 ms budget. Iterator steps and commits are non-preemptible, so record the largest observed step and batch overrun and split expensive population loops into smaller resumable batches when samples exceed budget. Break window-glazing matrix writes into batches of at most 16 transforms per yield so the frame budget can interrupt population work. Preserve queue fairness and every requested chunk and detail job; pause work under load instead of discarding it. Verify normal activation time separately from forced-build helpers and compare settled active/retained/pending counts. At low speed on foot or in a road vehicle, target a 250 m active / 500 m retention radius. In that low-speed ground tier, fade the scene from 217.6 m to 320 m and set the camera far plane to 340 m. This intentionally hides distant loaded chunk corners; verify that nearby streets, buildings, intersections and useful landmarks remain readable, and that fog masks the cutoff without visible popping. Faster ground travel expands to 500 m, 750 m and 1,000 m active tiers, with 750 m, 1,000 m and 1,250 m retention tiers; at those tiers, fog should fully obscure the conservative active-content edge (active radius plus the square-chunk half-diagonal and 30 m content overhang) with a 20 m fade guard, and the ground camera far plane should stop 20 m past full fog. Flight retains its altitude-aware horizon. These limits must not reduce nearby geometry detail, alter approved assets, or move existing LOD boundaries. Compare active chunk counts and settled views before and after each range change.

For collision broad-phase changes, probe dense urban, rural, cell-edge and chunk-edge positions. Report candidates before and after indexing, verify all actual blockers remain in the candidate set, and confirm the existing exact collision result is unchanged. For facade batching, compare a settled near-building view and report instance counts, mesh bounds, draw calls and triangles; every authored window and glazing instance must remain, with no visible gaps or pop-out inside opaque fog. For signal culling, turn the camera across a controlled junction, verify out-of-frustum approaches leave the submitted pool, visible approaches return with the correct live phase, and no approach drops out at a frustum edge. Record a settled 30-sample stationary frame-work baseline and a separate moving-vehicle sample; a stationary gain alone does not pass driving smoothness.

For roundabouts and junction clusters, audit crossings between every authored road centerline, keep ordinary at-grade junctions to four approaches or fewer, and use a compact marked roundabout for unavoidable five-plus approach connections. Ensure independent approaches meet at deliberate graph nodes, busy urban junctions have visible coordinated signals, lower-order junctions have stop/yield control, and every generated corner panel touches rendered sidewalk strips within 0.25 m. At same-grade junctions, verify the asphalt strips form one drivable surface without exposed terrain wedges or z-fighting; preserve lane markings, sidewalk returns and grade-separated decks. Capture the settled game view at the same coordinates after chunk streaming finishes; a partial-stream screenshot does not pass the visual gate.

### Parallel subagents and browser ownership

When independent audits or implementation slices can shorten the cycle, the primary agent should launch all useful bounded subagent tasks in parallel, up to the platform concurrency limit, to reduce elapsed time. Use GPT-6 Luna subagents for this goal. Give each agent one concrete task, named files or boundaries, acceptance checks, and an explicit report format. Keep simultaneous edits in separate files or clearly separated code regions; the primary agent owns integration, conflict resolution, review, test selection, requirement status and every acceptance decision. Agents report findings and evidence to the primary agent; they do not mark requirements passed or publish a final completion claim.

Parallel browser observations may use separate isolated pages or contexts when the browser backend supports them. Assign one region/scenario to each page, record its coordinates, heading, quality, time/weather and screenshot path, then close that page when its observation ends. If the backend serializes browser control, share one browser owner and run observations sequentially while code audits continue in parallel. Close every project-review tab before handoff. Do not let agents share a mutable browser page or overwrite another agent's evidence.

Sample cycle log:

```markdown
### Cycle 024 — Pinewood forest vegetation
Base SHA: <sha>
Requirements: W-05, A-01, A-02, T-03
Hypothesis: forest silhouettes are repetitive and the transition from highway is abrupt.
Implemented: seeded tree variants, biome edge mask, instanced understory.
Playwright route: spawn at Pinewood trailhead (test setup), walk 200 m, drive highway exit.
Evidence: artifacts/playtests/024/{before,after,road,trail}.png
Observed: trunks grounded; distant cards too bright; p95 frame time 28 ms on recorded hardware.
Alignment: density pass; visual criterion 2/4; performance target not yet met.
Next changes: darken impostor palette and batch shadow casters.
Tests: <commands and actual results>
Git: <sha and push result, or reason deferred>
```

## 14. Implementation roadmap and gates

Do not implement everything in one giant change. Use milestones as a dependency order, not a reason to stop Goal mode. Every milestone must contain multiple implement/play/observe/fix iterations when necessary.

| Gate | Work | Exit evidence |
|---|---|---|
| M0 | Repo audit, baseline play, progress and requirements files | Existing controls/mission smoke tests, baseline SHA, screenshots and metrics |
| M1 | Extract world/data boundaries and establish build/test tooling | Existing city still works, pinned dependencies, stable seed, no regression |
| M2 | Macro terrain, coast, biome layout, global arterial graph | 100 km² envelope and 60 km² land measured, 14 regions visible, connected routes |
| M3 | Streaming, collision, LOD and navigation | Seamless long drive/flight, stable IDs, bounded resource usage |
| M4 | Detailed urban and suburban parcels, streets and buildings | 3,000 footprints, road length, varied facades, accessible landmarks |
| M5 | Nature, terrain material, trees, flowers, gardens and forest | Placement counts, density audit, ground-level before/after screenshots |
| M6 | Lighting, weather, water and regional atmosphere | Day/night/rain scenes, coherent shadows, shoreline and audio checks |
| M7 | Player/vehicle improvements and traffic/pedestrian scaling | Regression and new vehicle tests, intersections, flight/boat routes |
| M8 | Missions, economy, alert, GPS, save and UI | Existing and new missions pass, reload, map navigation, touch UI |
| M9 | Full-world QA and optimization | All mandatory IDs tested, visual gate, soak and performance report |
| M10 | Final independent replay by same agent from clean checkout | Fresh build, full smoke suite, documented remaining issues, final pushed SHA |
