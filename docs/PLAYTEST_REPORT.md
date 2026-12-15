# Playtest report

## Cycle 360 — December 14, 2026 — Dense junctions and highway passing

Ran tests/traffic-density.test.mjs at 30 Hz with three vehicles on each arm of four actual signalized intersections and nine trials each. All 432 vehicle approaches cleared. No sampled footprint overlaps. Maximum clearance time was 80.77 s. On the Port–Westbrook access highway 16 cars completed 26 passes with no contacts before clearing the 1.5 km marker. See [measurements](TRAFFIC_360.json).

Staged a sedan at (-810.25, 92.86) in the 1100 × 640 production preview under clear midday conditions. Held W through the revised arterial intersection to (-762.63, 54.65) with 113 routed cars active. The visible signal facing the approach was green in the initial view. The road was continuous and the condition bar stayed full. No page errors. Local captures in artifacts/playtests are road360.jpg, cross360.jpg and after360.jpg. The dense queues were tested separately in simulation.

## Cycle 359 — December 14, 2026 — Crossing pairs

Tested the production preview based on c3b31a7 with a 1400 × 788 viewport, V and a midday view of the University Row and Museum Quarter Loop route. Sampled 70 times at least 500 ms apart. All eight new walkers paused at a second curb and completed both crossings. The probe observed eight distinct destination IDs and four arrivals. All 285 sampled positions on connecting or destination paths had sidewalk support. No page errors. [Recorded results](PEDESTRIANS_359.json) and local capture artifacts/playtests/corner359.jpg.

The browser run covered normal traffic. After the run, widened the obstacle search to bypass an occupied intermediate waypoint and tested the return trip and final curb in deterministic simulations.

## Cycle 358 — December 14, 2026 — House approaches and weather

Tested the production build based on 25f9dd1 at 900 × 510 with V and collision-checked staging. Visited Westbrook, Palm Heights, Starfish Key and Pinewood. The first Palm Heights view revealed wing roof panels positioned at the height of the main roof. A repeat view showed both gables covered. On Forest Spine North, the first W walk passed below the foundation. After the terrain and collision fixes, holding W from 12 m out climbed from y 241.85 to 248.44 and stopped at the door. The final two position samples matched. A dark lip was added to each tread after that walk. Houses remain exterior scenery.

At Museum Steps the HUD read Downtown. At Theatre Boulevard it read Neon Mile. Both sites were sampled at noon, 07:00, 18:30, 20:30 and midnight. Morning ground fog began at 19.58 m and ended at 169.6 m, compared with 217.6 and 320 m at noon. At 20:30 both rain streaks and wet road state were active. Both cleared at midnight. No page errors. See [weather measurements](WEATHER_358.json). Local captures in artifacts/playtests use house358- and sky358- prefixes.

## Cycle 357 — December 14, 2026 — Commercial and industrial entrances

Used V in the production preview at 920 × 540 with a collision-clear street viewpoint for each design. Visited City Hall Crescent, Museum Steps, Theatre Boulevard, Container Terminal Loop (two sites), West Arroyo Road and Airport Access Loop. Checked the shop signs, doors and canopies in daylight. The first pass showed a gap beneath a Redstone entrance. Added terrain-sampled supports under the threshold and entrance wall, then varied the pane layouts. Follow-up views at West Arroyo Road and Theatre Boulevard showed the supported step and updated windows. No page errors occurred. Local captures use the entry357- prefix in artifacts/playtests.

## Cycle 356 — December 14, 2026 — Arterial traffic

Entered the production preview at 1400 × 788. Used V and a roadside camera on the Port–Westbrook access highway at 13:00 in clear weather. The traffic probe returned 113 routed cars. Across 65 samples about 250 ms apart, vehicle 105 moved from 1.6 m to 5.2 m off the centerline, passed 106 and returned. Their closest sampled center separation was 3.63 m. All four faster arterial drivers recorded a completed pass. No page errors. Local capture in artifacts/playtests/pass356.jpg.

The live check covered free-flow passing. Blocked returns, queued junctions, diversion priority and release after clearance were checked in deterministic tests. The final change to junction priority was made after the live run.

## Cycle 355 — December 14, 2026 — Museum Steps

Opened the production preview at 1400 × 788, entered the city and used a collision-clear camera position with V at midday. Observed a walker finish a crossing, travel about 13 m to a storefront, pause facing the entrance at (83.23, 743.08), return and start the next crossing. Local capture in artifacts/playtests/visit355.jpg.

Across 68 samples roughly half a second apart, all 8,160 sidewalk loop positions and 167 positions during crossing visits had sidewalk support. Loop walkers recorded 49 arrivals and were observed pausing at 25 distinct destinations. No page errors. Sampling does not rule out gaps between frames. The HUD showed Palm Heights at the Museum Steps site despite the Downtown road identifier. District labeling needs review.

## Cycle 354 — December 14, 2026

Production preview at 1400 × 788, sunny noon. Diagnostic placement 3 m ahead of a walker on the 24.5 m Port Azure loop. Across 28 half-second samples, all 3,360 active sidewalk positions matched rendered sidewalk support. Two walkers slowed to 0.00014 and 0.056 m/s near the player. A follower queued. Held D for 1.35 s to clear the lane. After 1.8 s all four walkers were moving at 1.11–1.26 m/s.

Staged a collision-clear view of Arts District Avenue in Neon Mile. The crossing walker appeared on the painted stripes, followed a connected sidewalk for more than 1 m and completed two crossings during the review. No page errors. Local captures in artifacts/playtests include walk354-close.jpg and cross354-final.jpg. The first close-up showed shirt-tinted hands. The follow-up switched arms and hands to the same per-instance skin palette as the head. Confirmed the matching tint in walk354-skin.jpg. The low-poly shoulder joins remain visible.

## Cycle 353 — December 14, 2026

Fresh Chrome production preview at 1400 × 788. Used diagnostic placement between actors, checked approach collisions and pressed F to speak and close each conversation. The [survey](MARKETS_353.json) completed 42 steps across 14 markets with no page errors, blocked approaches or wrong contacts. Cash reached $630. Reload and Continue restored the same amount and all completions. Repeating finished conversations in the pilot did not increase cash.

After adding contextual dialogue, staged near Lantern Market and walked forward with W. F started the shakers errand. A second conversation in rain produced a weather line without advancing the objective. Local captures include artifacts/playtests/street353-day.jpg and street353-wet.jpg. The market sits in a still sparse lawn. Earlier live views at Pinewood and North Range showed both deer sizes and butterflies. Pinewood recorded alert 1 within 7 m. See artifacts/playtests/deerPine353.jpg. Night insects and drum audio were not independently reviewed.

## Cycle 352 — December 14, 2026

1920 × 1080 production preview at sunny noon, sedan pose (-88.31, 447.84), yaw 4.09, camera yaw 4.09 minus pi. Local comparison in artifacts/playtests/signals351-lit.jpg and artifacts/playtests/paving352.jpg shows the near right and far left strips trimmed at the lane boundaries and the near left walk connected. The sedan reached 21.07 m/s with W and no page errors. Angular grass cutouts remain along the outside of the sidewalk.

## Cycle 351 — December 14, 2026

Production preview, 1920 × 1080, sunny noon, sedan at (-88.31, 447.84), yaw 4.09. The relocated support sits by the sidewalk. W accelerated the sedan through the junction. All 97 pole positions in the visible instance buffer passed an exhaustive road check using 0.4499 m for float precision.

Local screenshots artifacts/playtests/signals351-front.jpg and signals351-lit.jpg show the same view before and after the lens correction. Previously dark lenses now visibly show the active light. In the final frame the three instance buffers contained 48 active red, 7 yellow and 42 green lights across 97 signals. No page errors. Several pale sidewalk ends protruding across the asphalt remain visible.

## Cycle 350 — December 14, 2026

Fresh 1920 × 1080 production preview, sunny noon, City Hall Crescent at 335 m before the loop closes. Zero warmup, 90 s requested. The baseline stopped at (-36.8, -64.05) with car 29 directly ahead. A straight-line prediction alone also stalled. With turn prediction the sedan maintained 13.98 m/s as car 29 yielded at 0.7 m/s, then car 29 resumed, reaching 4.76 m/s at 24.97 s. The drive finished at 90.01 s with 1,048.54 m covered, maximum centerline offset 3.77 m, zero resets and no page errors. [Sampled traces](CITY_DRIVE_350.json) are rounded to two decimals.

The drive preceded a correction to the staged vehicle HUD. A follow-up at (510, 794) confirmed the staged driving mode, brake hint and hidden entry prompt. E restored the walking controls. The final view also shows a signal pole and paving near the junction around (-88, 448) that warrant a road clearance check.

## Cycle 349 — December 14, 2026

Production preview, 1920 × 1080 High, sunny noon. Surveyed Bayview Market Link, Ridge View Spur near the city boundary, Cinema Street and Golden Valley field lane 33. Maximum building corner errors stayed below 0.33 CSS pixels on radar and 0.045 on the atlas. Road midpoint errors stayed below 0.00004. Walked and drove from (510, 794) using W in four directions per mode. All eight travel headings agreed with both markers within 0.01 rad. No page errors. [Measurements](MAP_REVIEW_349.json)

Local screenshots in artifacts/playtests/cycle349 include the paired radar and atlas views. Comparing boundary-before.jpg with boundary-radar.jpg shows the turquoise gap closed while a grass shade change remains. At the collision-free pose (100, -140), bend-road.jpg and bend-fix.jpg show the raised paving patches cleared from the asphalt. The bend check followed the map survey. The four survey locations lie outside the boardwalk.

## Cycle 348 — Downtown and airfield endurance

Used the local production preview at 1920 × 1080 High, shadows on, noon and dry, on a browser-reported NVIDIA RTX 3080. Recorded three 150 s flights and 450 s of sedan driving. The same page stayed loaded. Each flight used keyboard throttle, climb and steering. Recovery and diagnostic relocation were used between legs. Five stopped or off-route drive attempts restarted with their recorded time and distance preserved. Vehicle placement jumps, loading and stationary checkpoint waits are excluded from route distance and timed legs. This run does not certify normal landings or traffic behaviour.

Across 79,005 frame intervals none exceeded 100 ms. No browser failures, game errors, context losses or dropped frame samples were reported. At local (−189, 200) all four settled readings had nine active chunks. With forced collection via Chrome DevTools Protocol, retained JS heap went from 192,358,132 to 193,536,908 bytes (+0.61%). Geometry counts were 382, 488, 488, 507 and texture counts were 37, 40, 40, 41. The heap target passed. Long-term GPU counts remain open.

See [raw measurements](MIXED_SOAK_348.json) and [instructions](CITY_DRIVE.md). Local evidence in `artifacts/playtests/cycle348/`. The initial camera at 552 m revealed patchy water near the bay. This recording precedes the camera precision and shared glazing lifetime changes. A 2 km follow-up flight observed zero disposals of the shared glazing geometry and reduced foreground striping at 550 m altitude. Distant coastline edges remain coarse. The full suite and production build passed.

## Cycle 347 — Five-minute Downtown drive

Production 5f07f5d, 1920×1080 High with shadows, sunny noon, browser-reported RTX 3080 via ANGLE D3D11 and Chrome 158 on Windows. The browser exposed 16 logical processors. The test used a fresh context, one initial sedan placement and keyboard events. Live traffic contact near the roundabout lowered vehicle condition to 86%. Peak centreline offset reached 5.07 m.

After 15 seconds of warmup the car travelled 3,986.6 m in 300.005 seconds. All 25,152 frame intervals were recorded. Median 12.5 ms (80 FPS), p95 16.7 ms, p99 25 ms. One interval exceeded 100 ms, with no established cause. No page errors or WebGL context loss were observed. The 301 one-second snapshots averaged 939 calls and 2.65 million triangles. The peak triangle sample was 3.59 million at local (254, 87). Active chunks ranged from 8 to 14 and sampled heap peaked at 741 MB.

The final sample was on the road at (113, −131). The local screenshot `artifacts/playtests/cycle347/finish.jpg` shows subsequent coasting onto the sidewalk and a possible roadside tree conflict. Recheck planting on the bend and traffic yielding at the roundabout. A seven-second follow-up on the instrumented build ended at zero speed, with 35 completed jobs reported and no page errors. The full suite and build passed, and the controller tests passed again after the braking change. Full summary in [CITY_DRIVE_347.json](CITY_DRIVE_347.json).

## Cycle 346 — Cinema Street to Sunset Cinema

Production preview at sunny noon, first person, 1920×1080. Compared the Cycle 345 camera at (963, −619), then relocated to the far sidewalk at (973.025, −627.379). Used forward movement and sprint along the promenade, turned at the plaza and walked up to the exterior doors. All 234 on-foot collision probes were clear along three lines through the main walk. The exterior is the scope of this check.

Local evidence in `artifacts/playtests/cycle346/review.jpg`. The first run showed detached lamp heads and visible ground beneath the wall. Repeated the approach after the geometry fixes and checked the reverse view. Wider Neon Mile coverage and the timed drive remain open.

## Cycle 345 — Window visibility at High

Repeated the twelve Cycle 344 street positions at sunny noon in the production preview, 1920×1080 with shadows. All settled with nine active chunks, zero pending jobs and clear on-foot probes. No browser errors. Every view submitted fewer triangles. The mean fell from 2,489,277 to 2,349,028 (5.6%). Draw calls averaged 819.75, previously 821.5. No missing window rows were apparent in the contact sheet or after walking forward and turning near the last Cinema Street position.

Local evidence in `artifacts/playtests/cycle345/after.jpg` and `turn.jpg`. The turn near (963, −619) at yaw 2 shows a broad grassy area between the crosswalk and cinema. Investigate the block boundary and pedestrian connection before visual acceptance. The camera turn was a spot check, with no sustained frame timing measurement.

## Cycle 344 — Through roads at Market Avenue

The twelve Cycle 343 production viewpoints settled with nine active chunks each, empty queues and no page errors. All on-foot probes were clear. At High with shadows the means were 821.5 draws and 2,489,277 triangles. Market Avenue views 1–3 now show uninterrupted lane markings where vegetation and paths crossed the roadway. A nearby trunk still obscures parts of two Cinema Street views. Local contact sheet in `artifacts/playtests/cycle344/after.jpg`.

On-foot centreline probes at 1 m intervals along 100 m of the Downtown–Port truck route returned zero blocked samples out of 101. Vehicle driving remains unverified. The ten-face 1 m gap audit still passes after programming credits. Visual acceptance remains open.

## Cycle 343 — Market Avenue and Cinema Street

Six first-person views per street spaced 20 m apart, sunny noon, pitch 0.19, 1920×1080 High. The positions use the block-facing sidewalk and yaw values exported by `scripts/urban-review-views.mjs`. Each capture used diagnostic relocation followed by a streaming check. All twelve on-foot probes were clear. The first contact sheet replaced the game DOM after capture, causing null-element errors. The final run assembled thumbnails in a separate page and reported no errors. Local files are in `artifacts/playtests/cycle343/` including overview.jpg, after.jpg, individual views and gaps.json.

| Street | Station m | Calls before | Calls after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Market Avenue | 38 | 947 | 867 | 2957850 | 2824910 |
| Market Avenue | 58 | 888 | 814 | 2664072 | 2559370 |
| Market Avenue | 78 | 878 | 832 | 1987916 | 1956568 |
| Market Avenue | 98 | 926 | 837 | 3511911 | 3378965 |
| Market Avenue | 118 | 858 | 793 | 2647604 | 2572336 |
| Market Avenue | 138 | 891 | 821 | 2740874 | 2658074 |
| Cinema Street | 145 | 907 | 827 | 2625565 | 2556855 |
| Cinema Street | 165 | 923 | 833 | 2521386 | 2450900 |
| Cinema Street | 185 | 840 | 769 | 2049791 | 1996583 |
| Cinema Street | 205 | 966 | 884 | 2567653 | 2524193 |
| Cinema Street | 225 | 918 | 834 | 2747908 | 2678400 |
| Cinema Street | 245 | 825 | 756 | 2072075 | 2012697 |

Mean draw calls fell from 897.25 to 822.25. Mean submitted triangles fell from 2,591,217 to 2,514,154. These are single frames at fixed viewpoints, not sustained frame rates. Neither average meets the suggested budget. Dynamic traffic can change the exact totals.

Downtown view 6 shows the apartment decks attached after the fix. Views 1–3 still show broad dark surfaces mixed with planting. Neon Mile has connected walks, benches, lamps and beds, with trees obstructing parts of the first two views. The 1 m audit reported zero unprogrammed gap area on all ten faces after its programming credits. The visual gate remains open.

## Cycle 342 — Lantern Court follow-up

Production preview on 4196, High with shadows, sunny noon, 1920×1080 first person. Repeated Neon Mile views 5 and 6 at (957, -655) yaw 2.618 and (964, -672) yaw 2.007. Captures are local in artifacts/playtests/cycle342/lantern-05.png and lantern-06.png. Both reported 1,224 meadow flower clusters, 1,298 grass clusters, 153 court clusters and no page or console errors. View 6 shows the repaired bed walls and rims. The foreground tree at view 5 remains. The photo frame was hidden outside photo mode.

Syntax check, production build and 44 focused tests passed. No full-suite rerun or sustained performance measurement this cycle. Two views leave the wider Downtown and Neon Mile visual gate open.

## Cycle 341 — Custom pin and GPS cost

In a fresh production session on 4196 a click at 43% across and 36% down the atlas canvas selected a custom pin. The route measured 10.2 km across 19 distinct road IDs. A second click cleared it. No page errors. Syntax, production build and 123 focused road, mission, world and map tests passed after the Cycle 340 full suite.

Node benchmark with 240 consecutive origins spaced 0.5 m east from the Neon Mile entry toward West Cape Lighthouse took 395, 367, 362 ms before and 25, 15, 15 ms after. Total route distance matched to within 0.000001 m. This isolates route planning and does not measure render performance.

## Cycle 340 — Traffic and activity board

One isolated production session on 4196 sampled 105 traffic vehicles and nine crossing sites. Across six snapshots the completed crossing count rose from zero to seven. One driver yielded at a crossing, up to three reported following a queue and all sampled vehicle positions and speeds were finite. The pause board read 0/8 regional routes complete on a fresh save. No page exceptions were observed.

The full npm test suite, syntax check and production build passed. Deterministic tests cover a three-car queue stopping and restarting, adjacent and elevated lanes, a painted stop bar, pedestrian gap selection, a bridge and underpass dispatch graph, search countdowns and an activity record round trip. No extended escape, full mission playthrough or sustained performance claim follows from this short session.

## Cycle 339 — Neon Mile contact and geometry audit

Production preview on port 4196, isolated session. Probed parcel-v2-local-neon-mile-lantern-row-14--1 at legacy X 882, yaw 0. The car contact boundary was Z -849.636 m. A diagnostic start at -848.936 m and 3.6 m/s reached -849.172 m at 100% condition. Resetting to the start at 6 m/s stopped the car at -849.614 m with 86% condition. No page exceptions. The preview was closed.

Full npm tests, syntax check, production build and alignment audit passed. The audit checked 3,315 parcels, 8,021 components, 32,084 inset corners, 229 roads and 65,578 source trees. This checks static data and index coverage. Streamed visibility, screen pixels, aircraft flight and extended driving need separate evidence.

## Cycle 338 — Patrol and layout fallback

On local port 4196 a traffic witness near legacy (892, -891) triggered one star after Q. Six distance samples were 63, 52, 41, 30, 21 and 21 m. Relocation to the lake led to search, then zero stars and zero active patrols. No page exceptions were reported. Diagnostic relocation does not test driving escape.

Two fresh 1920×1080 contexts reached layout readiness at 4.94 s with the generated asset and 16.88 s when the asset was deliberately blocked. No page exceptions occurred. The build and full npm suite passed. Test contexts and preview processes were closed.

## Cycle 335 — final integrated spot check

- Entered the local preview on port 4178 at 1920×1080, High quality, then waited 30 seconds for streaming before capture. Screenshot: `artifacts/playtests/cycle335/final-integrated-1920x1080.png`.
- The Neon Mile street view retains detailed facades, sidewalk paving, road markings and planted frontage. This one view does not satisfy the six-view Downtown/Neon Mile visual gate.
- The browser page became `about:blank` during the final runtime/console probe; no runtime metrics or clean-console result is claimed. All browser tabs were closed afterward.
- Source and deterministic verification are recorded in Cycle 335 of `docs/ITERATION_LOG.md`. A13 geometry audit passes its 10-face ≤100 m² criterion; `visualGatePassed` remains false. No acceptance row advances.

## Cycle 333 — tree LOD recovery and A13 geometry review

- **Setup and startup:** Fresh isolated browser context, local preview at `http://127.0.0.1:4178/`, High visual quality selected, sunny/noon. The cold-start measurement used a 1614×799 viewport. The session started at `(863.6, -721.8)`. It measured 12.76 s urban-layout planning, 17.97 s worker response, and 18.43 s installed readiness against the 15 s target. Twelve active chunks settled with no pending chunk or incremental jobs. This remains a startup miss.
- **Tree LOD diagnosis and fix:** At Neon Mile, the live probe originally reported 356 active tree records but 0 full/mid/far tree LOD chunks and no tree meshes. Terrain activation queues tree LOD before the chunk has passed asynchronous renderer setup; the queue can reject that job while the chunk is still pending, and no later transition occurs because the visibility LOD already matches. `retryMissingTreeLodBuilds` now retries missing tree work immediately after activation. Post-fix live state reports 12 full-detail tree chunks, 242 tree LOD build steps, 0 pending chunk/LOD/incremental jobs, and High quality. Buildings, facades, materials, shadows, LOD policy, and view range are unchanged.
- **Visual review:** Captured first-person views at `(957, -655)` / yaw 2.618 and `(964, -672)` / yaw 2.007, High quality, sunny/noon, with 12 active chunks and no pending work. The two views are `artifacts/playtests/cycle333/a13-six-view/neon-mile-05-tree-lod-fix-high-1920x1080.png` and `artifacts/playtests/cycle333/a13-six-view/neon-mile-06-tree-lod-fix-high-1920x1080.png`. The corrected trees and connected approach path render, but broad lawn remains; the N06 view has a very close foreground trunk. These are two updated Neon Mile samples, not the full 12-view review, so A13 visual acceptance remains Fail. The console-log query did not return the game page; console status is not claimed.
- **A13 geometry audit:** `node scripts/audit-urban-a13-gaps.mjs` ran at the required 1 m resolution on 10 review faces. It exits 0 with `meets100m2GapLimit: true`, all 10 `largestUnprogrammedGapM2` values at 0, and `visualGatePassed: false`. The audit’s path/planting/amenity evidence does not replace visual review of large open areas.
- **Validation:** Full `npm.cmd test` exits 0, including the deterministic layout SHA-256 `7cfdaad37c5fb43818dadc917bf4b8dda871daaaf98dd5ee534744072cc674b3` and the new retry regression (3/3). `npm.cmd run build` exits 0 (158 modules; existing Vite advisory for the >500 kB JavaScript bundle). `node --check src/main.js` exits 0. Focused Neon Mile courtyard tests pass 11/11. No barrier location was supplied; the user thinks that issue may be fixed, so it remains unverified. Live map parity, bridge/slope drive, full six-view visual review, five-minute drive, and 15-minute soak remain open. No acceptance rows advance: overall stays 50%, weighted traceability 48%.

## Cycle 332 — A13 six-view review and source-verified vehicle fix

- **A13 setup:** Captured six Downtown and six Neon Mile street-level views at 1920×1080, High quality, first-person. All views settled with 9–12 active chunks and no pending chunk jobs. Browser console errors/warnings: 0/0. Screenshots are in `artifacts/playtests/cycle332/a13-six-view/`.
- **A13 result:** Visual gate **Fail**. Downtown views 1–5 lie in `urban-block-cb6773c1` (7,654.7 m²; 7,024.7 m² after parcels), which previously had only five beds and a sparse generic furnishing plan. Downtown 6 lies in audited `urban-block-7e7b1c8b`; its 1 m audit found a 578 m² largest raw open component and 9,906 m² of turf despite zero credited programmed gaps. Neon views 1–4 lie in Marquee Square (`urban-block-1cbeeaab`), a 6,945.7 m² forecourt with broad lawn and pavement. Neon views 5–6 lie outside extracted urban faces. These differences show the prior eight-face audit was not sufficient to represent the 12 visual samples. The captures precede the implementation below and are not post-fix evidence.
- **Implementation:** Route the Downtown review face through the A13 path and planting pipeline while retaining the exact prior generic tree, flower, and sculpture placements as clear obstacles. The face now has 22 trees, 100 flower clusters, 32 beds, 4 lamps, and 2 sculptures, versus 11 trees, 47 flower clusters, 5 beds, 1 lamp, and 1 sculpture. Add a 1.5 m connected interior promenade through Marquee Square, checking every new path quad against the face, buildings, roads, and all 55 existing fixtures. Correct wheel spin to use `VEHICLE_WHEEL_RADIUS_METERS * activeVehicleClass.heightScale` for the rendered tire radius. Building models, materials, lighting, shadows, LOD, and view distance were not reduced.
- **Source checks:** Map parity files pass 18/18 (`map-render-parity`), 4/4 (`minimap-building-index`), and 19/19 (`map-geometry`); live canvas comparison remains unavailable, so U02 stays Partial. Vehicle wheel motion passes 3/3 across all vehicle classes and reverse; tire geometry 2/2 and vehicle surface-pose checks pass. Downtown face clearance passes 2/2; Marquee promenade 5/5; A13 face pool and public-surface tests pass. Worker-layout deterministic output is pinned at 8,462 furnishing features and SHA-256 `a81df59d46d9bf481a8035061138b55a5172f14a96391ccf0531c1fde440f0f3`.
- **Validation and live-review blocker:** Full `npm.cmd test` exits 0, including the new Downtown, Marquee, and wheel tests. `npm.cmd run build` exits 0 (157 modules; existing Vite advisory for the >500 kB JavaScript bundle). The MCP Playwright backend repeatedly returns `Browser is already in use ... use --isolated`; the attempt to close the browser returns the same error. The repository has no local Playwright package, so no post-change screenshot or live wheel motion measurement was possible. The six-view reviewer reports closing its isolated context; its tab list showed only `about:blank`. The primary could not independently list or close tabs while the backend remained locked and created no new tab. Keep visual/gameplay gates open.
- **Status:** A13 remains Partial and U02 remains Partial. No acceptance rows advance; overall remains 50%, evidence-weighted 48%. The full A13 screenshot review identifies large visible turf and pavement gaps; no new 1 m² audit for the expanded coverage set was run. Wheel spin is source- and unit-test-corrected but awaits live validation. Bridge/slope, live traffic, five-minute drive, and soak checks also remain open. Cycle 332 implementation and reports are local and unpublished pending post-change Playwright review; last verified remote head is `e46db6b2e65477b058316ea79d08763e53b9d25e`.

## Cycle 331 — Neon Mile Lantern Court placement and visual spot check

- **Setup:** Local preview at `http://127.0.0.1:4178/`, 1920×1080, High quality, sunny/noon, first-person at Neon Mile `(963.6, -671.9)`. The approach view settled, and the courtyard in chunk `27:27` reports built. Browser console errors/warnings: 0/0. I used one isolated Playwright tab and closed it after capture; the preview server remains running.
- **Change:** Added a detailed 14×18 m public court beside the Neon Mile approach, with a fountain plaza, five layered beds, three trees, benches, lamps, boundary edges, and a connector to the existing sidewalk. After the first High-quality view showed turf beyond the court, extended the path through a tested clear 8×14 m lawn area with a transverse walk, three more beds, two trees, a bench, and a lamp. Renderer support handles multiple plaza surfaces and the new plan is included in the urban-face exclusion list. The first court placement was rejected after a corrected rotation-frame check found a parcel overlap; the final center is legacy `(956, -696)`. Geometry tests model rendered building frontage shift and depth allowance, roads, landmarks, tree canopies, paths, and obstacles.
- **Visual review:** `artifacts/playtests/cycle330/neon-mile-06-court-final.png` shows the initial court. The latest `artifacts/playtests/cycle331/neon-mile-06-court-extension.png` shows the extended walk and planted beds with detailed building shells and facades intact. Broad turf still dominates, so this single Neon Mile viewpoint does not pass the six-view A13 visual acceptance gate.
- **Audit and validation:** The prior 1 m² `artifacts/playtests/cycle330/a13-gap-audit.json` reports `meets100m2GapLimit: true` on all eight audited faces and `visualGatePassed: false`; it does not cover the regional approach extension. Focused courtyard tests pass 11/11; the full `npm.cmd test`, `npm.cmd run build` (156 modules; existing Vite advisory for the >500 kB JavaScript bundle), and CRLF-aware diff check pass. Console errors/warnings: 0/0. Building geometry, facade detail, materials, High quality, shadows and LOD were not reduced.
- **Status:** No acceptance rows advance. Overall remains 50%; evidence-weighted progress remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail). The barrier concern has no reproducible location and remains unverified; map parity, full bridge/slope driving, traffic behavior, five-minute drive, and soak remain open. Active-work cutoff: December 15, 2026 at 23:59 America/New_York.

## Cycle 307 — A13 planner, public-surface performance, and High-quality runtime check

- **Setup:** Fresh High-quality local preview at 1920×1080. A Playwright review page was isolated from the user's default browser context. The screenshot was recaptured at Neon Mile `(870, -756)` with the first-person camera after removing the player-blocked capture from the evidence set. Console report: zero errors and zero warnings.
- **Visual review:** The captured view shows detailed multi-story facades, storefronts, sidewalks, asphalt, markings, and planted frontage. Remaining visible issues include broad turf/setbacks, angular repeated planting, and some close foreground obstruction. This is one location and does not satisfy the six-view Downtown/Neon Mile review. High quality and building geometry were retained.
- **Runtime:** One cold sample reports first frame 5.79 s, urban-layout worker planning 19.15 s, worker response 23.99 s, install at 24.33 s, 9 active full-detail chunks, 0 pending chunks, 768 draw calls, and 2,788,267 triangles. A separate 5 s stationary sample reports 7.6 ms frame work and 15.4 ms maximum with no slow-frame samples. These are isolated samples, not paired startup data or a moving-drive/soak pass. Frustum telemetry recorded 806 culled of 835 world batches; no invalid bounds or unregistered wide instanced meshes were reported.
- **A13:** The corrected 1 m audit reports maxima `[476, 1708, 1470, 945, 240, 1818, 894, 466]` m² (8,017 m² sum), 1,584 residual garden beds, 9 connector routes, and 863 meadow quads. The 100 m² connected-open-area threshold still fails on all eight faces, so A13 remains Partial. The planner graph metric is diagnostic only; it is not the acceptance result.
- **Road surfaces:** The fresh audit passes for 229 roads and 8 bridges, with no above-target grades, invalid bridge endpoints, or invalid surface profiles.
- **Validation:** Full `npm.cmd test`, `npm.cmd run build`, `node --check src/main.js`, and CRLF-aware diff check pass. Build transforms 146 modules and retains Vite's existing large-bundle advisory. The dedicated A13 audit exits nonzero as expected because its acceptance threshold remains unmet.
- **Evidence/status:** `neon-mile-high-first-person-1920x1080.jpg`, `neon-mile-runtime-final.json`, `urban-a13-audit.json`, `road-grade-audit.json`, and `manifest.json` are in `artifacts/playtests/cycle-307/`. No acceptance score advances; overall/weighted estimates remain 50%/48%.

## Cycle 306 — earlier High-quality runtime and roundabout spot check

- **Setup:** Started an isolated local page on Vite at 1920×1080, with High visual quality and pixel ratio 1.25. Screenshots are `artifacts/playtests/cycle-306/high-quality-neon-mile-1080p.png` and `san-amaro-roundabout-live.png`; the user’s blank/default tab was left untouched.
- **Neon Mile:** Facade panels, lit windows, storefront signage and awnings, planters, sidewalks, black asphalt and yellow markings remain visible in the High-quality view. This is one location and does not satisfy the specification’s six-view A13 review.
- **San Amaro:** The saved screenshot predates parcel and destination clearance. Follow-up implementation moves the destination landmark to the perimeter, excludes the raised island apron from regional building placement, and adds the island landscape centerpiece. Focused parcel, landmark, and collision tests pass. Cycle 307's fresh live visual review covers Neon Mile only, so it does not claim a new roundabout screenshot review.
- **Loading/frame sample:** First frame rendered at 6.264 s. The layout worker planned for 21.394 s, responded at 26.686 s, and finished installation at 27.083 s (max install slice 7.8 ms; 9 active chunks). A spot read reported 803 draw calls and 2,713,616 triangles. This single cold run is not a controlled performance comparison or a long-drive result.
- **A13:** The latest 1 m audit reports maxima `[833, 809, 728, 1796, 247, 3280, 976, 858]` m²; the 100 m² requirement still fails. Full data: `artifacts/playtests/cycle-306/urban-a13-audit.json`.
- **Conclusion:** High visual quality remains selected, but visual acceptance is not complete. Continue the A13 design, roundabout clearance, global junction, performance, and live-parity checks before advancing status.

## Cycle 305 — Downtown road overlap and San Amaro roundabout

- **Road diagnosis:** A legacy boardwalk surface and inset sat above the regional asphalt through seven active road corridors, causing the Downtown roadway to look beige. High-quality raycasts before the change found the boardwalk tops at Y 0.055/0.075 m and asphalt at Y 0.035 m; the asphalt material was already correct.
- **Road result:** Regional road vertices now clear those slabs and road markings sit slightly above pavement; vehicle collision and pose use the same road height, and on-foot support checks actual generated sidewalk/apron quads. A live High-quality check at the overlap measured asphalt at Y 0.075 m, yellow marking at Y 0.095 m, and matching player support at Y 0.075 m. Sidewalk support measured Y 0.11 m over the outer slab; at an ordinary Neon Mile sidewalk, the collision probe terrain height was Y 0.2570 m and grounded support was Y 0.3670 m. A one-second actual W sedan drive moved 8.94 m while remaining at Y 0.075 m with 100% condition. High visual settings and material quality are unchanged. The after screenshot is `artifacts/playtests/cycle-305/downtown-road-overlap-after.png`; a separate before screenshot was not retained.
- **Junction result:** San Amaro's uncontrolled six-arm airport node is replaced with a marked six-gate roundabout, collidable central island and yielding controls. The airport road-grade/connectivity audit passes. Current NPC routes do not use the airport, so the traffic-yield behavior has unit coverage but was not exercised by live NPC traffic. Oversized junctions outside this location remain open.
- **Second junction result:** The Ocean Drive causeway landing at `(2900, 2700)` now has four approaches: East Marina Drive joins Oceanfront Avenue at a separate nearby node. The zero-height causeway endpoint participates in the signal plan; bridge interior crossings remain excluded. The global diagnostic still finds 19 nodes with more than four approaches.
- **A13 result:** The 1 m audit reports largest unprogrammed areas `[833, 809, 728, 1796, 247, 2199, 976, 858]` m². The 100 m² limit still fails on all eight reviewed faces. A13 remains Partial. Full audit and run metadata: `artifacts/playtests/cycle-305/urban-a13-audit.json` and `manifest.json`.
- **Loading:** One cold High-quality sample rendered the first frame at 6.29 s and installed the urban-block layout at 29.98 s (worker response 29.57 s, nine active chunks). This is not a controlled performance comparison and does not establish a speed improvement.
- **Validation:** Full `npm.cmd test`, `npm.cmd run build`, and `npm.cmd run audit:road-grades` pass. The A13 audit exits nonzero as expected while the measured gaps exceed the specification limit. The build retains Vite's existing bundle-size advisory. No completion or acceptance percentage advances.

## Cycle 299 — Six-view Downtown and Neon Mile review

- **Setup:** Isolated Playwright page at 1920×1080 with High quality, first-person camera, clear noon. The six sample coordinates passed the live on-foot collision probe before capture. The test page was closed afterward; the existing default game tab was left open.
- **Neon Mile views:** `(790,-700)` and `(750,-680)` show large courtyards with planted islands, trees, paver paths and surrounding detailed facades; `(870,-756)` shows a curved commercial street, storefront signs, sidewalks, road markings and frontage planting. The open spaces read as designed courtyards, though the planting/path layout is angular and repeated.
- **Downtown views:** `(-280,220)` and `(-180,120)` show road/crosswalk junctions, surrounding mid-rise storefronts and landscaped frontage; `(-260,300)` shows a broad planted public space with tree islands and connected-looking paved paths. The view set retains substantial facade detail. Some frames include close foreground vegetation or a pole that obstructs part of the view.
- **Controls/map:** At `(-260,300)` with camera yaw 0.5, a short D input moved about 0.0156 m along camera-right and A returned to the start point. This verifies direction only, not movement speed. The regional atlas places the player marker in Downtown, but no exact map/building parity or four-cardinal arrow test was completed.
- **A13 status:** Six visual samples are now recorded, but the last 1 m audit still reports largest gaps `[825, 998, 734, 2100, 253, 2871, 1939, 864]` m², all above 100 m². The review does not advance A13 beyond Partial. Full gap reduction, road-barrier checks and moving-drive/soak remain open.
- **Evidence:** `artifacts/playtests/cycle-299/neon-mile-gap-01.jpg`, `neon-mile-street-02.jpg`, `neon-mile-courtyard-03.jpg`, `downtown-market-01.jpg`, `downtown-market-02.jpg`, `downtown-market-03.jpg`, and `map-downtown-player.jpg`.

## Cycle 291 — Adaptive A13 paths and residual planting sites

- **Change:** Added a bounded irregular route mesh to broad Downtown/Neon faces, deterministically sampled safe residual planting locations, increased A13 garden-bed coverage targets, and reserved existing bed/island/amenity footprints before routing. Building shells, facade detail, shadows, and High-quality rendering settings are unchanged.
- **Validation:** Full `npm.cmd test`, production build, and both dedicated gap-site tests pass. The exact 2 m audit completes in 3.57 s (1.62 s reservation) but still fails the ≤100 m² gate on all eight faces. Largest remaining connected gaps are 2,732, 1,752, 3,380, 3,300, 504, 6,708, 3,524, and 1,220 m². Compared with Cycle 290, six improve and two regress; the sum falls 16.1% to 23,120 m². The deterministically generated sites are tested for face, parcel, path, road/sidewalk, and minimum-spacing clearances.
- **Runtime/visual review:** Fresh 1920×1080 High view at Downtown legacy `(-320, 85)`, clear day, 9 active chunks, 0 pending chunks, and 0 console errors. First frame: 5.05 s; worker planning: 8.97 s; worker response: 13.22 s. This is one sample, not a performance pass. The screenshot retains large open turf and repeated angular paths/planter islands, so the A13 visual gate remains open.
- **Status/evidence:** A13 remains Partial; no acceptance status advances. Overall estimate remains 50%, weighted traceability remains 48%. Screenshot: `artifacts/playtests/cycle291/downtown-a13-high-1920x1080.png`.

## Cycle 288 — A13 path visibility and planting reservations

- **Review:** One live High-quality Downtown view at 1920×1080. Connected paver strips are now visible after correcting reflected-coordinate winding; landscape beds and shade trees render around them. The view still contains broad green turf, so this is not an A13 visual pass.
- **Runtime:** The A13 layout worker completed in 9.3 s with 9 active chunks. Browser console errors/warnings were 0/0 after the fresh load. High quality was active.
- **Coverage:** The deterministic production-shaped benchmark reports planted-bed area of 12.0%, 10.0%, 12.2%, and 12.2% on the four Downtown Market faces. These numbers do not measure largest connected open patches. A fresh raster audit against the 100 m² limit and the six-view Downtown/Neon survey are still required.
- **Validation:** Full `npm.cmd test`, `npm.cmd run build`, deterministic furnishing benchmark, and `git diff --check` pass. Building/facade detail was not reduced.
- **Screenshot:** `artifacts/playtests/cycle288/downtown-a13-path-winding-high-1920x1080.jpg`.

## Cycle 287 — Streamed road-tile recovery and Neon Mile A13 path planning

- **Change:** Kept road-tile incremental jobs valid while their exact owning chunk is pending activation or active. Added a regression for pending-chunk ownership. For the A13 faces, planned connected interior paths before furniture placement so planting obstacles cannot disconnect those corridors.
- **Runtime:** At legacy `(871.115, -755.529)`, a 1920×1080 High-quality Neon Mile view settles with 9 active chunks, all 9 road-tile stages built, 36 regional road meshes, 471 road-build steps, no queued incremental work, and 0 console errors/warnings. Asphalt, sidewalks and road markings appear in the formerly bare green corridor. Compressed screenshot: `artifacts/playtests/cycle287/neon-mile-lantern-row-road-tiles-high-1920x1080.jpg`.
- **Automated checks:** Full `npm.cmd test`, `npm.cmd run build`, the road-stage regression test, main-script syntax and CRLF-aware diff checks pass. The production-shaped furnishing benchmark completes in 8,548.7 ms, plans 587 path segments / 2,585 quads, and matches SHA-256 `5c84e92d47b771c88c14ed6fe4648614d7be27d3f6c742ffa6c7fd4e81b543ed`.
- **Severity / requirements / next step:** High-priority road-surface rendering defect fixed for streaming chunks; A13 remains a high-priority visual gap (`A13`), with road-to-ground accuracy (`W10`) and sustained performance (`T02`) not closed by this sample. Expected: active Neon Mile streets render pavement/sidewalk geometry and designed A13 routes remain clear. Observed: all 9 active chunks build road tiles, while bare storefront setbacks and multi-thousand-square-metre block gaps remain. Next: integrate paths and layered public frontage design into the unbounded Neon Mile strip, then repeat the six-view Downtown/Neon and exact 100 m² audits. A cold render sample reached 223.4 ms, so this is not evidence of smooth driving or a performance-gate pass. Building shells, facade detail, shadows, and visual-quality settings are unchanged. No acceptance status advances; A13 remains Partial and weighted traceability remains 48%.

## Cycle 286 — Coarse Downtown turf-gap audit

- **Method:** Sampled four Downtown Market Avenue faces on a 5 m grid, removing parcel footprints, planned furnishing footprints, and authored path corridors before measuring connected open cells.
- **Estimate:** Largest open turf components are approximately 19,475, 10,525, 12,200, and 19,150 m². The result is coarse and omits some hardscape classification, so it is diagnostic rather than a final A13 acceptance measurement. The visual and numeric evidence both show a large gap remains.
- **Cause/next step:** The ground-cover generator explicitly excludes `legacyCore`, and current face paths only connect the access points to a central hub. Plan an interior path and planting network with clearances; A13 remains Partial and traceability remains 48%.

## Cycle 285 — Downtown Market Avenue planting coverage

- **Change:** Increase Downtown-targeted landscape-bed footprints to 8.4×5.8 m, target up to 56 beds at one per 400 m² of open residual, and use a 3 m planning grid. Placement still checks roads, paths, parcels, and other features; High-quality shells and facades are unchanged.
- **Planner:** The four reviewed faces reach 10.0–11.9% planted-bed footprint coverage. The production-shaped 2,116-feature plan takes 2,102.9 ms and matches SHA-256 `5fc6e6d5091d73ac15a9996708b4adca15cc902de6de8a9759ebcfad93fe6148`.
- **Runtime:** High-quality first-person, 1920×1080 CSS capture at legacy `(-263.716, 317.433)`, Downtown. Nine chunks settle at full detail with zero pending chunk, LOD, or incremental jobs. Console errors/warnings: 0/0. Screenshot: `artifacts/playtests/cycle285/downtown-market-beds-high-1920x1080.png`.
- **Validation/limits:** Full tests, production build, and deterministic benchmark pass. The screenshot shows more/larger beds but a broad turf gap remains. No A13 gate advances; six-view and 100 m² gap audits remain outstanding, A13 is Partial, and weighted traceability is 48%. Planner timing rose from Cycle 283's 1,458.2 ms to 2,102.9 ms; no loading-speed claim is made.

## Cycle 284 — Downtown region-label correction

- **Change:** Replace legacy local-coordinate district cutoffs with nearest shared world-region center lookup. The Cycle 283 Downtown Market Avenue review point had been incorrectly labeled Port Azure.
- **Runtime:** Isolated 1920×1080 CSS, High-quality first-person view at legacy `(-263.716, 317.433)` now displays DOWNTOWN. Streaming settles at 9 full-detail chunks with 0 pending chunks, LOD transitions, or incremental jobs. Browser console errors/warnings: 0/0. Screenshot: `artifacts/playtests/cycle284/downtown-market-avenue-high-1920x1080.png`.
- **Validation:** Full `npm.cmd test` and `npm.cmd run build` pass; focused region-label tests pass 4/4; source syntax and CRLF-aware diff checks pass.
- **Limits/status:** This view still has broad open turf and does not complete the six-view Downtown/Neon survey or 100 m² gap audit. No acceptance gate advances; A13 remains Partial and weighted traceability remains 48%.

## Cycle 283 — Downtown furnishing extension and existing high-detail tree models

- **Changes:** Expanded A13's dense layered planting plan to four large Downtown Market Avenue occupied-block residuals. Urban-block trees now instance the existing region-aware species geometries and reuse their tapered trunks, canopy/branch construction, seeded size variation, wind shader and LOD assets. Building shells, facade detail, shadows and quality settings are unchanged.
- **Planner/runtime:** The deterministic plan contains 2,116 furnishings (596 trees) in 880 batches / 8,869 component instances; its SHA-256 is `075a176f830315f5c6d20ebe2ef9504c4ffadc9db7e866d26ad9a3795278ba80`. Planner benchmark time was 1,458.2 ms. A 1920×1080 CSS, High-quality first-person smoke view at `(-263.7, 317.4)` is labeled Port Azure. The settled view reports 9 full-detail chunks, no pending terrain/chunk/LOD work, 912 render calls and 2,372,090 triangles; browser errors/warnings are 0/0. Screenshot: `artifacts/playtests/cycle284/market-commons-trees-high-1920x1080.png`.
- **Validation:** Full `npm.cmd test` passes, including furnishing plan and tree selection suites (12/12 and 6/6); the deterministic furnishing benchmark matches the updated 2,116-feature hash. `npm.cmd run build` passes (140 modules; 1,280.84 kB JS / 375.28 kB gzip; existing Vite large-chunk advisory). `node --check` and CRLF-aware `git diff --check` pass.
- **Limits/status:** The rendered sample is Port Azure, not an A13 Downtown/Neon review. It shows planted islands and species trees but retains broad open turf; no contiguous 100 m² gap audit or six-view survey was completed. The planner benchmark does not prove smoother loading or driving. A13 stays Partial, weighted traceability stays 48%, and no acceptance gate advances.

## Cycle 282 — Streaming headroom correction and startup warm-up check

- **Change:** Restored zero scheduled iterator steps when measured frame headroom is exhausted, as required by the spec; removed Cycle 281's 1 ms fallback. Added asynchronous compilation of currently reachable scene shader programs before the animation loop. High-quality geometry, materials, shadows, LOD, and quality settings are unchanged.
- **Runtime:** A fresh High-quality session prepared 21 shader programs before animation. The first scene render still reached 203 ms and initial terrain-chunk activation reached 133.8 ms. Real W input in the car for 2.2 seconds moved it about 23.5 m; no additional slow-frame sample appeared in that brief drive. This is not a controlled before/after comparison or the required five-minute drive benchmark.
- **Validation:** `npm.cmd test`, `npm.cmd run build`, `node --check src/main.js`, and CRLF-aware `git diff --check` pass. Console errors/warnings were 0/0. The temporary isolated browser tab was closed; the existing blank tab was left alone.
- **Status:** No acceptance gate advances. The startup warm-up has not demonstrated removal of frame spikes. A13 remains Partial; weighted requirement traceability remains 48%.

## Cycle 281 — Furnishing planner performance and incremental queue progress

- **Change:** Indexed per-face furnishing polygon queries while keeping exact containment/clearance behavior and stable output. Added an output-hash benchmark. Pending incremental detail work now receives a bounded 1 ms heartbeat on the existing 100 ms LOD scan cadence when the frame budget is exhausted. Building geometry, facades, shadows, LOD, and visual-quality settings are unchanged.
- **Planner parity:** Production-shaped benchmark across 67 designed faces and 64 public path plans now takes 1,222.1 ms, down from 7,909.8 ms (about 85% faster). It still plans 1,732 features with identical per-kind/per-region counts and SHA-256 `8f7ce8474ceff0eb71cfc8ef2e8d59311ab306580bc35f7b27c4bc8e03c641e4`. Public-path planning remains about 2.05 s with 97 routes / 5,100 quads and its prior hash.
- **Runtime:** Fresh isolated High-quality review at local `(24,18)` produced 8 active chunks, 0 pending terrain chunks, and drained 26 incremental detail jobs within one second after setup. Final observed frame work was 7.4 ms after warmup; shader compilation reached 341 ms and terrain activation reached 153 ms. Browser console errors/warnings were 0/0. This is a settled static neighborhood sample, not a moving-drive performance acceptance test; the fallback branch itself is verified by the streaming-policy regression, while this run had normal measured headroom.
- **Tests/build:** Full `npm.cmd test`, focused streaming-policy tests (8/8), deterministic furnishing benchmark, and `npm.cmd run build` pass. Build remains 140 modules with the existing Vite large-chunk advisory.
- **Limits/status:** The garden still shows broad pale paving and angular planting. A13 remains Partial, traceability remains 48%, and no acceptance gate advances. Startup shader hitches, smooth driving, six-view Downtown/Neon review, 100 m² gap audit, and map/collision/barrier reports remain open.

## Cycle 280 — Keep the Civic Plaza landmark clear of Civic Circle Garden

- **Finding and change:** A four-heading foot-input probe at legacy `(24,18)` initially reported no movement because the generated Civic Plaza landmark occupied the player's position: its 42×38 m footprint overlapped the authored garden. Landmark placement now reserves the garden boundary plus the landmark half-diagonal and 5 m. The tower stays full size and moves outside the public garden; no building quality setting or mesh detail changed. A regression enforces this clearance and is part of `npm.cmd test`.
- **Runtime validation:** After regeneration, the collision probe at `(24,18)` reports walkable and unblocked with no building, planter, tree, or vehicle blockers. Actual A and D key inputs from that position were checked at four cardinal camera headings; all eight moves followed screen-left/screen-right correctly. Browser console errors: 0. This is a control and collision check, not an A13 visual pass.
- **Limits/status:** The four-heading check covers on-foot movement only; vehicle steering remains unverified. The six-view Downtown/Neon survey and 100 m² gap audit remain open. A13 stays Partial and weighted traceability stays 48%.

## Cycle 279 — Public path planner spatial indexing

- **Change:** Index face polygon edges by 16 m bands and reuse cached parcel-footprint indexes for immutable regional parcel data. Keep exact containment, parcel overlap, road clearance, and generated public-path geometry unchanged; building meshes, facade detail, shadows, and LOD are untouched.
- **Validation:** The deterministic 64-face benchmark fell from 6.22 s to 2.09 s (66% faster), with the same 97 routes, 5,100 quads, and plan SHA-256 `22b4c5be082fa7d928e2975ef8c6ac4be2cd0524bd15ddceed10e0e15172bb04`. The full `npm.cmd test` suite, production build, and focused public-surface (6/6) and furnishing (12/12) suites pass; the build retains the existing Vite large-chunk advisory.
- **Runtime sample:** Isolated 1920×1080 High-quality diagnostic at Civic Circle Garden, legacy `(24,18)`, sunny 13:00. The worker reports 3.88 s path planning, 39.06 s response time, and 5.20 s incremental installation with a 71.1 ms largest slice. At capture, 8 chunks were active and 26 incremental jobs remained pending; the 0/0 browser console result and screenshot are not a settled-stream acceptance result.
- **Limits/status:** The diagnostic image still shows a broad plain lawn, but pending chunk work prevents treating it as a settled A13 view. No six-view Downtown/Neon survey or 100 m² gap audit was completed. A13 remains Partial, weighted traceability remains 48%, and no acceptance gate advances. Live four-heading steering, bridge, hill, and drive/soak checks also remain open.

## Cycle 278 — Bridge surface selection and Downtown Civic Circle planting

- **Scene:** Isolated Playwright at `http://127.0.0.1:4177/?debug=1`, 1920×1080, High quality, shadows enabled, seed `1313034049`, clear midday, first-person on foot near legacy `(24,18)`. Baseline and after images are under `artifacts/playtests/cycle278/downtown/`; the inward after view uses yaw `-2.2143` and pitch `0.19`.
- **Changes:** The bridge sampler distinguishes a direction-aligned ground road when first acquiring a deck at the Port Azure crossing, while preserving a bridge already latched. Connected public paths now plan across large park and occupied building faces in Downtown and Neon Mile. The Downtown Civic Circle Garden grows from 8 to 24 beds and 16 to 32 trees. The playing HUD gains contrast gradients and darker key backings; building meshes, facade detail, shadows, and LOD are unchanged.
- **Validation/runtime:** Full `npm.cmd test` and `npm.cmd run build` pass (140 modules; 1,279.88 kB JS / 374.92 kB gzip; existing Vite large-chunk advisory); syntax and CRLF-aware whitespace checks pass. Focused regressions: bridge surface 14/14, courtyard plan 8/8, public path planner 6/6, furnishing 12/12. Browser errors/warnings: 0/0; review tab closed after capture. The bridge spot-check used real W input: the ground-aligned run moved ~5.7 m without deck selection; the bridge-aligned run moved ~2.2 m while latched.
- **Streaming:** First frame 5.7 s; urban layout ready at 20.20 s. Worker planning 15.19 s, including 6.14 s for 64 public path candidates / 97 routes / 5,100 quads. Incremental install used 72.2 ms over 11 yields (6.3 ms maximum slice). Eight full-detail chunks settled with one empty; 1,732 urban furnishings in 732 batches / 7,576 component instances. This is one sample and does not demonstrate a loading or drive smoothness improvement.
- **Limits/status:** The added garden planting is visible, but the reviewed view still shows broad pale paving and angular foliage. Only one Downtown view was captured; no six-view Downtown/Neon survey, contiguous 100 m² gap audit, or complete bridge route was performed. No acceptance gate advances; A13 remains Partial and weighted traceability stays 48%. Feature checkpoint `5896206` pushed and verified; documentation push follows.

## Cycle 277 — Neon Mile Lantern forecourt planting and clearance regression

- **Scene:** One isolated Playwright view at `http://127.0.0.1:4177/?debug=1`, 1920×1080, High quality, shadows enabled, clear daytime, first-person on foot at legacy `(795,-788)`. The runtime settles at 9 active chunks. Screenshot: `artifacts/playtests/cycle277/neon-forecourt-after.png`.
- **Change:** Face `urban-block-0d0eec0c` now receives 14 planted tree islands, 34 landscape beds, and 32 trees, plus 13 benches, 29 lamps, and 6 sculptures. Road/path clearance now rejects endpoints contained inside a proposed feature; the parcel regression also catches a parcel wholly enclosing a feature.
- **Validation/runtime:** `npm.cmd test` passes in full; `npm.cmd run build` passes (140 modules; 1,278.10 kB JS / 374.47 kB gzip; existing large-chunk advisory); CRLF-aware `git diff --check` passes. The target face has four connected access paths and 128 furnishings. World totals are 1,741 features / 722 batches / 7,636 component instances. Layout planning took 10.299 s, worker response 15.243 s, and incremental installation used 124.6 ms across 9 yields. Browser console errors/warnings: 0/0; all review tabs were closed.
- **Limits/status:** The eye-level view shows the islands but the plaza still has broad uniform paving. This is not a gameplay run and does not complete the six-view Downtown/Neon survey or contiguous 100 m² gap audit. No acceptance status advances; A13 remains Partial and weighted traceability remains 48%. Feature/test/evidence checkpoint `d4dc9c5` and documentation checkpoint `9afbeea` are pushed and verified on `origin/master`.

## Cycle 273 — Connected paths through occupied public residuals

- **Baseline:** Cycle 272's Neon Mile review found three large residuals inside occupied city blocks: Marquee Square `urban-block-1cbeeaab` (6,946 m², no parcels), `urban-block-233f6db3` (26,921 m², 14 parcels), and `urban-block-04fcbdb0` (8,115 m², 4 parcels). Their open areas were too large to leave without connected pedestrian access and landscape details. The previous fresh High-quality urban-layout readiness sample took 31.78 s.
- **Change:** Add deterministic 2.4 m public path networks between distinct sidewalk/road access points through large Downtown and Neon Mile forecourts, clear of parcel footprints and carriageways. Render the paths in chunk-batched public-surface meshes and keep their full-width corridor clear of benches and planting. The planner now uses a face-local parcel-footprint index and checks each undirected grid edge once; the exact polygon and road clearances remain authoritative. The layout worker reports extraction, path, furnishing, surface, and yard planning phases. Building shells/facades, High preset, shadows, and LOD are unchanged.
- **Validation:** Full `npm.cmd test` exits 0. Public-surface and furnishing suites pass (6/6 and 11/11). `npm.cmd run build` passes (140 modules; 1,272.05 kB JS / 372.62 kB gzip; existing Vite large-chunk advisory). Syntax and CRLF-aware diff checks pass.
- **Runtime:** One local Playwright tab at `http://127.0.0.1:4177/?debug=1`, 1920×1080, High quality, shadows enabled. First frame: 5,344.5 ms. Layout worker response: 12,085.2 ms; worker planning: 7,347.9 ms (faces 271.4 ms, paths 1,757.2 ms across 31 candidates / 27 routes / 1,326 quads, furnishings 3,864.1 ms, public surfaces 1,259 ms, Port Azure yard 194.3 ms). Main-thread layout install ends at 12,220.9 ms with 51.3 ms of work and a 7.1 ms maximum slice. At capture the scene has 12 active chunks (9 full, 3 simplified), no pending work, 889 draw calls and 2,560,325 triangles; browser console errors/warnings are 0/0. The last measured frame work is 9.2 ms, while the run's maximum is 947.3 ms. Screenshot: `artifacts/playtests/cycle273/neon-marquee-paths.png`.
- **Limits/status:** This is one third-person diagnostic view, not the required six eye-level views in both districts. It confirms the path surfaces render but still shows unprogrammed green frontage; the maximum frame hitch is not characterized, and no moving-drive or soak benchmark ran. The 31.78 s and 12.22 s readiness values are separate runs, so the apparent reduction is indicative rather than a controlled benchmark. Keep A13 Partial and weighted traceability at 48%; no acceptance statuses advance. Other reported map/collision, bridge, traffic, rural/city coverage, and handling gates remain open.

## Cycle 271 — Clear hydrants from the sidewalk walking surface

- **Baseline:** The sixth Theatre Row sample from Cycle 270 shows a hydrant within the paved sidewalk. The planner placed its center only 0.27 m beyond the carriageway edge, inside the sidewalk that extends 2.15 m beyond the road half-width.
- **Change:** Keep the existing deterministic side selection, station retries, land and obstacle checks, and move hydrant centers to 2.40 m beyond the road half-width. The 0.22 m body now clears the sidewalk paving by 0.03 m. Building geometry, visual quality, shadows and LOD are unchanged.
- **Validation:** Street-furniture tests pass (4/4), block-furnishing tests pass (9/9), public-surface tests pass (5/5), and the production build passes (140 modules; 1,271.34 kB JS / 372.44 kB gzip; existing Vite large-chunk advisory). The local debug app loads with 0 console errors and 0 warnings. The geometric regression asserts that the hydrant body remains outside the 2.15 m sidewalk edge; a target-specific after screenshot was not recorded.
- **Acceptance:** This fixes the sampled clearway obstruction, but it does not complete the six-view Downtown and Neon Mile A13 survey. A13 remains Partial and weighted traceability remains 48%.

## Cycle 270 — Downtown Market Commons and A13 residual-space review

- **Baseline:** The prior first-person capture at Downtown `urban-block-f50c6b65`, centroid `(639.126, 682.054)` in road/world coordinates, showed an unprogrammed green field inside a 69,040.75 m² occupied block. It had 17 road-front parcels but only 6,838 m² of measured parcel footprint. Screenshot: `artifacts/playtests/cycle270/downtown-block-f50c6b65-center.png`.
- **Change:** Authored Market Commons in the residual block interior without changing building shells, facade details, High preset, shadow profile or LOD. It has two actual sidewalk entrances, two loop paths, a central fountain plaza, eight planted beds, 48 trees, 12 benches and 16 lamps. Static colliders cover the fountain, beds, benches and lamps. The worker excludes the authored center from generic furnishing placement so it does not double-place props in the garden.
- **Street sample:** Six first-person 1920×1080 High views were captured every 20 m along a 100 m Downtown Theatre Row segment. The façades remain lined along the sidewalk; one view shows a hydrant placed in the pedestrian clearway, which remains a street-furniture defect to fix. Screenshots: `downtown-theatre-01.png` through `downtown-theatre-06.png`.
- **Live garden view:** `http://127.0.0.1:4177/?debug=1`, dry 11:00, on foot, High preset and shadows enabled, first-person eye height 1.58 m. At legacy `(-382.874, 603.946)` looking east, Market Commons is centered at `(-372.874, 603.946)` and the enclosing chunk is active. Runtime audit reports 48/48 park trees accepted, 5 paths, 8 beds and 37 static feature colliders. Streaming reports 9 active chunks; renderer reports 796 calls and 1,863,915 triangles at capture. Screenshots: `market-commons-center.png`, `market-commons-east.png`.
- **Validation:** The focused Market Commons suite passes 3/3. Urban courtyard 7/7, urban block faces 17/17, urban block furnishings 9/9 and public surfaces 5/5 pass. The production build passes (140 modules, 1,271.34 kB JS / 372.44 kB gzip). Browser console errors/warnings: 0/0.
- **Limits/status:** The block now reads as a planted civic garden, but A13 requires the full six-view review in both Downtown and Neon Mile and does not advance from Partial. The Theatre Row sample does not close visual gates across either district. The hydrant clearway, broader city infill, building-to-atlas parity, collision reports, bridge routes, and performance drive/soak remain open. Weighted traceability stays 48%.

## Cycle 269 — Runtime collision-index query coverage

- **Collision changes:** Runtime now queries the 64 m index for buildings, regional props and trees. The index deduplicates bounds across cells, keeps overflow bounds available, and returns all inserted candidates for an out-of-envelope query. Regional trees no longer scan a 3×3 group of 250 m chunks. Existing exact collision checks are unchanged.
- **Validation:** The full `npm.cmd test` suite passes; the collision-index suite passes 10/10 with differential AABB candidate coverage for rotated bounds, cell/chunk seams, bridge supports and guardrails, regional trees/planters, overflow and out-of-envelope queries. `node --check src/main.js` and CRLF-aware `git diff --check` pass. `npm.cmd run build` passes (139 modules; 1,267.38 kB JavaScript / 371.42 kB gzip); Vite retains its large-chunk advisory.
- **Runtime:** Local `http://127.0.0.1:4177/`, saved Neon Mile position at legacy `(1469.799, -1095.182)`, High quality, 1.25 pixel ratio and shadows enabled. Startup reports 12 active chunks, 574 draw calls and 1,283,106 triangles. The on-foot probe at that position is walkable with no blockers; a probe outside the world is rejected by the land mask. Console errors/warnings: 0/0. The Playwright browser was closed after the check.
- **Limits:** This validates candidate coverage and a runtime startup, not the user's reported barriers by four-side live movement or a complete bridge drive. A13 visual review remains open. No acceptance statuses advance; traceability remains 48%.

## Cycle 268 — Shared collision-grid coverage for rotated bounds and bridge props

- **Scene:** Local debug page at `http://127.0.0.1:4177/?debug=1`, observed after 20 seconds. Streaming settled at 9 active full-detail chunks, 0 pending chunks and 0 pending LOD transitions. Browser console: 0 errors and 0 warnings. The tab was closed after the probe.
- **Collision changes:** Static collision indexing now computes the conservative AABB from raw rotated dimensions and preserves any wider authored bounds. Bridge supports and guardrails are inserted into the shared 64 m cell grid as well as retaining the existing chunk candidate path. Exact collision checks are unchanged.
- **Live probe:** Recomputed 108 support placements; probing the support on `westbrook-south-suburban-interchange-overpass` at world `(-1825.779, 871.098)` (legacy `(-2825.779, 428.902)`) returned a `bridge-support` blocker at the support footprint. This checks one generated pier and is not a drive across the bridge.
- **Validation:** Full `npm.cmd test` exits 0. The collision-bounds-index suite passes 5/5; bridge-supports 3/3; bridge-guardrails 3/3; collision-probe 9/9; building-collision 21/21. `npm.cmd run build` passes (139 modules; 1,267.06 kB JavaScript / 371.20 kB gzip); Vite retains the existing warning for the bundle over 500 kB. CRLF-aware `git diff --check` passes.
- **Limits:** The focused grid tests cover rotated footprints, exact 64 m boundaries, a 250 m chunk boundary, bridge-support bounds, guardrail bounds and out-of-envelope bounds. The live probe confirms one actual pier collider. The separately reported barrier locations, bridge guardrail crossings, full bridge routes in both directions and long-drive acceptance remain open. No acceptance statuses advance; traceability remains 48%.

## Cycle 267 — Farm/forest detail and regional traffic-control review

- **Scene and settings:** One isolated Playwright tab at `http://127.0.0.1:4177/?debug=1`, High quality, shadows enabled, daylight at 11:00 AM, 1536×682 CSS viewport. The browser console reported 0 errors and 0 warnings. The tab was closed after capture.
- **Farm view:** Golden Valley settled at 9 active chunks, all full LOD, with no pending chunks or LOD transitions. The audit reported 975 planned fields, 931 orchard trees, and 814 visible timber-fence instances across 8 active chunks. Crop rows, pasture planting, hedgerows and fenced paddocks are visible. `artifacts/playtests/cycle267/golden-valley-pasture.png` and `golden-valley-high-daylight.png` also show broad plain pasture ground; farm visual density remains partial.
- **Forest and city views:** Pinewood settled at 9 full-detail chunks and shows mixed conifer/broadleaf stands with understory (`pinewood-forest.png`). The Northern Range capture shows the mountain-forest edge, with the player near a broad paved surface (`northern-range.png`). Neon Mile settled at 12 chunks (11 full and 1 simplified), 0 pending, with 397 building-tier meshes; its junction is captured in `neon-mile-junction.png`. The atlas is `regional-atlas.png`.
- **Controls and traffic rule:** In the isolated default session, actual A and D input at four cardinal camera headings projected consistently to screen-left and screen-right respectively; the user's saved browser/key settings were not reproduced. Signal planning now limits five-plus fallback signals to configured urban regions. A matching rural five-arm test confirms rural local roads receive stop control without city signals. This is unit evidence only; live signal-head orientation, phases, queues and conflict-free flow were not observed.
- **Changes in this checkpoint:** Golden Valley plots gained crop and pasture detail plus chunk-batched instanced timber perimeter fences. Pinewood and Northern Range forest stands gained connector coverage. The traffic fallback now respects regional control policy. Road-intersection candidate indexing has exhaustive parity coverage; the land predicate has sampled parity coverage; minimap building bounds account for transformed component footprints.
- **Validation:** Full `npm.cmd test` exits 0, including the focused local-traffic suite (18/18). `npm.cmd run build` passes (138 modules; 1,266.40 kB JavaScript / 371.04 kB gzip). Vite retains its existing advisory for the JavaScript chunk exceeding 500 kB. `node --check` and CRLF-aware `git diff --check` pass.
- **Limits:** No moving-drive frame benchmark was taken, so this review does not establish smoother streaming. The broad pasture surface remains sparse; rural/mountain coverage is a small sample, and A13's gallery gate is not met. The reported minimap/world offsets, invisible barriers, live junction behavior, bridge/hill routes, city infill and five-minute drive/soak remain open. No acceptance statuses advance; traceability remains 48%.

## Cycle 266 — Urban infill, terrain attitude and bridge-retention spot checks

- **Scene and settings:** One isolated Playwright tab at `http://127.0.0.1:4177/?debug=1`, 1920×1080, High quality, shadows enabled and browser pixel ratio 1.0. Settled views had 9 active chunks and no pending chunks. Browser console: 0 errors / 0 warnings.
- **Changes in this checkpoint:** Public block surfaces use an explicit public/service-use allowlist; building parcels are not tiled wholesale. Residual block faces receive road-cleared tree, raised-bed, bench, lamp and sculpture plans. The worker computes public surfaces and Port Azure yard details with the furnishing plan. The main thread attaches surfaces, furnishing meshes and collision data in frame-cooperative slices; full multi-part furnishings remain instanced by chunk and geometry/material. Facade details are grouped into resumable batches of 16. Vehicle movement checks the swept path, recognizes a selected bridge deck as support, samples four tire contacts for pitch/roll, and retains circular high-segment tires. Building detail, High preset, shadows and LOD were preserved.
- **Startup trace:** With a `PerformanceObserver` installed before reload, the first frame rendered at 5.13 s and the urban layout finished at 9.23 s. All 1,269 planned furnishings (1,211 on occupied faces; 4,009 part instances in 263 batches) attached in 106 ms elapsed time, using 42.3 ms of main-thread work across six yields; the largest installation slice was 7.5 ms. The trace still found a 4.998 s main-thread task before the first frame and a separate 549 ms task after it. This improves layout attachment but does not establish a smooth startup or driving pass; the other initialization tasks remain open.
- **Controls and wheels:** With default `KeyA` / `KeyD` bindings at camera yaw −3.069, real 500 ms inputs moved A 1.845 m to screen-left and D 2.024 m to screen-right. The reported reversal did not reproduce in this isolated saved context. Holding A while stationary yielded front steering angles 0.577 / 0.409 rad, all wheel scales `[1,1,1]`, and 48 radial tire segments. Four-heading checks and reproducing the user's saved browser settings remain open (P01/U02/V02).
- **Driving and streaming:** A 2.5 s real W hold recorded 237 frames, p50 12.4 ms, p95 16.6 ms and max 25 ms. This did not cross a streaming boundary, so it is not a hitch pass. The loaded city scene reported 866 calls / 2,596,373 triangles, 9 active chunks, 250 m active radius and 496.8 m camera far. The saved car began 4.55 m from the nearest Lantern Row centerline, partly over the sidewalk; it hit the visible planter edge, stopped and took damage. That is a bad starting pose, not evidence of an invisible barrier. The overall session maximum chunk build was 98.2 ms. Smooth driving and safe road-aligned spawn/recovery remain open (P06/V02).
- **Hill spot check:** Debug placement on a steep Northern Range road at local `(-628.6, 4498.2)` produced car pitch −0.147 rad and roll +0.199 rad after settling, so the chassis no longer stayed fully horizontal. A second Pinewood pose was on a visibly steep cross-slope. These were pose spot checks, not a live-input grade route (V05).
- **Bridge spot check:** Real W input on `ocean-drive-starfish-causeway` moved from `(2450, -2030, y=7.53)` to `(2523.9, -2096.5, y=7.72)` without dropping to land. A subsequent 4 s S hold slowed but continued forward to `(2545.6, -2116.0, y=7.78)`, so reverse travel was not demonstrated. Full bridge crossings in both directions and the grade-separated crossing remain open (V02).
- **Visual review:** `neon-mile-sidewalk-collision.png` shows planted frontage and more deliberate block edges, but also a broad bare lot and the poorly aligned saved car. The current startup screenshot also shows the saved character standing among the raised planting beds. `pinewood-center.png` shows connected forest canopy on one side and exposed ground on the other, plus three closely grouped stop signs near a multi-road knot. `northern-range-edge.png` still reads as a bare slope. The GTA-like city density, forest edge continuity and traffic-control placement are not accepted (A13/A16/S02). No quality setting was reduced.
- **Validation:** Full `npm.cmd test` exits 0. `npm.cmd run build` passes (139 modules; 1,259.72 kB JavaScript / 369.31 kB gzip; existing large-chunk advisory). `node --check` and CRLF-aware `git diff --check` pass. Browser geometry audit reports no invalid geometry; console errors/warnings are 0/0. The bridge helper and movement regressions have unit coverage; live checks above are limited spot checks.
- **Expected / observed / severity / next change:** A/D should match screen-relative left/right; observed correct here, but verify four headings in the user's saved context (medium, P01/U02). The car should remain on the selected deck; observed for about 74 m, but no full route or reverse crossing (high, V02); next drive the full causeway and grade-separated bridge both ways. Urban/forest gaps should be designed, and busy knots should have legible controls; broad bare lots, exposed hillside and clustered stop signs remain visible (high, A13/A16/S02); next redesign and capture the Pinewood junction and representative city/forest plots after streaming settles. Moving-drive hitches should stay bounded; this sample did not cross a chunk seam (high, P06); next collect a route sample that activates new chunks.
- **Limits:** No acceptance statuses advance; traceability remains 48%. Minimaps/building offsets, all reported barrier locations, systematic road grounding, hill route driving, traffic obedience, full-length bridge travel, the five-minute drive and 15-minute soak remain open.
- **Evidence:** `artifacts/playtests/cycle266/` (local-only captures and the startup layout screenshot; excluded from Git).

## Cycle 262 — Urban block surfaces and swept vehicle collision

- **Scene and settings:** Local Vite server at `http://127.0.0.1:4177/` returned HTTP 200. A temporary isolated capture visited six points each in Downtown and Neon Mile at 1920×1080, High preset, shadows enabled. Headless pixel ratio was 1.0.
- **Changes:** Eligible `building`, `forecourt`, `ground-hardscape`, `civic`, and `service` block faces now receive terrain-aligned pavers in chunk/use batches. Pavers avoid all rotated building parcels and keep the road width, 2.5 m sidewalk, and clearance free. Authored courtyards are skipped. The plaza access point no longer gets inset a second time. Vehicle movement checks the path at 0.45 m intervals against the same major obstacle types used at the endpoint.
- **Capture status:** The survey moved between locations before their streamed chunks settled. Captured views reported 0–2 active chunks with 7–9 pending; the images show partial/loading scenes and do not satisfy the six-view A13 review. The last stats reported 16 ms frame work, 3.2 ms maximum terrain-activation step and 57.1 ms maximum chunk build. These samples do not establish smooth driving. The page reported 0 errors and 9 warnings, but the capture did not preserve warning text.
- **Validation:** `node tests/vehicle-surface-pose.test.mjs` passes with the fast-pole crossing and clear-path cases. Full `npm.cmd test` passes. `npm.cmd run build` passes (139 modules; 1,287.82 kB JavaScript / 377.60 kB gzip; existing Vite large-chunk advisory). `git -c core.whitespace=cr-at-eol diff --check` passes after removing an extra trailing blank line.
- **Visual quality and limits:** No building geometry, model detail, High preset, or shadows were reduced. The settled appearance of broader paver coverage has not been approved; the local screenshots are diagnostic only. A13 and all reported minimap/collision offsets, intersection design, rural continuity, hill/bridge driving, five-minute route, and fifteen-minute soak remain open. No acceptance statuses advance; traceability remains 48%.

## Cycle 261 — Marquee Square surface fit and frame-budget yielding

- **Scene and settings:** One local Playwright tab at `http://127.0.0.1:4177/`, High quality, pixel ratio 1.25, shadows enabled, seed `1313034049`. Reviewed Neon Mile Marquee Square at local `(932, -577)`, camera yaw `2.82`, pitch `0.19`, noon. Screenshot: `artifacts/playtests/cycle261/neon-mile-marquee-square.png`.
- **Changes:** Added bounded Cinema-specific Art Deco geometry without changing its footprint or collision. Marquee Square's deterministic paver cells follow the sampled terrain and keep a 1.8 m sidewalk allowance plus clearance from roads. Furnishings are distributed over the available face rather than clustered by the center. Removed generated access strips after the live view showed broad bands crossing the road. The incremental builder now yields without starting non-preemptible work when measured frame headroom is zero.
- **Runtime sample:** Settled streaming reported 12 active chunks, 0 pending chunks, 0 pending LOD transitions, and 250 m / 500 m active / retention radii. One stationary frame sample reported 8.2 ms work. The same settled scene reported 1,076 render calls and 3,336,444 triangles. The page-session maximum chunk build was 102.4 ms. This single stationary sample does not measure driving smoothness and the load-time spike remains relevant.
- **Visual review:** The screenshot shows the pavers grounded beside the road with the road and markings visible; the previously observed wide access bands are gone. The surrounding scene still has broad green spaces and simple building forms, so the GTA-like city density and rural transition requirement remains open. The High preset, shadows, models, materials, and LOD quality were not reduced.
- **Input and console:** A live A/D check at one camera heading moved screen-left/right as expected; four-heading integration remains open. Browser console: 0 errors / 0 warnings.
- **Validation:** Full `npm.cmd test` exits 0, including the new cinema geometry, terrain-alignment, public-surface clearance and zero-headroom scheduler tests. `npm.cmd run build` passes (138 modules; 1,286.55 kB JavaScript / 377.29 kB gzip; existing Vite large-chunk advisory). CRLF-aware `git diff --check` passes.
- **Limits:** No acceptance statuses advance; traceability remains 48%. The minimap/barrier/map-offset reports, broader city infill, live traffic, hillside car pose, full bridge traversal, the five-minute drive and 15-minute soak remain open. Evidence is diagnostic for this one plaza view only.

## Cycle 260 — Instanced route traffic with camera-frustum culling

- **Scene and settings:** One isolated local Playwright tab at `http://127.0.0.1:4177/`, High preset, pixel ratio 1.25, shadows enabled. The observed Neon Mile capture was debug-positioned and is diagnostic only.
- **Traffic rendering:** The runtime contains 105 routed vehicles. In one Neon Mile view, 6 vehicle bounds intersected the camera frustum and 99 were excluded before instance writes. The visible traffic used 8 instanced meshes for that region. Body, glass, trim, lamps, brake-state materials, wheels, hubs, paint colors, and per-wheel transforms remain present.
- **Renderer and motion sample:** At a dense static view, renderer counters were 952 calls / 2,742,650 triangles. From a different road view, counters were 777 calls / about 1,821,895 triangles. A 4.5 s W hold moved roughly 23.4 m; RAF median/p95/p99/max gaps were 8.4/20.9/29.2/1,062.6 ms. The car took damage, and the exceptional frame gap means this sample fails smooth-driving acceptance. The two renderer views differ in camera position and are not a controlled comparison.
- **Controls and bridge checks:** Actual A/D holds at the four cardinal camera headings moved screen-left for A and screen-right for D. Short direct W holds on all 8 authored bridges retained the selected deck under the vehicle. These checks do not establish full crossing behavior; an elevated Westbrook approach changes the selected grade when approached perpendicular to the bridge.
- **Validation:** Focused traffic-instance tests pass; full `npm.cmd test` passes; `npm.cmd run build` passes (1,281.81 kB JS / 375.82 kB gzip; existing Vite large-chunk advisory). Syntax and CRLF-aware diff checks pass. Browser console: 0 errors / 0 warnings after fixing a startup `regionId` reference before this run.
- **Visual quality and limits:** The High-quality capture retains detailed buildings, street fixtures, lighting and the full traffic-car model. No visual quality preset or asset detail was lowered. Calls remain above the 600-call target, and the dense static view exceeds 2M triangles. Traffic safety, the user-reported map/collision defects, city-density acceptance, hill attitude, full bridge routes, five-minute drive, and 15-minute soak remain open. No acceptance statuses advance; traceability remains 48%. Screenshot and metrics: `artifacts/playtests/cycle260/`.

## Cycle 259 — Routed city traffic population and ownership

High-quality local runtime reports 105 route vehicles: 27 each in Downtown, Neon Mile, and Port Azure, plus 24 in Westbrook. A real E takeover transferred `road-traffic-70` to player ownership, retained its identity, and decremented the routed fleet. Focused traffic tests pass 17/17; the full test suite and production build pass. A short RAF sample measured 8.4 ms median, 12.6 ms p95, and 29.1 ms maximum, with 884 draw calls and zero console errors or warnings. The draw-call count exceeds the spec's suggested 600-call High-city tuning target; this is not an RTX 3080 hardware benchmark. The debug screenshot is from a teleported planter-strip view, and the five-second drive sample started with a damaged vehicle; neither is an acceptance pass. Signal compliance and safe traffic flow, A13, dense landscape design, A/D across four headings, bridges, hills, map/collision alignment, and the five-minute drive/15-minute soak remain open. See `artifacts/playtests/cycle259/manifest.json`.

## Cycle 258 — Ordinary-speed streaming check

- **Scene:** One local Playwright tab at `http://127.0.0.1:4177/`; a sedan drove a straight Westbrook Suburbs road for 4.5 seconds at about 21 m/s. The same saved pose and key hold were used before and after the policy change.
- **Streaming and visibility:** Active coverage changed from 500 m / 21 chunks to 250 m / 9 chunks; retention changed from 750 m to 500 m. Camera far changed from 746.8 m to 496.8 m, with fog moving from 500–726.8 m to 381.4–476.8 m. Full detail, building geometry, materials, shadows, pixel ratio and the High quality profile were not changed.
- **Frame gaps:** Before: median/p95/p99/max 6.9/10.8/22.9/55.7 ms across 602 frames. After: 6.0/8.3/20.9/23.2 ms across 687 frames. The p95 gap fell about 23% and the peak fell about 58%. This is one short sample per build, not a five-minute drive or soak benchmark.
- **Controls and vehicle:** At camera yaw −3.069, 700 ms A/D holds moved the player (−2.623, +0.358) m and (+2.582, −0.034) m in world X/Z; given the camera's right vector, this was screen-left for A and screen-right for D. At a stop, A/D gave mirrored front-wheel Ackermann angles without changing car position or yaw. The tire mesh has 48 radial segments.
- **Visual review:** The 1536×682 High-quality screenshot retains full detail and fog, but exposes the same sparse Westbrook frontage and broad green ground. The city-density/art concern remains open.
- **Validation:** `npm.cmd test`, `npm.cmd run build`, the focused streaming-policy tests (8/8), render-distance checks, and `git diff --check` pass. Browser console reports no errors or warnings. Screenshot and metrics: `artifacts/playtests/cycle258/`.
- **Limits:** This does not validate hills, bridge routes, busy intersections, all steering views, minimap/barrier alignment, a five-minute drive, or a 15-minute soak. No acceptance statuses advance; traceability remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail).

## Cycle 257 — Golden Valley junction and landmark review

- **Scene:** One isolated Playwright page on `http://127.0.0.1:4177/`, High quality at 1920×1080 CSS pixels, pixel ratio 1.0, shadows enabled. At the settled farm view, all 9 active chunks were full detail and 0 chunks were pending.
- **A/D input:** Actual 700 ms A and D holds moved +2.576 m and −2.822 m in world X. Camera yaw was 0 and its forward view was +Z; in this Three.js camera orientation, +X is screen-left. The observed A-left/D-right direction therefore matched the camera-relative spec for this view. This does not replace the user's own reproduction if their camera or key bindings differ.
- **Farm junction:** The former crowded four-road farm knot is now a degree-2 bend with two separate three-approach T-junctions. The two road branches are about 180 m apart, and rural stop signs use a 12 m approach setback outside the road surface. Before/after captures are `artifacts/playtests/cycle257/rural-junction-before.png` and `rural-junction-after.png`.
- **Farm landmarks:** Deterministic data checks confirm Golden Valley Farmstand is 18×13×7 m and Orchard House is a 25×19×10 m barn, with existing land/road/parcel-clearance checks passing. The 700 ms movement sample and one settled render view produced no console errors or warnings.
- **Validation:** Full `npm.cmd test` and production `npm.cmd run build` pass. The world-grid suite passes 57/57; the new farm-junction suite passes 2/2. Build output is 1,276.31 kB JavaScript / 373.83 kB gzip; Vite's existing large-bundle advisory remains.
- **Limits:** The reviewed farm view still has repetitive roadside houses and broad green areas, so farm/city visual acceptance remains partial. The farmstand itself was not framed in a close-up after resizing. No moving-drive performance benchmark was run; this does not establish that streaming stutter is fixed. Mountain cross-slope, all bridges, wider traffic observation, minimap/barrier alignment, five-minute drive and 15-minute soak remain open. No statuses advance; traceability remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail). See `artifacts/playtests/cycle257/manifest.json`.

## Cycle 256 — Front-wheel steering and urban frontage

- **Scene:** One isolated Playwright page at `http://127.0.0.1:4177/`, High quality, 1920×1080 viewport, pixel ratio 1.25, shadows enabled. The city view settled at 9 full-detail chunks and 0 pending. Renderer reported 743 calls and 1,333,268 triangles. This is a settled view, not a moving-drive benchmark.
- **Wheel behavior:** A and D were held at rest in a sedan at local `(928, -581)`, yaw 0. A gives left/right `+0.577/+0.409` rad; D gives `-0.409/-0.577`. Tire spin remained zero while stationary. A 350 ms real W+A hold reached 5.87 m/s; all four wheel-spin values changed, front steering remained `+0.211/+0.182` rad under speed authority, and vehicle condition stayed at 100%. The car was positioned with the local debug pose helper; input was real Playwright keyboard input. Screenshot `artifacts/playtests/cycle256/vehicle-steering-side-live.png` shows the vehicle at 1920×1080. This does not complete V01's six-class fit or high-speed appearance review.
- **Road frontage:** Crosswalk striping now reaches the curb symmetrically with spacing no greater than 0.92 m. Same-road bend corners now receive a sidewalk return. Focused junction, apron and crosswalk checks pass 15/15. The current Neon Mile scene retains broad open green parcels and simple building masses; A13 does not pass.
- **Slope diagnostic:** At local `(-2850, 4415)` on `ring-silver-lake-range`, yaw `π`, the settled body reaches about `+0.110 rad` pitch and `-0.393 rad` roll. The longitudinal pitch follows the changing road grade; the rendered road cross-slope is about 22.5° and remains a defect. The coarse global terrain-grid experiment failed and was reverted; no grade/crossfall acceptance is claimed. `artifacts/playtests/cycle256/hill-road-on-grade-review.png` is diagnostic evidence, not a pass.
- **Validation:** Full tests report 484/484 cases across 71 TAP-reported test blocks. Production build passes at 1,275.52 kB JS / 373.61 kB gzip; Vite's existing large-chunk warning remains. `node --check src/main.js`, focused tests and CRLF-aware diff check pass. Browser console reports 0 errors / 0 warnings.
- **Limits:** Minimap alignment and user-reported barriers were not reproduced at exact user-specified locations. This view does not demonstrate a smooth moving drive, broad city/rural visual acceptance, all bridge routes, live traffic, a five-minute drive or the 15-minute soak. No acceptance statuses advance; traceability remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail). Manifest: `artifacts/playtests/cycle256/manifest.json`.

## Cycle 255 — Junction clearance, farm infill, vehicle controls, and bridge crossing

- **Scene:** One Playwright tab on `http://127.0.0.1:4177/`, High quality, pixel ratio 1.0, shadows enabled. The tab was closed after review; the Vite server remains active.
- **City and farm:** The Neon Mile road-side raised bed is no longer placed in the arterial corridor. Live pedestrian/car probes at `(928, -581)` report walkable, unblocked, and no blockers. The Golden Valley view displays the new crop infill while retaining 108 primary fields, 997 orchard trees, and High building quality. Streaming settled at 9 full-detail chunks with no pending work. The view still shows broad asphalt, open ground, and simple building masses, so it does not pass broad world-art acceptance.
- **Controls and bridge:** Real A/D holds at four camera headings all moved to the expected screen-relative side. A 17-second W hold crossed the 360 m Westbrook South Suburban Interchange overpass and reached the far ramp/land with the selected bridge ID retained through the deck. Car height transitioned from about 20.4 m on the deck to 13.7 m beyond the ramp, with no additional condition loss during this correctly aligned crossing. The car was already at 6 condition from a prior invalid-heading setup probe.
- **Validation:** Full `npm.cmd test`, `npm.cmd run build`, module syntax checks, focused furnishing (8/8), bridge (12/12), farm, junction, and road-ground fit checks pass. Road-ground fit: 344,706 samples, maximum separation 0.047831 m. Browser console: 0 errors / 0 warnings. Build retains Vite’s existing large-bundle advisory (1,275.25 kB JS / 373.56 kB gzip).
- **Evidence and limits:** `artifacts/playtests/cycle255/manifest.json` records live measurements and screenshots. This does not replace the remaining multi-bridge route checks, hill sweep, five-minute drive, 15-minute soak, or broad city/countryside review. No acceptance statuses advance; S02, V02, A13, and traceability (48%) remain unchanged.

## Cycle 253 — High-quality moving-drive and pedestrian scheduling check

- **Scene:** One local Playwright tab at `http://127.0.0.1:4177/`, High quality, pixel ratio 1.25, shadows on. Used actual E input to enter the saved sedan and held W for five seconds; saved state was restored afterward. The review tab was closed; the local Vite server remains active.
- **Pacing:** 336 RAF intervals: p50 12.6 ms, p95 20.9 ms, p99 29.2 ms, maximum 33.3 ms; 14 intervals exceeded 25 ms and none exceeded 50 ms. Frame-work p95 was 17.2 ms, update p95/p99 was 5.1/17.8 ms, and render p95/p99 was 12.3/12.8 ms. The car reached 22.94 m/s and retained 20 condition. Streaming settled at 21 active chunks (12 full and 9 simplified) with no pending chunks.
- **Change:** Static building/land collision checks for wandering pedestrians now refresh at 20 Hz within 120 m, 10 Hz within 500 m, and 5 Hz farther away. Their pose and animation remain updated each fixed simulation step. This follows the specified AI cadence and keeps render assets unchanged.
- **Visual evidence:** `artifacts/playtests/cycle253/high-quality-drive.webp` retains the High-quality building/windows, lighting, and shadows. A shared-road calculation at the captured legacy position `(-125.246, 536.836)` finds edge `local-palm-heights-south-estates-lane`, 3.399 m from its centerline with 0.401 m to the 7.6 m pavement edge; the sedan body can overhang the pavement by about 0.62 m at this heading. This plausibly explains the curb-side image but does not prove the rendered road or collision is offset.
- **Validation and limits:** Focused AI scheduling tests (7 assertions), the full test suite, syntax check, and production build pass; browser console has 0 errors / 0 warnings. This spot check is not the required five-minute drive or 15-minute soak and cannot establish a before/after performance gain. A separate CPU-profiler capture distorted timings during chunk expansion; the measured 121.6 ms maximum chunk-build work and reported moving hitches remain open. No acceptance statuses advance.

## Cycle 241 — Golden Valley field-edge vegetation and on-foot direction

- **Scene:** High-quality, clear 14:00, seed `1313034049`, one tab at `http://127.0.0.1:4177/`. Golden Valley legacy position `(-4580, 1610)`, camera yaw `π`, pitch `0.19`. Nine full-detail chunks settled; pending chunks `0`.
- **Generation/rendering:** The live scene reports 2,208 nearby shrubs and 6,377 flower clusters. Deterministic generator sampling found 7,779 Golden Valley hedges, with more than 80% within 18 m of a warped field line. The global target remains 60,000 shrubs. Worker packing now preserves archetype indices independently from appearance palette variants.
- **Controls/runtime:** A and D were held at four cardinal camera headings; left/right screen projections had the expected signs at all four. This does not reproduce the reported reversal. The current console check is 0 errors / 0 warnings. `maxChunkBuildMs` is 113.5 ms across the observed session; this worst build sample is not a driving hitch benchmark and moving-drive smoothness remains open.
- **Visual review:** `golden-valley-field-edge.png` shows crop rows and aligned hedge clumps. It still reads as sparse, low-poly countryside, with a large exposed asphalt surface and simple distant shapes. High quality is retained; the image does not meet the rural-density or overall world-art gate.
- **Validation:** `npm.cmd test` and `npm.cmd run build` pass. No acceptance statuses advance. Minimap arrow alignment, city/minimap building parity, collision barriers, intersections, front-wheel pose, steep crossfall, complete bridge routes and driving smoothness remain open.

## Cycle 240 — Mountain road grade response

- **Scene:** High-quality single-tab local game. Test setup placed the starter sedan on `ring-silver-lake-range` near legacy `(-3096.43, 3848.21)`; the player exited and re-entered with E, then drove with W for 1.4 seconds.
- **Road grade:** Static rendered-surface audit measures up to 14.96% grade at the sampled segment. The actual drive advanced 9.10 m and reached 12.69 m/s. Body pitch was `+0.149 rad` uphill; roll was `+0.401 rad`; vehicle condition stayed at 20%. The horizontal-body report did not reproduce at this location, but the pronounced cross-slope roll needs review.
- **Visual review:** `artifacts/playtests/cycle240/mountain-slope-drive-live.jpg` shows the car moving on the mountain road and a broad bare hillside. The streaming settle state was not recorded, so this image does not pass the rural-art review gate.
- **Checks/limits:** `npm.cmd run audit:road-grades` reports 228 roads/8 bridges and no grade-target, off-land or bridge-profile errors. No source changed in Cycle 240; Cycle 239's full tests/build remain current. Other slope directions, crossfall, all bridge routes, intersection design, city/rural visual quality and moving-drive frame pacing remain open. No acceptance status advances.

## Cycle 239 — Elevated-road clearance and live controls

- **Scene:** High preset, single Playwright tab at `http://127.0.0.1:4177/`. The bridge sample used the Westbrook south suburban interchange overpass from `(-2857.1, 458.2)` at yaw `2.12`. A separate on-foot controls sample ran at Marina; a stationary starter sedan sample checked steering.
- **Bridge drive:** Actual W hold advanced the car about 32 m to `(-2884.37, 474.89)`. The bridge edge ID remained selected, surface pose stayed on the deck, pitch was about `-0.01 rad`, and vehicle condition remained `20%`. Two centerline collision probes returned clear. The reported intermittent fall was not reproduced; this single run does not verify all ramps, bridges or high-speed transitions.
- **Controls:** Actual Playwright key holds produced A screen-right projection `-2.04 m` and D projection `+1.84 m`. With the vehicle stopped, A set left/right wheel angles to `+0.577/+0.409 rad`; D set them to `-0.409/-0.577 rad`. Direction and Ackermann ordering are correct in this sample. Visual wheel appearance and multi-heading/high-speed behavior remain open.
- **Change/checks:** Bridge-side tree/light footprints now clear each bridge carriageway by the vehicle half-length, padding and object radius. Four regression tests cover the corridor and known Westbrook sites. `npm.cmd test`, `npm.cmd run build`, `node --check src/main.js`, and CRLF-aware `git diff --check` pass. The build includes 128 modules and emits 1,244.42 kB JS (363.36 kB gzip) with Vite’s existing large-chunk advisory.
- **Evidence/limits:** Screenshots `artifacts/playtests/cycle239/westbrook-overpass-clearance.png` and `front-wheel-left.jpg`. The side view shows round tire silhouettes with no obvious clipping, but the follow camera obscures the front wheel planes enough that steering appearance at speed remains unverified. Console errors/warnings `0/0`; one tab. City/rural visual quality, intersection design, full bridge routes, slope response, first-frame startup, and moving-drive frame pacing remain open. No acceptance status advances.

## Cycle 230 — Spawn-first streaming and frustum view

- **Scene:** Neon Mile normal spawn `(871.115, 0.370, -755.529)`, yaw `-3.069`, High preset, clear night, 1536×738 CSS pixels. The screenshot shows the nearby road and frontage after streaming settled; its building massing still reads simplified and repetitive.
- **Streaming/culling:** 44 active chunks, 0 pending, 45 completed builds including one known empty chunk. Of 777 registered spatial world batches, 34 are visible to the camera and 743 are culled. No invalid or uncullable bounds and no wide unregistered instanced pools. Fog far is 1,050 m and camera far is 1,070 m.
- **Renderer sample:** 942 draw calls and 3,837,883 triangles. A 180-frame sample reports 12.1 ms median, 13.2 ms p95 and 22.6 ms maximum frame work. This is a single settled idle view without a matched baseline; it does not establish a speedup or meet the project’s broader performance gate. The initial 12-second sample showed only 5 active chunks; complete settle time was not measured.
- **Checks/evidence:** Full `npm test`, production build and CRLF-aware diff check pass; browser console errors/warnings are 0/0. Evidence is in `artifacts/playtests/cycle230/manifest.json` and `neon-mile-settled.png`. This single view does not pass A05/A13; the six-view survey remains open. No acceptance status advances.

## Cycle 229 — Spatial frustum batching without quality reduction

- **Change:** Split bridge supports, road-corner curbs, streetlights and palms into spatially bounded instanced meshes. Corrected the palm pool capacity from 34 to all 143 authored trees; their sway and existing shadow flags remain enabled. Split the 120 moving avenue pedestrians into ten bounded route-segment pools while retaining their motion, colors, geometry and no-shadow setup. Added diagnostic batch counts and an audit list for wide unregistered instance pools. Fog, camera range, LOD thresholds and visual detail are unchanged from Cycle 228.
- **Checks:** Full `npm test` passes, including spatial-bin boundary and Three.js frustum-bound tests. Production build passes (116 modules; 1,206.53 kB JS / 350.63 kB gzip), `node --check src/main.js` passes, and CRLF-aware `git diff --check` passes.
- **Visual evidence/limits:** Playwright initialization still fails with `ENOSPC` before a tab can be listed or opened. No matched before/after image or live renderer count was captured; no FPS or visual-acceptance claim is made. A05/A13 remain Partial and A09 remains Not run.

## Cycle 228 — Low-speed on-foot visibility range

- **Change:** Reduced the low-speed on-foot active chunk radius to 750 m and retention to 1,000 m. Ground fog now fades 20 m beyond the conservative active-content edge, and the camera far plane stops 20 m after full fog. This moves the normal walking daytime fog/camera limits from 1,150/1,170 m to 1,050/1,070 m. Low-speed vehicles retain their 1,000/1,250 m baseline, and building geometry/material quality, shadows and LOD bands are preserved.
- **Planner comparison:** Palm Avenue chunk `23:24` plans 45 activation keys at 750 m versus 69 at 1,000 m (34.8% fewer). This does not establish actual active chunk count, FPS or frame-time improvement.
- **Checks:** The `streaming-policy` suite passes 7/7, including the 69-to-45 chunk-planner regression and stopped-vehicle radius guard; `render-distance-policy` covers the shorter fog/camera limits and malformed inputs. Full `npm test`, production build (115 modules; 1,200.95 kB JS / 348.87 kB gzip), syntax and CRLF-aware diff checks pass.
- **Visual evidence/limits:** Playwright initialization failed with `ENOSPC` before opening a tab. Fog cutoff, pop-in, shadows and asset parity were not visually checked; no acceptance statuses advance.

## Cycle 227 — Regional facade night glazing

- **Change:** Added an instanced blue-gray glazing pane over each full-tier regional facade window. The pane follows the existing window transform; emission is driven by the day/night blend. Existing building shells, frames, LOD rules, shadows, and view range are unchanged.
- **Static validation:** `node tests/facade-window-glazing.test.mjs` passes 3/3, full `npm test` passes, production build passes (115 modules; 1,200.91 kB JS / 348.81 kB gzip), `node --check src/main.js` passes, and CRLF-aware diff check passes.
- **Visual evidence/limits:** The user screenshot at Palm Avenue, in night rain, remains the before reference and shows blocky buildings with weak facade readability. Playwright could not initialize (`ENOSPC`) before opening a tab; there is no after screenshot. A05/A13 remain Partial and A09 remains Not run.
- **Parallel work:** A bounded GPT-6 Luna audit request could not start because thread storage returned disk error 112. No review tabs were opened.

## Cycle 226 — Palm Avenue block and terrain-fit checkpoint

- **World change:** The shared road graph now includes Palm Market Connector between Bayview Market Link and City Hall Crescent. Geometry checks split the 59,784.57 m² face into 30,559.89 m² and 29,224.53 m² blocks, add nine frontage parcels, clear all generated building footprints from road corridors, preserve route reachability, and keep the connector within the street-grade target. Combined footprint coverage improves from 14.9% to 19.5%.
- **Terrain-fit change:** Runtime and regression use one rendered-terrain height-grid sampler. The 350,310 road samples reproduce the previous values; maximum road/terrain separation is 0.047831 m against the 0.08 m target.
- **Quality/performance:** No building geometry, materials, shadows, or LOD boundaries changed. Existing frustum culling and fog-backed camera range remain. A streetlight batch partition test was reverted after draw calls increased 1,280→1,378 and median/p95/p99 work worsened 9.0/10.0/10.1→9.5/10.4/10.6 ms; no performance gain is claimed.
- **Validation:** `npm test` passes after updating the canonical developed-area sample for one additional 25 m road cell. `npm run build` passes (114 modules; 1,199.68 kB JS / 348.44 kB gzip). `npm run audit:road-grades` passes for 231 roads and 8 bridges, with no above-target grades, off-land roads, invalid bridge endpoints, or invalid profiles. Syntax and CRLF-aware diff checks pass.
- **Visual limits/status:** The available six Palm Avenue captures predate this connector, and one is obstructed by the camera. Playwright could not initialize with 0 bytes free on C:, so there is no post-change screenshot. The remaining block faces are still large and the scene still has simple building forms. A13 and W10 remain Partial; no acceptance status advances, and traceability remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail).

## Cycle 225 — Camera far plane behind opaque fog

- **Setup:** One Playwright page at `http://127.0.0.1:4177/`, seed `1313034049`, 1920×1080 CSS viewport, High preset, Palm Avenue `(-147, 0, 85)`, on foot, yaw 0 / pitch 0.19, noon and dry. The local game page and browser were closed after capture.
- **Visibility and culling:** Before: fog near/far 614.4/1,280 m, camera far 1,440 m. After: fog unchanged, camera far 1,350 m. Ground active/retention radii stayed 1,000/1,250 m; 73 chunks were active and 0 pending. Three.js frustum audit reported 0 invalid bounds and 0 uncullable meshes, estimating 4,805,292 triangles outside the view.
- **Renderer sample:** Before and after both reported 1,221 calls / 5,994,110 triangles. Single frame-work samples were 16.6/19.5 ms; DPR differed (1.25/1.0). These are not a controlled performance comparison and show no speed gain. The fog-edge view and aircraft cutoff were not sampled.
- **Visual review:** `artifacts/playtests/cycle225/before-visibility.png` and `after-visibility.png` show the same nearby Palm Avenue view; no visible local change was found. Broad asphalt and simple building forms remain visible, so A13 remains Partial. The far-horizon appearance is still unverified.
- **Validation:** Full `npm test`, `npm run build`, and `git -c core.whitespace=cr-at-eol diff --check` pass. Browser console had 0 errors and one `Multiple instances of Three.js being imported` warning. No acceptance statuses advance.

## Cycle 196 — Deferred ground cover and indexed street clearance

- **Setup:** Local production preview at `http://127.0.0.1:4178/`, seed `1313034049`, Playwright with browser network cache disabled. One tab was used and closed; zero tabs remained. This is a local preview measurement, not a cross-device performance result.
- **First rendered frame:** Three navigations measured 10.348 s, 10.317 s, and 10.273 s to the first completed Three.js render; median 10.317 s, range 10.273–10.348 s. DOMContentLoaded matched within 1 ms; load measured 10.570 s, 10.499 s, and 10.458 s. The three samples are too few to report p95/p99 and use first render as a proxy rather than proving the complete playable-start gate.
- **Changes:** Shrub and flower populations are now generated in bounded cooperative slices after the first rendered frame. The seeded synchronous and cooperative ground-cover results match exactly. Trees remain ready before gameplay. Generated shrubs and flowers are bucketed by world chunk and attached to active full-detail chunks; this also restores the shrub population that the prior chunk path never attached. Junction-clearance queries now use an expanded-AABB spatial index with an exhaustive overflow fallback. Streetlight placement checks the existing 24 m tree grid with the same radius predicate instead of scanning all 35,000 trees for every candidate.
- **Streaming and input:** Initial title activation held at 7–8 chunks. After deferred population finished, 44 chunks were active with all 60,000 shrubs and 180,000 flower clusters generated; 40 shrub instances and 177 flower clusters were attached in active full-detail chunks. Continue city followed by a real 500 ms W hold on foot moved the player 1.792 m along Z. The background generation measured 6.760 s for shrubs and 19.864 s for flowers; both ran after the first frame. Browser console/page errors and non-aborted request failures were zero.
- **Performance context:** Cycle 195's single 25.739 s DCL sample and these three Cycle 196 local production-preview samples are uncontrolled and should not be treated as a hardware-independent before/after benchmark. Cycle 196 is below the 15 s first-render target in all three runs; startup percentiles, the 600-call city budget, 2M-triangle budget across required views, long drive, seam traversal, and 15-minute soak remain unverified. T01 and other acceptance statuses do not advance; traceability remains 48% (8 Pass, 45 Partial, 9 Not run, 1 Fail).
- **Visual limits and evidence:** The gameplay capture still shows broad dark pavement and simple city detail. This change addresses startup work, not the open city-quality, map-alignment, barrier, and road-design defects. Evidence: `artifacts/playtests/cycle196/manifest.json` and `streamed-world.png`.
- **Validation:** Full `npm test` passes. Focused road-marking/clearance tests pass 7/7, including exhaustive-vs-indexed equivalence, large-clearance overflow, negative cell boundaries, tree-grid thresholds, and cooperative ground-cover equality. Production build and JavaScript syntax checks pass; the existing Vite large-chunk advisory remains. CRLF-aware `git diff --check` passes. No acceptance status advances.

## Cycle 195 — Chunked road geometry and faster parked-site spacing

- **Setup:** Local Vite at `http://127.0.0.1:4180/`, seed `1313034049`, High, Chrome 157, 1538×686 CSS, DPR 1.25. One project tab was used and closed after the review; zero tabs remained at handoff.
- **Load/stream:** DOMContentLoaded/load measured 25.739/25.891 s; the 15 s target remains unmet, and this single run is not a controlled comparison. Before Start, 44 chunks were active at 800 m. After Continue, the 2,000 m radius settled at 230 chunks with 0 pending. The starting view reported 1,469 renderer calls, 1,899,119 triangles, 528 geometries and 35 textures; one frame-work sample was 16.5 ms.
- **Road streaming:** Road surfaces, sidewalks, Westbrook walks, crosswalks, lane markings and aprons are assigned to 250 m chunk buffers during quad generation. Chunk activation creates the Three.js buffers; unloading disposes them. A read-only audit across four regions found zero invalid geometry attributes and no road mesh more than 30 m beyond its tile. The maximum observed overhang was 2.4 m. A streamed Downtown→Westbrook return settled with no pending chunks or new page errors. This was debug teleport setup, not a normal-input trip.
- **Regional samples:** At Downtown `(0,0)`: 1,477 calls / 1,893,373 triangles / 16.7 ms work. Port Azure `(-1000,-2000)`: 2,166 / 1,426,465 / 17.3 ms. Westbrook `(-2600,300)`: 919 / 1,147,377 / 12.1 ms. Pinewood `(1000,4100)`: 573 / 672,924 / 10.4 ms. These are single settled snapshots, not frame-time percentiles. The suggested 600-call target remains open in city views; all samples were below 2M triangles.
- **Parked-site benchmark:** On the production road/region fixture, 13,183 candidates produced the same 150 selected sites. Median runtime changed from 902.04 ms exhaustive to 202.42 ms hashed (4.46× faster). A regression test compares exact output, including unusual spacing semantics.
- **Visual limits:** Screenshots show broad paved/open surfaces in Port Azure, Westbrook and Pinewood and simple building/terrain detail. Tile bounds are correct, but that does not establish local road-width, minimap, collision, barrier or visual-quality acceptance. No normal-input city drive, 20-seam vehicle crossing, five-minute drive or 15-minute soak was run. Full-network road source arrays are still generated before the first frame, so load time remains the main unresolved performance issue.
- **Evidence:** `artifacts/playtests/cycle195/manifest.json`; `downtown-after-road-streaming.png`, `downtown-streamed-road.png`, `port-azure-streamed-road.png`, `westbrook-streamed-road.png`, `westbrook-daylight.png`, `pinewood-streamed-road.png`.
- **Validation:** Full `npm test`, production build, JavaScript syntax and CRLF-aware `git diff --check` pass. Build transforms 102 modules and emits 1,145.61 kB JS / 332.02 kB gzip; the existing Vite large-chunk advisory remains. No acceptance status advances.

## Cycle 194 — Streaming/startup optimization

- **Setup:** Local Vite at `http://127.0.0.1:4177/`, seed `1313034049`, High, Chrome 157, 1538×686 CSS, DPR 1.25. The browser exposed an ANGLE/NVIDIA RTX 3080 renderer string. One project tab was used and all tabs were closed at handoff.
- **Load and streaming:** DOMContentLoaded/load measured 26.09/26.24 s in this single run, compared with 30.10/30.24 s in the previous single capture. This is not controlled benchmarking; startup still misses the spec's 15 s target. The title screen had 44 active chunks at an 800 m radius. After Start, normal 2,000 m activation resumed; after settling, 238 chunks were active, 3 known-empty, and none pending. Click dispatch measured 75.6 ms; maximum observed chunk build was 66.2 ms.
- **Render sample:** 1,355 calls, 3,074,993 triangles, 407 geometries and 35 textures. One `frameTimings` snapshot was 9.7 ms update + 12.8 ms render (22.5 ms total work). This does not satisfy the 600-call/2M-triangle targets or establish a five-minute frame-time percentile.
- **CPU benchmark:** Urban furnishing planning on 84 faces/3,330 parcels fell from 3,254.58 ms exhaustive to 1,161.62 ms with the inclusive AABB prefilter (2.80×); serialized features and IDs were identical (68 outputs). Vegetation import took 5,763.6 ms before and 5,484.1/5,561 ms after, while the deterministic 35,000/60,000/180,000 counts remained unchanged. The road-ground audit covers 350,134 samples at no more than 0.047831 m separation.
- **Visual/runtime:** The screenshot still shows a broad dark pavement field, simple block-like facades, and a pavement transition that needs a separate geometry review. No exact barrier route, citywide road/building alignment, minimap offset survey, or six-view review was run. Screenshot and detailed data: `artifacts/playtests/cycle194/manifest.json` and `downtown-after-start.png`. Console errors/warnings: 0/0.
- **Validation:** Full `npm test` and production build pass. Focused AABB, land-only elevation, terrain sampling/edge, LOD cadence, and streaming policy regressions pass. Production build: 102 modules, 1,142.48 kB JS / 330.80 kB gzip; existing Vite large-chunk warning. No acceptance status advances. The Playwright browser is closed with zero project tabs.

## Cycle 193 — Title-screen streaming cap

- **Setup/streaming:** High quality, seed `1313034049`. Title-screen active radius is capped at 800 m (44 active chunks, 1 known-empty, 0 pending); after Start the normal 2,000 m radius restored with 238 active chunks and 0 pending after settling.
- **Load/render:** One DOMContentLoaded sample was 30.10 s; the cap did not reduce the module-evaluation delay. One settled view reported 1,356 calls, 3,075,673 triangles, 407 geometries, 35 textures, and a single 20.8 ms frame-work sample. Maximum observed chunk build was 77.9 ms. A diagnostic Long Task probe emitted one browser deprecation warning; app errors/warnings were 0/0.
- **Visual and limits:** Downtown remained visually simple with broad dark pavement. This is not a drive or soak benchmark; renderer and city-quality gates remain open. Evidence: `artifacts/playtests/cycle193/manifest.json` and its two screenshots.

## Cycle 192 — Lazy regional detail tiers

- **Changes:** Regional buildings now construct only the active full/simplified/coarse tier. Courtyard, port-yard, planting and street-furniture detail is built only for full-detail chunks and disposed with its owning chunk on downgrade. Chunk membership no longer bypasses the 100 ms LOD scan interval; a new chunk receives its calculated initial LOD immediately.
- **Snapshot:** At Downtown, 258 chunks were active, 13 known-empty and 0 pending. The settled renderer had 1,364 calls, 2,459,483 triangles, 456 geometries and 35 textures; one CPU-work sample was 17.8 ms and max observed chunk build 69.6 ms. Screenshot: `artifacts/playtests/cycle192/downtown-lazy-lod.png`.
- **Limits:** The renderer budgets, long-drive/soak, repeated return-loop resource stability and broad visual gate remain unverified. Evidence: `artifacts/playtests/cycle192/manifest.json`.

## Cycle 191 — Streaming setup and courtyard batching

- **Setup:** Local Vite at `http://127.0.0.1:4177/`, seed `1313034049`, High quality, one Playwright tab. Continue City restored the saved Downtown position `(-72.656, -2.465)`. The captured image is `artifacts/playtests/cycle191/downtown-streaming.png`; browser console errors/warnings are 0/0.
- **Streaming and test setup:** The managed page is visible and focused but delivered 2 animation-frame callbacks in 2.2 seconds. At the saved Neon Mile position `(871.115, -755.529)`, the localhost-only `buildStreamingBatch` helper built 220 remaining queued chunks in 1.073 seconds after lazy tree construction. A streamed debug teleport to Golden Valley and return completed with 228 active chunks and no pending work. Continue City then restored Downtown; its current stream has 258 active/retained chunks, 25 known-empty keys, and no pending work. This helper is for local test preparation; ordinary gameplay retains the frame-driven activation policy.
- **Performance snapshot:** At this single idle Downtown street view, `renderer.info` reports 1,279 calls, 2,433,597 triangles, 548 geometries, and 38 textures. One `frameTimings` sample reports 18.8 ms CPU work; maximum observed chunk build was 83.3 ms. This is not a five-minute drive, a frame-time distribution, or a validated RTX 3080 benchmark. T02 remains Partial and its suggested 600-call / 2-million-triangle budgets are not met.
- **Visual/runtime:** Courtyard static surfaces and compatible prop instances are batched per chunk; tree tiers are created on demand and the prior tier is removed during the return cycle. The Downtown screenshot still shows simple building shapes and broad dark pavement. No barrier route, road/building alignment survey, minimap offset test, or six-view quality review was run. One tab was open at capture and was closed after observation; the Cycle 192 handoff confirmed zero tabs.
- **Validation:** Full `npm test` passes; `npm run build` passes (100 modules, 1,136.60 kB JS / 328.83 kB gzip; existing large-chunk advisory). `node --check src/main.js` and CRLF-aware `git diff --check` pass. The debug batch hook and one streamed teleport/return cycle were exercised. Building, facade and other hidden visual tiers are still built eagerly.
- **Status:** E02 advances to Pass after the Cycle 191 code checkpoint and evidence are pushed and verified. T01/T02 and visual/map/collision requirements remain open; traceability is 48%. City realism and actual long-drive performance remain unverified.

## Cycle 190 — Downtown map scale and Westbrook frontage review

- **Setup:** Local Vite at `http://127.0.0.1:4177/`, seed `1313034049`, High quality, clear/sunny noon, 1536×768 CSS viewport. Reused one isolated Playwright tab. Reviewed Downtown Palm Avenue at local `(-147, 83)`, Downtown hardscape at `(179.938, -15.790)`, and Westbrook frontage near `(-2401.875, 277.357)`. Screenshots and settings are listed in `artifacts/playtests/cycle190/manifest.json`.
- **Minimap:** The visible local minimap now uses road widths derived from the corresponding world pavement widths. Its screenshot shows wider, more proportionate road strokes. This was a single location; no four-site map/building pixel tolerance, source-position comparison, or live arrow-direction capture was performed. Map/building offsets remain open.
- **Frontage/detail:** Four collision-checked lamps appear on one reachable Downtown hardscape face. The Westbrook view still contains a large blank building wall, a broad grass setback, and simple low-poly neighboring buildings. Seeded residential planting tests cover all 100 sampled lots with a maximum projected frontage gap of 3.21 m, but the live view does not pass the six-view city-quality gate.
- **Movement/runtime:** Short A/D movement samples at four camera cardinal headings follow the expected camera-relative axes at the Downtown setup. They do not reproduce the user's exact barriers or cover vehicle traversal. Browser console errors/warnings: 0/0. The project-review tab was closed after the observation.
- **Validation:** Focused map geometry, residential landscape, urban block face and furnishing tests pass (18/18, 4/4, 17/17, and 5/5). Full `npm test` passes all 55 modules. Production build passes (97 modules; 1,123.25 kB JS / 324.27 kB gzip; existing Vite chunk advisory). Road-grade audit passes for 219 roads and five bridges; road-ground fit covers 334,090 samples at a maximum 0.047831 m separation. `node --check src/main.js` and CRLF-aware `git diff --check` pass.
- **Status:** No acceptance statuses advance; traceability remains 47% (7 Pass, 45 Partial, 10 Not run, 1 Fail). Four-site minimap parity, the reported collision routes, live citywide road/building clearance, visible highway hierarchy, and high-quality six-view frontage remain open.

## Cycle 189 — Port Azure road junction follow-up

- **Setup:** Local Vite at `http://127.0.0.1:4177/`, seed `1313034049`, High quality, clear/sunny noon, 1536×768 CSS viewport. One existing isolated Playwright tab; teleported to Port Azure local `(-1170, -1980)` and faced yaw `0`. Captured `artifacts/playtests/cycle189/port-azure-final.png`.
- **Topology and sidewalk check:** The West Cape arterial node now has only its three external roads; the yard cross street and service routes meet it at separate nodes. All eight yard connectors remain in the routing graph. A source-geometry check reports no customs apron-to-incident-sidewalk gap after increasing the Port Azure return width to 3.5 m.
- **Regional hierarchy audit:** The source road graph totals 192.8622 km across 219 edges and connects 14/14 regions. It contains 37.2064 km of rural roads and 22.9668 km of mountain roads, but only 4.3393 km of limited-access highway (2.25%); this source metric does not prove the visible highway/ramp hierarchy or a complete class-transition drive.
- **Movement and collision:** At the setup point, `collisionProbe` reports `walkable: true`, `blocked: false`, with no blockers for on-foot or car mode. W+Shift moved the player 39.49 m straight; A and D strafes moved 17.81 m and 15.73 m. Probes sampled every 2 m along each of these routes remained walkable and unblocked. The reported barrier was not reproduced at this junction; the user's other locations and a complete four-side matrix remain untested.
- **Visual/runtime findings:** The view still shows a very large mostly empty asphalt pad and broad vacant frontage around the junction. The user-reported building/map offset and roads crossing buildings were not reproduced at this location. Console errors/warnings: 0/0. A citywide realism, regional road hierarchy, minimap four-site comparison, and barrier survey remain open.
- **Validation:** `npm test` passes all 55 modules. The production build passes with 97 modules and the existing large-bundle advisory. The grade audit passes for 219 roads and five bridges; 334,090 road-ground samples have a maximum 0.047831 m separation.
- **Status:** No acceptance status advances. Traceability remains 47%; E01, E02, W03, U02, A05 and A13 retain open visual or live-evidence gates.

## Cycle 188 — Port Azure and Pinewood follow-up

- **Setup:** Local Vite at `http://127.0.0.1:4177/`, seed `1313034049`, High quality, clear/sunny noon, 1536×768 CSS viewport. Reused one isolated Playwright tab; diagnostic positions were Port Azure `(-1000, -2000)` and Pinewood `(1000, 4100)`. Screenshots and settings are listed in `artifacts/playtests/cycle188/manifest.json`.
- **Visual findings:** Port Azure still shows broad asphalt and detached sidewalk pads at the visible junction. Pinewood still shows a broad dark road surface against sparse, pale terrain after the contour offset. The T-junction apron source fix therefore remains visually unconfirmed at Port Azure; the Pinewood road and mountain composition do not pass the realism target.
- **Runtime:** Both views rendered at noon without rain. Console errors/warnings: 0/0. The exact user-reported barrier/building sites were not available; no live aircraft flight or four-location minimap pixel comparison was performed. This visit does not pass U02, P01/V02, A05/A07/A13, or the citywide road/building checks.
- **Validation:** Full `npm test` passes all 55 test modules; `npm run build` passes (97 modules; 1,122.25 kB JS / 323.92 kB gzip, existing Vite chunk advisory). The grade audit covers 219 roads and five bridge profiles with no class-limit, land, endpoint or profile violations. The road-ground sample covers 334,026 points with maximum separation 0.047831 m. Syntax and CRLF-aware whitespace checks pass.
- **Status:** No requirement status advances; traceability remains 47%. The limited-access highway share and the all-region realism gate remain open.

## Cycle 180 — local map, collision, roads, and urban-detail review

- **Setup:** Current local workspace on base `5f3bb3e3085f68287c29bbf76d0826b63e0d7acc`, seed `1313034049`, 1920×1080 CSS viewport, High quality, clear/sunny at 11:00. Reviewed Downtown central/Palm Avenue, Neon Mile, Port Azure yard, and Westbrook. Additional Port Azure close-ups inspected the new containers and canopy. Files and hashes are listed in `artifacts/playtests/cycle180/manifest.json`.
- **Movement/collision:** At Westbrook `(-2600, 300)`, real W input for 1 s advanced 2.8954 m, with reported speed 2.774 m/s; this is below the 4 m/s walking target and only a single sample. At Port Azure `(-1000, -2010)`, W for 0.8 s advanced 1.9016 m on +Z. A collision probe found the open crane-canopy center clear for on-foot and sedan footprints, while a visible support post blocked under `urban-block-e057d484:yard:gantryCrane:7c8c3862`. No four-side route or exact user-reported blocker was tested.
- **Map/road changes:** The local radar now uses the same positive-Z-south frame as the world; all cardinal heading math and shared geometry parity regressions pass. A post-fix live four-site, one-pixel comparison and all-mode heading drive were not captured. Port Azure's road plan now has two main streets and staggered service connectors instead of many coincident centerlines. Its yard plan produces 190 cargo details after the road revision. The close-up confirms visible containers and canopy detail.
- **Visual findings:** Downtown still has a broad dark road and pale hardscape; Neon Mile still has repetitive boxy massing and an oversized overhang; Port Azure still has extensive bare asphalt and detached sidewalk pieces; Westbrook still has a blank oversized facade, broad empty setback, and a tree placement that obstructs one diagnostic view. These results do not meet the spec's realistic city or frontage targets. Four views do not satisfy the six-view A13 survey or all-region gallery.
- **Runtime/metrics:** After a fresh reload, the page reported 0 console errors and 0 warnings. Render snapshots ranged from 984 to 11,047 draw calls and 1,806,083 to 5,301,128 triangles; no FPS or frame-time measurement was taken. The road audit covered 217 centerlines and five bridges; 333,516 road-ground samples had a maximum 0.047831 m separation.
- **Validation/status:** `npm test` passes all 55 test modules; `npm run build` passes (93 modules, 1,111.07 kB JS / 320.05 kB gzip, existing Vite chunk advisory); `npm run audit:road-grades`, `node --check src/main.js`, and CRLF-aware `git diff --check` pass. No requirement statuses advance; traceability remains 47% (7 Pass, 45 Partial, 10 Not run, 1 Fail). U02, P01/V02, W03/W06, A05/A13, and P06 remain open.
- **Tab cleanup limitation:** The attempt to close the unused Playwright tab was rejected before execution by automatic review because C: had 0 bytes free (OS error 112). The review explicitly prohibited bypassing the check. One project-review tab and one `about:blank` tab remained open. Do not claim the tab-close gate passed.

## Cycle 179 — block-face rendering and Downtown visual checkpoint

- **Setup:** Seed `1313034049`, local Vite at `http://127.0.0.1:4177/`, fresh isolated project tab, 1920×1080 CSS viewport, High quality, clear/sunny at 11:00. Diagnostic placement: legacy local `(-70, 0)` / source-world `(930, 1300)`, camera yaw 0. Evidence: `artifacts/playtests/cycle179/downtown-block-plan.png`; screenshot hash and setup in `manifest.json`.
- **Runtime:** The changed renderer loaded without errors. Browser console reports 0 errors and 0 warnings. One project review tab was closed after capture; only the blank browser tab remained.
- **Visual finding:** The frame still contains a very broad plain dark roadway, an oversized pale hardscape patch, and repetitive box-shaped buildings. This is a direct failure against the detailed-city and visual-quality requirements. The screenshot is a diagnostic sample, not a quality pass.
- **Validation:** Full `npm test` passes; urban block-face tests pass 9/9, collision-probe tests 7/7, building-collision tests 16/16, and massing tests 7/7. `npm run build` passes (91 modules; 1,087.79 kB JS / 313.27 kB gzip; Vite's >500 kB advisory remains). The road-grade audit covers 213 centerlines and five bridges at <=2 m with no land, endpoint, or grade violations. Syntax and whitespace checks pass.
- **Status/limits:** No acceptance statuses advance; requirement traceability remains 47%. Face programs now expose coverage and sidewalk-access targets, but parcel placement does not yet consume every block plan. Exact reported barrier and buildings-in-road sites, four-site map tolerance, all-mode arrow checks, six-view infill survey and regional gallery remain open.

## Cycle 176 — atlas destination selection shares the rendered projection

- **Setup:** Seed `1313034049`, isolated Playwright contexts, normal `Continue city` at Neon Mile `(871.115, -755.529)`, High quality. Atlas click view: 1920×1080 CSS; on-foot marker check: 1536×864 CSS. Evidence: `artifacts/playtests/cycle176/regional-atlas-selection.png` and `minimap-arrow-live.png`.
- **Finding/fix:** The atlas now renders the square world inside a centered 928×928 px map at X=86–1014 on its 1100×1000 canvas. The old click transform used a 1004 px-wide rectangle from X=48, creating up to 378.5 m of edge error. Destination clicks now use the same projection's inverse.
- **Runtime check:** Opened the atlas with M and clicked the displayed Port Azure Terminal marker using Playwright mouse input. The selected destination was `Port Azure Terminal`; navigation reported 4.4 km over five road edges. Then held W for 500 ms at on-foot yaw 0; the player moved +0.944 m on local Z and the tested marker vector was `(0, 1)`, aligned with that movement. Atlas geometry retains square proportions; the regional screenshot still shows broad open areas and repetitive urban loops, so the user's realism complaint remains open. Console errors/warnings: 0/0.
- **Validation:** Full `npm test`, `npm run build` (90 modules; 1,075.08 kB JS / 308.90 kB gzip; existing Vite advisory), `npm run audit:road-grades` (213 roads, five bridge profiles, no off-land/end-point/grade violations), syntax checks and diff check pass. Map geometry tests pass 9/9; map-render parity tests pass 7/7. One live foot heading does not clear the four-site/all-mode radar checks or reproduce the reported barriers/road overlaps.
- **Status:** No acceptance statuses advance; weighted traceability remains 47%. The isolated project review tab was closed after capture.

## Cycle 175 — uniform-scale regional atlas

- **Setup:** Seed `1313034049`, saved Neon Mile player position `(871.115, -755.529)`, High quality, normal `Continue city` load; regional atlas opened with M. Viewport: 1920×1080 CSS pixels. Evidence: `artifacts/playtests/cycle175/regional-atlas-uniform-scale.png`.
- **Finding/fix:** The 10×10 km square envelope previously filled a 1004×928 px inner canvas, stretching horizontal map geometry 8.19% relative to vertical geometry. Fixed line widths also drew 7.6 m local streets as 2.8 px instead of about 0.76 px at the full-map scale. Atlas projection now uses one centered `0.0928 px/m` scale, road strokes use the authored paved width, and fallback building footprints and waypoint labels use the same projected bounds.
- **Visual/runtime:** The full-world view preserves square geographic proportions and makes the small road hierarchy legible without thick strokes merging nearby blocks. This screenshot does not assess street-level infill or close the minimap-arrow, site-specific building-offset, barrier, or building-in-road reports. Reopened the app after HMR and viewed the atlas with 0 console errors and 0 warnings; all Playwright tabs were closed after capture.
- **Validation:** Full `npm test`, `npm run build` (90 modules; 1,074.61 kB JS / 308.76 kB gzip; existing Vite advisory), `npm run audit:road-grades` (213 roads, five bridges, no off-land roads, invalid endpoints or grade violations), and `git -c core.whitespace=cr-at-eol diff --check` pass. Five map-render parity tests pass, including square-scale, physical road-width, waypoint-label and generated-parcel checks.
- **Status:** No acceptance statuses advance. U02 remains Partial pending four-site world/map parity and four-heading foot/car arrow checks; weighted traceability remains 47%.

## Cycle 174 — Downtown civic-circle approach

- **Setup:** Seed `1313034049`, running the local Vite dev server. The Downtown west gate is local `(-72, 0)` / world `[928, 1300]`; sunny at 13:00. The captured viewport is 1536×768 CSS pixels. Evidence: `artifacts/playtests/cycle174/downtown-civic-plaza-final.png`.
- **Input/collision:** With camera yaw `π/2`, actual W for 700 ms moved the on-foot player from `(-72, 0)` to `(-70.098, 0)`, a 1.90 m advance into the plaza approach. Point probes found no blocker at the gate, walkway, and inner ring on foot, nor at the gate for a sedan. These checks cover one entry and do not reproduce the user's reported barrier sites.
- **Visual finding:** The road gate, broad crossing, planted circular plaza and walk rings appear connected. The frame still shows simple facades and broad open/paved space. The viewport and single angle do not meet the 1920×1080, six-view A13 survey or A05 all-region art gate.
- **Runtime:** Console errors/warnings `0/0`. All project-review tabs were closed after the session.
- **Validation:** Full `npm test` passes, including the added civic road/park path regressions. `npm run build` passes (90 modules; 1,073.86 kB JS / 308.49 kB gzip; existing Vite >500 kB advisory). The terrain/deck road audit covers 213 roads and five bridge profiles, with no off-land roads, invalid endpoints, or grade-limit violations; maximum scenic grade is 14.97%. `git -c core.whitespace=cr-at-eol diff --check` passes.
- **Limits/status:** This is one Downtown slice. The minimap arrow, exact invisible barriers, citywide map/building offsets, buildings-in-road cases, regional highway-to-rural/mountain transitions and city realism remain open. No requirement status advances; traceability remains 47%.

## Cycle 173 — rendered road grades and live interchange spot-check

- **Setup:** Current local workspace, seed `1313034049`, High quality. Golden Valley was sampled near `(-4000, 1700)`; a second 1920×1080 capture used sunny 13:00 at the Redstone overpass, local coordinate `(-4457, 3288)`. Evidence: `golden-valley-map-ground.png`, `redstone-interchange-day.png`.
- **Input/collision:** At Golden Valley yaw `0`, actual W for 700 ms moved `+2.69 m` on Z and A for 650 ms moved `+2.52 m` on X. `collisionProbe(-4000,1703)` found no blockers for on-foot or sedan movement. Under the Redstone overpass, W moved the on-foot player `+2.69 m` on Z over 700 ms. These are isolated checks; no car traverse, four-side blocker test, or exact user-reported route was performed.
- **Visual finding:** Golden Valley still shows a broad paved junction, vacant turf and simple farm buildings. The Redstone screenshot shows a very dark, broad bridge underside and sparse frontage. These views do not meet the high-quality city composition target or the citywide no-building-in-road survey.
- **Runtime:** Console errors/warnings `0/0`; one Three.js request was reported aborted during navigation, while the page rendered. All Playwright review tabs were closed.
- **Validation:** Full `npm test` passes. `npm run build` passes (89 modules, 1,069.59 kB JS / 306.93 kB gzip; Vite >500 kB advisory). `npm run audit:road-grades` covers 212 roads, including five bridge profiles; no road is off land, no bridge endpoint is invalid, and no class grade limit is exceeded. Maximum grade is 14.97% scenic, 7.96% on the Redstone highway overpass, and 0.19% on the Starfish causeway. `git -c core.whitespace=cr-at-eol diff --check` passes.
- **Status:** No requirement status advances. U02, P01/V02, W03/W06 and A05/A13 remain open; traceability remains 47%. Cycle 173 checkpoint `8db421a5a1c95e5f7d5e7030416899725f4d6098` is committed and verified on `origin/master`.

## Cycle 166 — four-region city review

- **Setup:** Seed `1313034049`; 1920×1080, High quality, sunny at 14:00. Four isolated Playwright pages reviewed Downtown `(0, 0)`, Neon Mile `(1000, -700)`, Westbrook `(-2412.9, 280)`, and Golden Valley `(-4000, 1700)`. One additional Westbrook house-frontage diagnostic was captured at `(-2422, 256)`.
- **Result:** The four-region review still shows broad asphalt or setback space and simple buildings in Downtown and Neon Mile, low-detail shells in Westbrook, and sparse, angular roadside development in Golden Valley. This fails the intended realism target and does not satisfy the six-view infill or full-region gallery gates. The fifth capture retains a title/continue overlay and is excluded from appearance scoring; a pole appears to overlap the player and needs a separate collision/placement investigation.
- **Runtime:** Console errors/warnings 0/0. All review tabs were closed; none remain open.
- **Validation:** Full `npm test`, `npm run build`, `node --check src/main.js`, and `git -c core.whitespace=cr-at-eol diff --check` pass. The production JS bundle is 1,040.00 kB / 295.98 kB gzip with Vite's existing >500 kB advisory.
- **Limits:** The views do not reproduce the reported minimap arrow, invisible barriers, car blockers, or building/map offsets. No road-to-ground survey, six-view Downtown/Neon Mile gap survey, or complete regional visual gallery was performed. A05/A13 and P01/V02/U02/W03/W06 remain Partial.
- **Evidence:** `artifacts/playtests/cycle166/manifest.json` and the five screenshots listed there.

## Cycle 165 — map and street geometry at Westbrook

- **Setup:** Seed `1313034049`; 1920×1080 viewport, High quality, sunny at 14:00, pixel ratio 1.25 with shadows. Continued in Westbrook Suburbs around local position `(-2415.645, 280)` and captured the regional atlas and street/local-map view.
- **Result:** A real A input at camera yaw π for 700 ms moved X by +2.742 m. In the street view, the crosswalk, road and nearby footprints appear together with the local map. This checks one position and one heading; it does not establish a measured multi-location fit.
- **Runtime:** Console errors/warnings 0/0. The single review tab was closed after capturing both views.
- **Validation:** Full `npm test`, `npm run build`, `node --check src/main.js`, and `git -c core.whitespace=cr-at-eol diff --check` pass. Focused map 5/5, district roads 19/19, building collision 11/11, bridge supports 3/3, and hierarchy 4/4. Build output is 1,039.48 kB JS / 295.74 kB gzip with Vite's >500 kB advisory. Runtime reports 236 road edges / 223.7 km and 4,428 parcels.
- **Observation:** The regional atlas remains loop-heavy. The street still shows broad blank asphalt and green setbacks with simple facades; this does not satisfy the requested realistic city quality. The user's exact player/car barriers and building/map offsets were not reproduced. No vehicle drive or road-ground survey was performed.
- **Evidence:** `artifacts/playtests/cycle165/manifest.json`, `westbrook-atlas-after.png` (SHA-256 `030dafe6385f496cbd14c7c83278510d4f04d795c7b020f3af9decaf7fb4b58c`), `westbrook-reflected-yaw-after.png` (SHA-256 `d2a3e9c25de696f1c9a9dd5bd85e7a6690aea98019320e6435639c3f0a49068c`).
- **Status:** No requirement status changes. P01/V02/U02/W03/W06/A05/A13 remain Partial; full-region alignment, travel, road hierarchy and art gates remain open. The single browser tab was closed after review.

## Cycle 164 — map crossing, parcel clearance, and highway approach

- **Setup:** Seed `1313034049`; two on-foot debug teleports; 1920×1080 viewport, High quality, sunny at 14:00, pixel ratio 1.25 with shadows on. Locations: Downtown-Port route crossing at `(-900, 50)` and Pinewood-Airfield approach at `(1540, 2825)`.
- **Result:** The local map shows the Downtown-Port road crossing the player even though the polyline vertices are outside the map window. Runtime world data reports 236 shared road edges and 223.7 km. The Pinewood-Airfield route is now classified as highway, with an east collector and fifth grade-separated interchange; the road appears in the view beside broad open land.
- **Runtime:** Console errors/warnings 0/0. Both captures were reviewed and all browser tabs were closed.
- **Validation:** Full `npm test`, `npm run build`, `node --check src/main.js`, and `git -c core.whitespace=cr-at-eol diff --check` pass. Targeted tests cover the map crossing, parcel/ramp rotation overlap, raised collision bounds, and all five interchanges. Build output is 1,033.91 kB JS / 293.84 kB gzip with Vite's existing >500 kB advisory.
- **Observation:** The screenshots still show open green land and simple silhouettes. They do not verify a driven interchange, road-ground contact, the user's reported blockers, all four map headings, or detailed city quality.
- **Evidence:** `artifacts/playtests/cycle164/manifest.json`; `map-crossing-player.png` (SHA-256 `a0310e9f63dcd9e1545d7c7c9d67da2aa3b60faa6a9cd44c87b05cb1d43885b`); `pinewood-highway-south-approach.png` (SHA-256 `49420977c81c5fa729f65a97e2cb74728a4a4b124d5239317d3d17a9244cd823`).
- **Status:** The 63-row trace remains 8 Pass / 44 Partial / 10 Not run / 1 Fail (48% weighted). Keep P01/V02/U02/W03/W06/A05/A13 Partial.
- **Browser hygiene:** All tabs were closed after the review.

## Cycle 163 — shared collision vertical clearance

- **Setup:** Runtime seed `1313034049`; on-foot debug teleport to Ridge Lookout at legacy `(x=-314, z=928)`; 1920×1080 viewport, High quality. The capture shows Coastal rain, 21°C, and approximately 20:55 in-game time.
- **Result:** Real Playwright D input held for 700 ms moved the player from about `x=-314` to `x=-311.737609` (`+2.262 m`) at `z=928`, then the player stopped at the visible lookout rail. Player ground height remained about 15.4 m; measured center-to-rail clearance was about 0.74 m. Unit regressions separately confirm an elevated bound does not block an actor below it and missing vertical metadata remains conservative.
- **Runtime:** Console errors/warnings 0/0. The browser was closed after the check.
- **Validation:** `node --test tests/building-collision.test.mjs` passes 10/10; full `npm test`, `npm run build`, and `node --check src/main.js` pass. Build output is 1,032.79 kB JS / 293.45 kB gzip with Vite's existing >500 kB advisory.
- **Limits:** This is a visible rail regression at one site, not a reproduction of the user's reported street barriers and not a vehicle drive. Map offsets, road/building overlap, highway hierarchy and city-art gaps remain unverified/open.
- **Evidence:** `artifacts/playtests/cycle163/manifest.json`; `artifacts/playtests/cycle163/lookout-rail-stops-player.png` (SHA-256 `63d0fe24a71e7c9f02cfecacb08a6711923d3ca2e2a4f46ede9feb603c67b615`).
- **Browser hygiene:** Closed the review browser and all tabs.

## Cycle 162 — regional highway interchanges

- **Setup:** Runtime seed `1313034049`; four on-foot debug teleports at Westbrook south suburban, Golden Valley field, Golden Valley orchard and Redstone main street. Capture viewport 1920×1080, High preset, 14:00; weather and camera headings were not recorded. Separate live movement check was at Westbrook beneath the overpass.
- **Result:** The shared graph now contains four grade-separated overpass plans and eight ground-level access ramps. With real Playwright W input held for 700 ms under Westbrook's overpass, the on-foot player moved 2.75 m along Z and remained grounded. The post-fix camera view exposes the street below the deck.
- **Runtime:** Console errors/warnings 0/0. Four site views still show broad empty land and simple building shells; these do not satisfy the A05/A13 quality gates. No vehicle traversed an interchange.
- **Validation:** Focused interchange/bridge/traffic tests pass 17/17; full `npm test`, `npm run build`, `node --check src/main.js`, and `git -c core.whitespace=cr-at-eol diff --check` pass. Build output is 1,032.38 kB JS / 293.29 kB gzip with Vite's >500 kB advisory.
- **Remaining:** Drive all interchanges and major bridges/tunnels; verify terrain fit, merges, map alignment, and the user-reported street barriers/building offsets. Continue city infill and massing work. W03/W08/P01/P02/V02/U02/A05/A13 remain Partial.
- **Evidence:** `artifacts/playtests/cycle162/manifest.json` and the five PNG captures beside it.
- **Browser hygiene:** Closed all review tabs after the live input check.
- **Git:** Feature/test/docs/evidence checkpoint `2df7f42074c6a317e662d3028107daa96fc6fae6` was pushed to `origin/master` and confirmed with `git ls-remote`.

## Cycle 145 — Downtown and Neon Mile rooftop equipment

- **Setup:** Seed `1313034049`; local `(950, 6.88, -380)`; first-person yaw `2.98` / pitch `-.05`; 1920×1080; High quality; sunny/dry at 13:00.
- **Result:** 266 of 324 eligible tall Art Deco and office-tower roofs receive deterministic antennas, HVAC housings, tanks, or rooftop pergolas. Round mechanical components now render as cylinders. All parts remain inside parcel footprints and the existing roof-silhouette clearance.
- **Coverage:** Downtown 96/107 (89.7%); Neon Mile 170/217 (78.3%).
- **Runtime:** 1,555 active regional parcels; 1,578 renderer calls, 3,296,425 triangles, 617 geometries, and 20 textures. Browser console errors/warnings: 0/0.
- **Validation:** `npm test`, `npm run build`, and `git diff --check` pass. Build output is 833.96 kB with Vite's >500 kB advisory.
- **Remaining visual issues:** The street-level frame does not make the new roof machinery legible. Long plain wall stretches and open setbacks remain; the city does not yet meet A05's high-detail visual target or A13's six-view, 100 m survey. A05/A13 remain Partial.
- **Evidence:** `artifacts/playtests/cycle145/rooftop-facing-street.jpg` and `manifest.json`.
- **Browser hygiene:** Closed the final isolated Playwright tab after capture; no tabs remain open.
- **Git:** Feature/test/evidence checkpoint `079a63b8b1970f0ca4d7397945970f1d92c46758` is the verified GitHub `master` head.

## Cycle 144 — Neon Mile tiled storefront terraces

- **Setup:** Seed `1313034049`; local `(863.69, 3.08, -743.11)`; third-person yaw `0` / pitch `.42`; 1920×1080; High quality; sunny/dry at 13:00.
- **Result:** 72 of 288 eligible Neon Mile commercial parcels (25%) receive deterministic warm-stone terrace paving in two bands beside the storefront entry walk. The sampled view shows the tile joints and adjacent planter beds; the centered 1.4 m entry route remains open. The other storefronts retain planted beds.
- **Runtime:** 1,555 active regional parcels; 1,652 renderer calls, 2,806,238 triangles, 696 geometries, and 20 textures. Browser console errors/warnings: 0/0.
- **Remaining visual issues:** Building massing still reads boxy and residential turf remains bare in places. This single 1920×1080 view does not complete A13's six-view, 100 m survey; A05/A13 remain Partial.
- **Evidence:** `artifacts/playtests/cycle144/neon-mile-terrace.jpg` and `manifest.json`.
- **Browser hygiene:** Closed the review tab; no Playwright tabs remain open.

## Cycle 143 — Neon Mile storefront frontage planting

- **Setup:** Seed `1313034049`; local `(863.69, 3.08, -743.11)`; third-person yaw `0` / pitch `.42`; 1536×768; High quality; sunny/dry at 13:00.
- **Result:** Eligible Neon Mile Art Deco and mid-rise storefronts now receive two additional low street-edge beds beyond the paired entry beds. The live runtime reports 1,268 active garden beds, up from 634 before the change, with 1,420 active regional parcels.
- **Remaining visual issues:** This single view is below the 1920×1080 six-view gate. Residential turf remains bare in places, building massing still looks boxy, the new-game spawn opens on a large grass field, and the regional atlas remains loop-heavy. A05/A13 remain Partial.
- **Runtime:** High preset; 1,038 renderer calls, 3,178,111 triangles, 636 geometries, 20 textures, 414 active street-furniture pieces. Browser console errors/warnings: 0/0.
- **Evidence:** `artifacts/playtests/cycle143/default-spawn-before.png`, `neon-mile-before.png`, `neon-mile-frontage-after.png`, `neon-mile-map-before.png`, and `manifest.json`.
- **Browser hygiene:** Closed the isolated review tab; left the pre-existing `about:blank` tab open.

## Cycle 142 — Neon Mile mixed-grain street links

- **Setup:** Seed `1313034049`; local `(863.69, 3.08, -743.11)` on the new Lantern Row; third-person yaw `0` / pitch `.42`; 1920×1080; High quality; sunny/dry at 13:00.
- **Result:** The new curved/angled link is walkable and renders with the shared yellow centerline and sidewalks. Neon Mile has 23 local roads spanning 11.43 km and 496 deterministic frontage parcels, up from 456; 65 parcels lie on the eight new streets. The metro core now has 860 parcels, up from 820. Within 100 m of the reviewed block center, parcel frontage rises from 10 to 12.
- **Remaining visual issues:** The eye-level view still shows simple building massing and unprogrammed green ground. The zoomed-out atlas still reads as loop-heavy. The 100 m, six-view infill survey and the visual portion of the new topology gate remain open; A05/A13/A14 are Partial.
- **Runtime:** High preset; 991 renderer calls, 2,931,749 triangles, 459 geometries, 20 textures, 415 active sidewalk furniture pieces, and 1,420 active regional parcels. Browser console errors/warnings: 0/0.
- **Evidence:** `artifacts/playtests/cycle142/neon-mile-lantern-row-after.png` and `artifacts/playtests/cycle142/neon-mile-atlas-infill-after.png`; metadata in `artifacts/playtests/cycle142/manifest.json`.
- **Browser hygiene:** Closed the isolated review tab; left the pre-existing `about:blank` tab open.

## Cycle 141 — Neon Mile street detail review

- **Setup:** Seed `1313034049`; local `(900, 7.99, -895)`; third-person yaw `0` / pitch `.42`; 1920×1080; High quality; sunny/dry at 13:00.
- **Result:** Urban road centerline and edge patterns render, core commercial windows use closer spacing, and a chunk-streamed red hydrant renders on the sidewalk. Active streamed chunks report 373 street-furniture instances.
- **Remaining visual issues:** The sampled block still shows broad bare asphalt, large green gaps, and simple building masses. The six-view, 100 m gap survey has not been completed; A05/A13 remain Partial.
- **Runtime:** Renderer snapshot: 1,082 calls, 3,374,768 triangles, 646 geometries, 21 textures. Browser console errors/warnings: 0/0.
- **Evidence:** `artifacts/playtests/cycle141/neon-mile-before.png`, `neon-mile-after.png`, `neon-mile-furniture-after.png`, and `manifest.json`.
- **Browser hygiene:** Closed the isolated review tab and left the pre-existing `about:blank` tab untouched.

## Cycle 140 — Urban intersection review

- **Setup:** Seed `1313034049`; Neon Mile at local `(1000, 12.539, -700)`; third-person yaw 0/pitch 0.19; 1920×1080; High quality; sunny/dry at 13:00.
- **Result:** Sidewalk returns and 12 cm curbs now connect around shared junctions. Crosswalk stripes span the full road width and each side has a stop bar. The map uses curved, branching roads, while the street view still reads as boxy because building masses remain simple.
- **Remaining visual issues:** The sampled central junction remains a broad paved area, and the buildings still lack the varied silhouettes and detail expected for the high-quality target. A05/A13 remain Partial; no six-view, 100 m block survey is claimed.
- **Runtime:** Renderer snapshot after streaming: 1,626 calls, 2,698,250 triangles, 622 geometries and 20 textures. Browser console errors/warnings: 0/0.
- **Evidence:** `artifacts/playtests/cycle140/neon-mile-before.png`, `neon-mile-after.png` and `manifest.json`.
- **Browser hygiene:** Closed the isolated review tab and left the pre-existing `about:blank` tab untouched.

## Cycle 139 — Urban facade relief review

- **Setup:** Seed `1313034049`; Neon Mile at local `(1000, 12.539, -700)`; third-person camera; 1920×1080; High quality; sunny/dry at 13:00.
- **Result:** Physical floor bands, cornices and vertical piers now wrap all four faces of Downtown and Neon Mile urban-core buildings. The new detailing is visible on the large side walls in the capture.
- **Remaining visual issues:** The corner still has a broad featureless green gap; road space and nearby building masses continue to read as sparse and boxy. A05 and A13 remain Partial.
- **Runtime:** Renderer snapshot after streaming: 1,618 calls, 2,671,178 triangles, 382 geometries and 20 textures. Browser console errors/warnings: 0/0.
- **Evidence:** `artifacts/playtests/cycle139/neon-mile-relief-review-1920x1080.png` and its manifest.
- **Browser hygiene:** Closed isolated review tab 1 and left the pre-existing `about:blank` tab 0 untouched.

## Cycle 124 - Palm Heights material and yard pass

- Reviewed the detached-house frontage at (365, 32.68, 1270), yaw 0, pitch 0.19, medium quality, DPR 1.25, clear noon and 21:00. The day view shows shingle relief, stronger wall grain, frontage trim, gable vent, paver joints, mailbox and raised edged planting beds. The night view renders without errors; four nearby point lights were active in the snapshot, but a distinct lamp spill is not clearly visible from this camera.
- Both retained captures are 1920x1080. Console after clean reload: 0 errors and 0 warnings. The single Playwright session was closed after review.
- npm test passes 93 cases. npm run build, node --check src/main.js and git diff --check pass. Vite reports the 781.46 kB JS bundle over its 500 kB advisory size. The live render snapshot reached about 1.13M triangles; no sustained FPS claim is made.
- This remains a low-poly street scene with simple house massing and large empty lawns. A05 is still Partial. Evidence and hashes are recorded in artifacts/playtests/cycle-124-manifest.json.

## Cycle 123 — Palm Heights atlas and house-front review

- At seed 1313034049, 1920×1080, medium quality, pixel ratio 1, I compared the old nested-loop atlas with the 24-road Palm Heights plan. The new streets are irregular, connected and readable as hillside routes, but their tight central loops still make the district busy. The route graph reports 147 edges and 182.9 km; seeded building generation reports 3,080 parcels.
- At local position (365, 32.68, 1270), yaw 0/pitch 0.19, the daylight view shows the street-facing windows, bay, porch canopy and posts. The clear 21:00 view confirms day/night rendering but still reads as a simple low-detail house with a large untextured walkway. Four nearby point lights are active; nearest pole is 9.53 m away. Console: 0 errors, 0 warnings; browser closed with no tabs.
- `npm test` passes 93 cases, build and diff check pass. See `cycle-123-palm-heights-atlas-1920x1080.png`, `cycle-123-palm-heights-house-front-day-1920x1080.png`, `cycle-123-palm-heights-house-night-1920x1080.png` and `cycle-123-manifest.json`.
- **Limits:** This does not clear A05/A06. Palm Heights’ layout and home front improved, but building forms/materials, ground detail, street props and all-region visual review remain well below the spec target.

## Cycle 122 — Golden Valley road topology and regional ground placement

- Golden Valley’s former parallel lanes became uneven field loops and connectors. Regional building, landmark and vegetation placements now sample the same blended height used by walking and camera collision. The resulting atlas is less grid-like; street-level quality remains low.
- **Limits:** One region and selected Palm Heights parcels were reviewed. No universal no-float claim; road shoulders, facade complexity and A05/A06 remain open.

## Cycle 121 — Sidewalk streetlight day/night sample

- Added 48 m sidewalk-light spacing with land, junction, road and obstruction filters. Palm Heights day/night views and the full atlas were captured. The current 21:00 sample activates four nearby point lights; the closest pole is 9.53 m away.
- **Limits:** Visible spill and pole placement still need review in every district; no A06 acceptance is claimed.
## Cycle 120 — Golden Valley road width and contact

- Replaced the implicit 15 m half-width for untyped roads with explicit class widths: local/farm links 7.6 m total, ordinary connectors 8.4 m, ring roads 9.2 m, truck route 10.4 m, and bridges 9.6 m. Reduced regional road lift from 0.08 m to 0.035 m and lane-marking lift to 0.02 m above pavement/deck.
- Compared the Cycle 118 hub view with a 1920×1080 noon/sunny Playwright view at the same Golden Valley junction, then viewed a road approach 25 m south. Road ribbons join continuously and no obvious ground gap is visible in these sampled views. `npm test` passes 90 cases, production build and diff check pass, browser errors/warnings are zero, and no tabs remain open. See `cycle-120-manifest.json` and the two after images.
- **Limits:** The camera at the crossing still sees a broad paved union because four centerlines meet at the hub; the approach view confirms the arms are narrower, but shoulders remain abrupt. The test covers one site only. The low-detail farm buildings, sparse street furniture, all-region road contact and A06/A05 visual gates remain open. The build retains its large JavaScript chunk warning.

## Cycle 119 — Regional architecture detail pass

- Added checked foundation plinths to sufficiently level parcels, supported storefront awnings on commercial and Art Deco kits, and stepped top profiles on Art Deco and office buildings. Gabled house roofs now use a thin inset deck to avoid a broad flat slab under the pitched roof. Camera/building bounds include roof and crown height.
- `npm test` passes 89 cases; production build and diff check pass. Local browser startup completed with 0 console errors/warnings; the browser was closed afterward. No close street-level review was made, so visual contact, clearance, night appearance and frame cost remain unverified.
- **Limits:** A05 remains Partial. Building bodies still use broad box forms and this pass is a detail improvement; a fully authored high-quality neighborhood and multi-view review remain necessary.

## Cycle 118 — Organic district streets, sidewalks and lateral movement

- Removed the generated square grids from Palm Heights, Golden Valley, Redstone, San Amaro Airfield and Starfish Key; added named regional routes in Pinewood, Silver Lake, West Cape and Northern Range. Ten hubs now generate 3,087 stable street-front parcels. Sidewalk geometry is terrain-conformed and clipped to land and junction approaches in Palm Heights, Redstone, Starfish Key and West Cape.
- Fixed the on-foot camera-relative strafe basis. At yaw 0, actual A and D input moved the player in the expected directions at an unobstructed debug location; A changed x by -0.0396 m and D by +0.0396 m during 0.9 second holds. Three direction tests pass. Player and traffic wheel cylinders increased from 24 to 40 radial segments.
- Atlas before/after and close views: `artifacts/playtests/cycle-118-city-atlas-before.png`, `cycle-118-city-after-atlas.png`, `cycle-118-city-spawn-before.png`, `cycle-118-city-after-spawn.png`, `cycle-118-golden-valley-walk.png`, `cycle-118-redstone-sidewalks-after.png`. `npm test` passes 88 cases; production build, syntax and diff checks pass. Browser console: 0 errors, 0 warnings.
- **Limits:** The close views still show blocky building massing, sparse frontage and simple materials. The Playwright page reported 1.28 FPS during one 1.56 second sample; no sustained performance or normal-play movement speed claim is made. Roof contact, terrain road contact and facade detail remain open. Vite retains the 500 kB chunk advisory.


## Cycle 117 — Detailed traffic car shape

- Detailed traffic cars have a shaped body, sloped glazing, roof, bumpers, mirrors and pillars. A setup car stopped 4.65 m from the player and resumed after actual W; `artifacts/playtests/cycle-117-traffic-coachwork.png` reviewed. Tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** One car sampled. The shape is still stylized and shared; proxy cars, other scales, night lights, contact and performance remain open.


## Cycle 116 — Traffic turn transitions

- Lane offset and visible heading blend over seven meters after a graph node. A 90-degree continuity unit test passes; one controlled shallow turn showed at most 0.17 m position step across 223 sampled frames, with the other car yielding and later resuming. Reviewed `artifacts/playtests/cycle-116-traffic-turn.png`; tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** The screenshot view is partly obstructed. Sharp turns, U-turns, road-edge clearance and vehicle collision remain open; this is not steering physics.


## Cycle 115 — Arterial traffic crossings

- Same-grade intersections split the local traffic graph, which now includes four nearby arterials and four additional cars. At one setup crossing, an arterial car waited for a local car then both continued. Reviewed `artifacts/playtests/cycle-115-mixed-junction.png`; actual mouse/W controls exercised; tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** One controlled crossing. Turning, multi-car behavior, road grounding, long-run population and performance remain open; traffic and GPS still use separate graphs.


## Cycle 114 — Junction yielding

- Added a closest-approach right-of-way rule for shared Westbrook graph junctions. A two-car setup showed one waiting and then resuming after the other cleared; `artifacts/playtests/cycle-114-junction-yield.png` reviewed. Actual mouse drag and W input exercised nearby controls. Tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** One controlled two-car junction; multi-car conflicts, crossings without shared nodes, signals, pedestrian interactions and long-run deadlocks remain unverified.


## Cycle 113 — Westbrook traffic

- Added 20 road-graph cars and rounder spinning detailed traffic wheels. Setup placed the player ahead of one car; it stopped 4.65 m away and resumed after actual W moved the player clear. Reviewed `artifacts/playtests/cycle-113-westbrook-traffic.png`; tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** One car and stop scenario; junction conflicts, pedestrian interactions, takeover, turns, slope contact and performance remain open. The body model is still simple.


## Cycle 112 — Terrain texture coordinates

- Regional terrain now receives its world-space UVs; a tileable noise texture replaces the first striped preview. Reviewed `artifacts/playtests/cycle-112-terrain-texture.png` after actual W input. Tests/build/diff pass, console 0 errors/warnings; browser closed. A short 120-frame final sample measured 16.6 ms median and 17.0 ms p95 at the Westbrook setup point.
- **Limits:** One scene only; seams, other biomes, load cost and sustained performance remain open. The ground still lacks convincing close-range grass.


## Cycle 111 — Residential garden beds

- Added instanced planted beds beside eligible Westbrook house entries. A setup view `artifacts/playtests/cycle-111-house-garden.png` shows one pair; actual W reached the porch along the entry path. Tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** One house sampled; slope contact, vegetation overlap, streaming and performance remain open. The beds and surrounding lawns remain simple.


## Cycle 110 — House recess collision

- Walking and camera checks now use the stepped house volumes. Setup plus actual W crossed the previously solid front recess and stopped at the visible main wall; `artifacts/playtests/cycle-110-house-recess.png` shows the player and camera there. A separate W approach stopped at the porch. Unit tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** One house sampled. Roof camera contact, other layouts, vehicle collision and performance remain open; other systems still use conservative parcel bounds.


## Cycle 109 — Westbrook detached house massing

- A lower front wing and its own gable now break up the detached-house rectangle. A setup view `artifacts/playtests/cycle-109-stepped-house.png` was reviewed; actual W moved 6.72 m toward the entrance before collision stopped movement. Tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** Single sampled house and approach. The conservative collision envelope still covers some empty recesses; other geometry joins, slopes and collision approaches need checking.


## Cycle 108 — Westbrook crossings

- Intersection approach geometry produces 56 zebra crossings. One setup view `artifacts/playtests/cycle-108-crosswalk.png` shows markings on the road; actual A input moved 7.59 m through the marked area. Nearby streetlights still loaded, with 0 active at noon. Tests/build/diff pass, console 0 errors/warnings; browser closed.
- **Limits:** The walk did not cover the full crossing end to end. Other approaches, slopes, sidewalk continuity, traffic yielding and curb ramps need verification or implementation.


## Cycle 107 — Flower placeholders

- Replaced solid faceted flower lumps with an instanced three-stem, petal-shaped cluster. The same Westbrook setup location shows smaller flower shapes in `artifacts/playtests/cycle-107-flower-clusters.png`. Tests/build/syntax/diff pass; browser closed.
- **Limits:** One procedural shape, sampled once; slope contact, biome variation and actual performance remain unverified. The scene remains simple.


## Cycle 106 — Westbrook night lighting

- Up to four nearby point lights illuminate Westbrook at night; lamps brighten with darkness and local lights are disabled indoors. Setup debug check reported 0 active at noon and 3 at 23:00. Reviewed `artifacts/playtests/cycle-106-westbrook-night.png`; tests/build/syntax/diff pass. Browser closed after use.
- **Limits:** A single setup location was inspected. Motion transitions, interiors, collision and performance need testing; the scene remains visually simple.


## Cycle 105 — Westbrook streetlights

- Added instanced poles, arms and emissive lamp heads beside Westbrook local roads, with candidate clearance checks and pole collision footprints. Production preview reports 342 lights; `artifacts/playtests/cycle-105-westbrook-streetlights.png` was visually reviewed. Tests/build/syntax/diff pass; console 0 errors/warnings.
- **Limits:** No local light spill yet; other placements, night appearance, real-input collisions, traffic clearance and performance remain unverified.

## Cycle 104 — Westbrook facade depth

- Added bay windows to road-facing houses and balcony slabs/rails to apartments. Setup views `artifacts/playtests/cycle-104-westbrook-house.png` and `artifacts/playtests/cycle-104-westbrook-apartments.png` were visually reviewed; build, syntax and diff checks pass, console 0 errors/warnings.
- **Limits:** The buildings remain boxy and need richer massing, balcony doors, materials and street context. Other views, collision and performance remain unverified.

## Cycle 103 — Entry-path vegetation clearance

- Added a spatial mask for potential Westbrook entry corridors without regenerating seeded vegetation IDs. The current data audit identified 0 tree trunks, 0 shrubs and 2 flower clusters in the mask; the tree collision set uses the same filtered trees as rendering. A setup preview of the Cycle 101 path loaded without console errors/warnings. Tests/build/syntax/diff pass.
- **Limits:** The conservative mask includes some corridors where paths are omitted. Logical manifest counts are not reduced; this is not a complete visual clearance or streaming-performance audit.

## Cycle 102 — Parked-source save guard

- Saved parked-fleet vehicles now include source coordinates. A regenerated numeric ID is hidden only if its location matches; otherwise the owned car is kept as a standalone saved vehicle. A deliberately stale setup save restored a 90%-condition sedan at its saved position without suppressing an unrelated fleet site; fleet count was 150. The prior browser save was restored afterward. Unit tests, build, syntax and diff checks pass; console 0 errors/warnings.
- **Limits:** Legacy saves without coordinates can leave a duplicate at the old site; stable fleet identities and a real-input acquire/drive/reload matching-source check remain open.

## Cycle 101 — Westbrook entry paths

- Added terrain-following paths from eligible road-facing entries to sidewalks, with junction and road checks and chunk geometry disposal. The Cycle 100 setup viewpoint shows an entry-to-sidewalk path; `artifacts/playtests/cycle-101-westbrook-entry-paths.png` was visually reviewed. Build, syntax and diff checks pass; console 0 errors/warnings.
- **Limits:** Other paths, terrain/vegetation clearance, curb transitions, real-input walking and streaming performance remain unverified.

## Cycle 100 — Westbrook sidewalks

- Added terrain-following two-meter sidewalk strips beside Westbrook local roads, omitting segments near junctions. A setup view shows sidewalks on both sides of the sampled street; actual A input moved 5.16 m across the road area. Screenshot `artifacts/playtests/cycle-100-westbrook-sidewalks.png` visually reviewed. Build, syntax and diff checks pass; console 0 errors/warnings.
- **Limits:** Curbs, crosswalks, driveways, door connections, junction continuity, slopes, vegetation and broader movement checks remain.

## Cycle 099 — Farmstand purchase, exit and reload

- A setup save at 62%/$100 and setup teleport to the moved entrance were followed by actual H, E, Shift+W and E. The purchase saved 100%/$40; the player entered the market, reached its exit and returned outside. Reload + Continue restored 100%/$40 and the outside position. Console: 0 errors/warnings.
- Added missing dollar signs to first-aid feedback; build, syntax and diff checks pass after the text change. Full normal travel and a fresh runtime check of that feedback remain open.

## Cycle 098 — Golden Valley farmstand storefront

- Replaced the farmstand tower-style model with a lower storefront and moved its interaction point to the centered eastern door. From a setup position 10 m away, actual W moved 5.18 m to the prompt and actual E entered Farmstand Market. Screenshot `artifacts/playtests/cycle-098-farmstand-exterior.png` visually reviewed; tests/build/syntax/diff pass; browser console 0 errors/warnings.
- **Limits:** H purchase at the moved point, exit, reload and full normal travel remain unverified. The facade, sign, access path and landscaping remain basic; collision bounds retain the original landmark dimensions.

## Cycle 097 — School and first-aid interaction

- The Westbrook school interior now has the correct name and a centered facade interaction point; Golden Valley Farmstand now provides first aid. Existing interior IDs remain unchanged. With setup teleport, actual E entered Westbrook School Hall; an actual H purchase at the Golden Valley entrance restored 62%/$100 to 100%/$40 and saved both values. Screenshot `artifacts/playtests/cycle-097-farmstand-service.png` was visually reviewed. Test suite/build/syntax/diff pass; console 0 errors/warnings.
- **Limits:** Normal travel and reload after the relocated purchase were not tested. The farmstand entrance still lacks a convincing doorway and access path; school camera/approach and other interior alignments remain open.

## Cycle 096 — Westbrook School facade

- Added school-specific windows, roof trim and framed entry geometry. The Cycle 095 setup view now shows the facade details; screenshot `artifacts/playtests/cycle-096-school-facade.png` visually reviewed. Build, syntax and diff checks pass; browser console 0 errors/warnings.
- **Limits:** The facade is still basic. The school's existing public interior is labeled Farmstand Market and its interaction point does not align with the modeled entrance; the health-kit shop relies on that name. Those issues and normal-input approach remain open.

## Cycle 095 — Ground regional landmarks

- A diagnostic ray identified the Westbrook overhead surface as the school landmark: its base was at y=29.423 m, 12 m above its y=17.423 m terrain elevation. Regional landmark geometry starts at local y=0, so its instance placement now uses terrain elevation rather than adding half its height. Development teleport also places the camera with the player.
- The same setup view now shows a large school wall meeting the ground instead of a dark overhead underside. Screenshot `artifacts/playtests/cycle-095-grounded-school.png` was visually reviewed. Build, syntax and diff checks pass; console 0 errors/warnings.
- **Limits:** The wall remains visually plain. Other landmarks, foundations on slopes, interiors and normal-input approaches remain unverified.

## Cycle 094 — Junction markings

- Regional road center dashes are omitted near another road at the same grade. Automated checks cover same-road, crossing and bridge separation. In a setup view at the Westbrook crossing, the previously overlapping center dashes are absent. Screenshot `artifacts/playtests/cycle-094-clear-junction.png` was visually reviewed. `npm test`, build, syntax and diff checks pass; console 0 errors/warnings.
- **Limits:** Other junctions, nearby parallel roads, driving and startup performance remain unverified. The screenshot also shows an unexplained dark surface overhead; the junction still lacks crosswalks, stop lines and traffic design.

## Cycle 093 — Westbrook entry detail

- Added doors, platforms, canopies and posts to street-facing Westbrook parcels and expanded their conservative collision bounds. The setup preview shows the entry features; screenshot `artifacts/playtests/cycle-093-westbrook-entries.png` was visually reviewed. Production build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** Repetition, simple building massing, missing sidewalks and landscaping remain. Entry-adjacent movement and collision were not tested with actual input.

## Cycle 092 — Westbrook street-facing parcels

- Generated 362 Westbrook parcels from street segments, replacing 1,004 grid-lattice parcels; 4,245 regional parcels remain. Buildings use road-oriented rotation and collision bounds account for rotation. Screenshot `artifacts/playtests/cycle-092-westbrook-roadfront.png` was visually reviewed: streets are less grid-like but buildings remain boxy and detail is sparse.
- A save seeded inside a new building restored at a clear point 10 m away, retained $123 and allowed 2.75 m of actual W movement in one second. Existing tests, build, syntax and diff checks pass; browser console 0 errors/warnings.
- **Limits:** No broad save/fleet migration, landmark access, normal-input route or traffic check; junction markings, sidewalks and building detail remain open.

## Cycle 091 — Initial authored Westbrook roads

- Replaced the Westbrook square street grid with 14 authored collectors, loops and branches. Automated routing finds a regional route from a point on each new street; tests/build/diff pass. Final atlas screenshot `artifacts/playtests/cycle-091-westbrook-final-atlas.png` was visually reviewed. Console: 0 errors/warnings.
- **Limits:** A ground-level setup view shows overlapping junction markings and repetitive lattice buildings. No normal-input driving, traffic-intersection or save/fleet migration verification was performed. The new network is an initial slice, not a finished neighborhood.

## Cycle 090 — Round wheels

- Replaced parked vehicle box wheels with cylinder instances and made the player sedan's hubs visible. The player sedan screenshot `artifacts/playtests/cycle-090-round-wheels.png` was visually reviewed; actual E entered it and W changed the four wheel rotation values from 0 to -52.58 radians. Browser console: 0 errors/warnings; build and diff checks pass.
- **Limits:** Close inspection of parked vehicles, wheel-ground contact and steering across classes remains. A trial deformation of the Westbrook grid still looked like a grid and was discarded.

## Cycle 089 — On-foot pace

- Increased walk/run/sprint targets to 3/5/7 m/s. At the same Westbrook setup location, actual W input for two seconds moved 3.79 m before and 5.74 m after; Shift+W moved 9.61 m and Ctrl+W moved 13.42 m after the change. The test suite, production build and diff checks pass; browser console had 0 errors/warnings.
- **Limits:** Short straight-line samples do not verify movement feel, collision safety or animation across the world.

## Cycle 088 — Regional gable walls

- Added instanced, facade-colored triangular walls beneath pitched roofs for regional houses and rural buildings. The Westbrook setup viewpoint shows the gable ends filled; screenshot `artifacts/playtests/cycle-088-gable-walls.png` was visually reviewed. Browser console: 0 errors/warnings. Production build, syntax and diff checks pass (739.81 kB bundle; existing Vite advisory).
- **Limits:** Other roofs and closer wall alignments remain unverified, and regional buildings still lack sufficient variety.

## Cycle 087 — Player-reported movement and geometry

- Corrected screen-relative on-foot strafe and circular wheel scaling. Repositioned regional roof panels and equipment; subdivided regional road geometry and sampled its edges against terrain. The injury path now uses collision speed before resetting it.
- Actual A input at camera yaw zero moved x=4 to x=5.46 (screen-left). At a setup teleport to a Westbrook intersection, the production preview showed the road meeting ground there with visible markings; `artifacts/playtests/cycle-087-westbrook-road.png` was visually reviewed. The buildings still appear repetitive and an open gable is visible. Browser console: 0 errors/warnings. `npm test` passed 65 executions including a duplicated save suite; build, syntax and diff checks pass (739.16 kB bundle, existing Vite advisory).
- **Limits:** Additional road/bridge and roof inspection, real-input driving and wheel checks, live injury, movement speed tuning and city variety remain.

## Cycle 086 — Player health and first-aid shop

- Added bounded player health and a persistent HUD value. High-speed car impacts damage the player. Farmstand Market sells a $60 first-aid kit through H; purchase restores health to 100% and atomically saves health with the reduced cash balance.
- Production preview used a setup save at 62% health/$100, setup teleport to the Farmstand Market entrance, then actual H input. Health became 100%, cash became $40, and localStorage recorded both; reload + Continue restored 100%/$40. `npm test` passes 65 tests; syntax/diff/build pass (738.85 kB; Vite chunk advisory); browser console: 0 errors/warnings. Screenshot `artifacts/playtests/cycle-086-health-kit-purchase.png` was visually reviewed.
- **Result/limits:** G05 advances but remains Partial. Live high-speed crash damage, broader shops/garage purchases and economy balance remain open.

## Cycle 085 — Repeatable foot, car and boat trials

- Added the Neon Mile foot dash, Palm Heights road sprint and East Channel boat circuit. Their clocks start only in the matching movement mode; results are timed and reward cash. Trials can restart after completion, and mission save normalization accepts each new kind.
- Production preview: actual F started the Neon Mile dash with Nico Flores. Setup teleport placed the on-foot player at the finish; the game reported 3.2 seconds, awarded $100 and saved the completed result. Reload + Continue restored the trial result and cash. `npm test` runs all 51 tests; syntax, diff and production build pass (737.17 kB with Vite's existing advisory). Browser console: 0 errors/warnings. Screenshot `artifacts/playtests/cycle-085-repeatable-foot-trial.png` was visually reviewed.
- **Result/limits:** G06 advances with three repeatable trial definitions and 27 discoverables. Full normal-input route checks and live car/boat challenge starts/finishes remain; G06 stays Partial.

## Cycle 084 — Regional scenic discoveries

- Added 14 named discoveries at accessible, tested land-road destinations, one per region. With the existing 13, the game reports 27 total. The production preview loaded without console errors; setup teleport placed the player at Civic Plaza Steps, and the existing proximity trigger changed the HUD from `0 / 27` to `1 / 27` and persisted the discovery name. Screenshot `artifacts/playtests/cycle-084-regional-discovery.png` was visually reviewed.
- `npm test` runs all 48 tests successfully. The scenic test covers all-region coverage, unique names, land/road access and mutable runtime marker records. Syntax, diff and production build pass; bundle is 734.77 kB with the existing Vite advisory.
- **Result/limits:** G06 meets the 25-discoverable count, but stays Partial until three repeatable challenges are added and accessible. Normal-input routes to all added discoveries remain untested.

## Cycle 083 — Service costs depend on vehicle damage

- The production preview began with `$150` and a nearby boat. Actual W/D input reduced boat condition from 100% to 82%; the service action displayed `$23`. Actual G restored the boat to 100%, reduced cash to `$127`, and saved both values immediately. Screenshot `artifacts/playtests/cycle-083-priced-boat-service.png` was visually reviewed.
- Service tests cover healthy vehicles, zero condition, successful purchase and insufficient funds. `npm test` runs all 47 tests; syntax, diff and build checks pass (734.03 kB bundle with the existing Vite advisory). Browser console: 0 errors/warnings.
- **Result/limits:** G05 advances with a paid vehicle-service transaction. Player health, vehicle purchase/shop UI and price balance remain open. U03 now persists both cash rewards and repair spending; owned garage inventory and sparse world changes remain.

## Cycle 082 — Activity cash reward persists across reload

- In the production preview, actual F interacted with Mónica Cabrera and started the Lighthouse activity. Setup teleport placed the on-foot player at the existing objective point; the active game loop marked it complete and paid $150. The HUD showed `$150`; localStorage stored `cash: 150` and `mission.completed: true` in one write. After page reload, Continue displayed `$150` and restored the completed activity.
- Save tests cover cash round-trip, old-save default `$0`, rounding and clamping. `npm test` runs all 46 tests successfully. Syntax and diff checks pass; production build is 733.54 kB with Vite's existing chunk advisory. Browser console: 0 errors/warnings. Screenshot `artifacts/playtests/cycle-082-cash-earned-and-restored.png` was visually reviewed.
- **Result/limits:** U03 adds saved earned cash; G03 has a live activity completion/reward example. G05 remains Partial until health, shop purchases and service pricing exist. The objective was reached using setup teleport, so this is not evidence of a full normal-input Lighthouse route.

## Cycle 081 — Aircraft and boat state survive reload

- Setup teleport placed the player at the airfield plane; actual E/W drove it to a water-impact recovery at the checked safe land point `(510,-241.7577)`, condition 75%. Actual E exited and wrote plane `{x:510,z:-241.7577,yaw:0,condition:75}` to `transports`. Page reload, actual Continue and actual E restored the same aircraft point and 75% condition; plane performance remained 0.8375 acceleration / 0.9 top speed.
- Setup teleport then placed the on-foot player at the causeway dock; actual E/W/D drove the boat into the shoreline, reducing condition to 82%. Actual E exited onto shore and saved `{x:195.0001,z:-383.0096,yaw:2.6247,condition:82}`. Reload, Continue and actual E restored the boat point, condition and reduced factors (0.892 / 0.937). Screenshots `artifacts/playtests/cycle-081-restored-plane-condition.png` and `artifacts/playtests/cycle-081-restored-boat-condition.png` were visually reviewed.
- Save tests verify plane/boat records round-trip, absent records in older saves default safely, condition clamps to 0–100, and invalid headings/out-of-bounds coordinates are discarded. `npm test` passes 44/44; syntax, diff and production-build checks pass. Main JS bundle: 733.03 kB with the existing Vite advisory. Browser console: 0 errors and 0 warnings.
- **Result/limits:** V03 passes for vehicle damage-condition persistence across all three vehicle types. U03 remains Partial for currency and owned-vehicle state. Plane and boat states are saved after safe exit; airborne saves and wider migration coverage remain unverified.

## Cycle 080 — Aircraft and boat repair; failed-engine recovery

- In the production preview, actual E entered the prop plane at the airfield. Actual W carried it into the water edge; the plane took damage and returned to its last safe land point. Condition dropped from 100% to 75%, and plane performance factors were 0.8375 acceleration / 0.9 top speed. Repeated actual W presses, released between impacts to reset the crash input lock, reduced condition to 0%; the HUD probe reported `ENGINE STALLED · EXIT AND SERVICE`. Actual E exited to land, and actual G restored plane condition and both performance factors to 100% / 1.0. The screenshot `artifacts/playtests/cycle-080-aircraft-engine-stalled.png` shows the plane at 0% condition and was visually reviewed.
- The same context then used setup teleport to the causeway dock. Actual E/W/D damaged the boat to 82%; actual E exited onto the shore and G repaired it to 100%, with performance factors restored to 1.0. Screenshot `artifacts/playtests/cycle-080-boat-repaired.png` was visually reviewed.
- `npm test` passes 43/43; `node --check` on `src/main.js` and the vehicle helper, `git diff --check`, and `npm run build` pass. Bundle is 731.97 kB with Vite's existing >500 kB advisory. Browser console: 0 errors and 0 warnings.
- **Result/limits:** V07 acceptance is met for car, plane and boat damage/repair and failed-condition recovery. Boat engine failure as a separate scenario and aircraft/boat condition save/reload remain unverified.

## Cycle 079 — Aircraft and boat condition feedback

- Unit coverage verifies aircraft/boat engine output degrades with condition and clamps condition to 0–100. In the production preview, setup teleport placed the player at the causeway dock; actual E boarded the boat, then actual W/D input carried it into the causeway shoreline. Boat condition dropped to 82%; its performance factors became 0.892 acceleration and 0.937 top speed. The vehicle condition HUD displayed 82% in the reviewed screenshot `artifacts/playtests/cycle-079-boat-condition-impact.png`.
- Actual E boarded the prop plane at San Amaro Airfield; holding W+Space took it from the runway to 74 m altitude and 164 km/h. Plane condition stayed 100% in this flight check. Aircraft building/tree impact now applies damage in code, while plane impact behavior was not directly exercised.
- `npm test` passes 43/43; syntax checks, production build, and `git diff --check` pass. Browser console: 0 errors and 0 warnings. Production bundle: 731.97 kB; Vite retains its existing >500 kB advisory.
- **Result/limits:** V07 advances with live boat damage and reduced engine output. Aircraft damage/repair, boat repair, and recovery after an engine stall remain open.

## Cycle 078 — Persist vehicle condition and keep angled cars clear of walls

- In a fresh production-preview context, actual E entered the sedan at `(8,120)`. Actual W input moved along the street; an angled W/D approach to a building then produced real car damage and reduced the condition. On a replay at the wall, the sedan stopped before the facade; after reversing away, the reviewed view showed clear space between body and wall. Screenshot `artifacts/playtests/cycle-078-damaged-clearance.png`.
- Exited safely with condition 86%; the save held the sedan pose and `condition:86`. Reload and actual Continue restored that pose and condition. Actual E re-entry showed 86% condition and road performance factors 0.923 acceleration / 0.944 top speed. The restored-HUD screenshot `artifacts/playtests/cycle-078-condition-restored.png` was visually reviewed. Browser console: 0 errors and 0 warnings.
- Actual G repair reset the car to 100%, restored both performance factors to 1, and immediately wrote `condition:100` to localStorage. A second damaged run reached 72%; after reversing from the wall, save/reload restored the damaged state, and G again persisted 100%.
- Road-car handling now scales acceleration and speed limits by condition; unit assertions verify 100% baseline and reduced performance at 50%. Rotation-aware half-extents now drive both collision checks and save-restoration clearance so a diagonal sedan's body is accounted for.
- `npm test` passes 42/42; `node --check`, production build and `git diff --check` pass. Main JS bundle: 731.39 kB with Vite's existing >500 kB advisory.
- **Result/limits:** V03 passes its parked/stopped entry, collision-condition persistence and safe exit gates. V07 advances for car damage/repair. Aircraft/boat damage/repair, failed-condition recovery, and broader rotated-collision shapes/sites remain open.

## Cycle 077 — Persist taken-over vehicle ownership across reload

- Continued from a fresh production-preview context, used setup teleport to place the player ahead of a detailed Sports traffic car, and allowed normal traffic simulation to stop it. Actual E input took over `npc-traffic-8`; actual second E exited and saved the player beside the car.
- The save stored `{x:-300,z:504.5576,yaw:3.1416,classId:"sports",condition:100,owner:"npc-traffic",sourceId:"npc-traffic-8"}`. Reloading retained the saved position/class/owner/source ID and filtered the same NPC ID from the traffic pool (13 detailed cars). Actual Continue restored the player on foot at the safe exit point `(-297.4494,504.5576)` beside the Sports car. Browser console: 0 errors and 0 warnings. Screenshot `artifacts/playtests/cycle-077-persisted-npc-vehicle.png` was visually reviewed.
- `npm test` passes 42/42; syntax checks, production build and `git diff --check` pass. The main JS bundle is 731.00 kB with Vite's existing >500 kB advisory.
- **Result/limits:** V03 advances: NPC car class, location, yaw, ownership and source identity survive reload. Damage-condition runtime persistence remains unverified. Older saves without ownership fields still normalize to the prior saved-player-vehicle behavior.

## Cycle 076 — Take over stopped NPC traffic vehicles

- A fresh production-preview run found detailed NPC vehicle `npc-traffic-8` (Sports) moving at 5 m/s near `(-300,223.75)`. A setup-only teleport placed the player within interaction range; normal traffic simulation yielded and stopped the car at `(-300,224.7)`. The HUD then displayed `E TAKE OVER SPORTS CAR` and `STOPPED NPC VEHICLE`.
- Actual E input switched to car mode, assigned owner `npc-traffic`, retained source ID `npc-traffic-8`, and reduced the detailed traffic population from 14 to 13. The source car was removed from the NPC pool. Actual second E input exited safely at `(-297.4494,224.7049)`; the Sports car remains the player's current vehicle. Screenshot `artifacts/playtests/cycle-076-npc-vehicle-ownership.png` was visually reviewed.
- `npm test` passes 41/41; `node --check` passes for `src/main.js`, `src/gameplay/vehicle-ownership.mjs` and `tests/world-grid.test.mjs`; production build and `git diff --check` pass. The main JS bundle is 730.31 kB and Vite emits its existing >500 kB advisory. Browser console: 0 errors and 0 warnings.
- **Result/limits:** V01 gains stopped-NPC takeover evidence but remains Partial pending its full appearance/handling gates. V03's save format persists the player's current car, but source ownership identity is session-only and transferred NPC vehicle persistence across reload is unverified. Low-detail proxy traffic is not eligible for takeover; parked fleet vehicles remain a separate entry path.

## Cycle 075 — Class-specific vehicle bodies and Starfish Key road grid

- Six body-style profiles now drive unique body/cab/glass/extras proportions for the sedan, compact, sports car, SUV, pickup and delivery van. The same profiles shape the nearby parked instances. Production-preview C input cycled all six class IDs and reported distinct body/cab dimensions; the reviewed sedan, sports-car and van frames show visibly different silhouettes.
- The land-checked local road grid connects to the Starfish Key causeway endpoint. The runtime fleet probe reports 150 sites across all 14 regions. The world-graph tests sample local edge land/traversability and the fleet test asserts all 14 region IDs.
- Actual E input entered a parked Compact and reported `mode: car`; a second E exited on foot at `(-25,118.5524)`. Browser console: 0 errors and 0 warnings. Reviewed screenshots: `artifacts/playtests/cycle-075-sedan-body.png`, `cycle-075-sports-body.png`, `cycle-075-van-body.png`, `cycle-075-parked-body.png`.
- `npm test` passed 40/40; syntax checks, production build and `git diff --check` passed. Main JS bundle is 729.10 kB; Vite reports its existing 500 kB advisory.
- **Result/limits:** V01 remains Partial: road fleet and class body silhouettes cover all regions, but stopped NPC vehicle ownership/transfer and entry are not implemented. V02 route, drift and surface handling acceptance remains untested.

## Cycle 074 — Roadside parked-vehicle fleet

- Production preview initialized exactly 150 generated slots across 13 regions. The nearest site was a Pickup at `(10.192,40.769)`; screenshot `artifacts/playtests/cycle-074-parked-fleet.png` shows the instantiated vehicle grounded beside the road and the in-range `E GET IN PICKUP` prompt.
- After setup teleporting within 3 m of that site, actual E input entered it (`mode: car`, `PICKUP ACQUIRED`). A second E input exited to on-foot at `(7.641,40.040)`, 2.65 m from the site. The existing starter sedan also still entered and exited with E. Browser console: 0 errors and 0 warnings.
- `npm test` passed 39/39; syntax checks, production build and `git diff --check` passed. Main JS bundle is 726.87 kB; Vite reports its existing 500 kB advisory.
- **Result/limits:** V01 advances for population and interaction, but remains Partial because Starfish Key has no non-bridge road sites, and fully unique bodies and NPC ownership/transfer are unfinished. The generator test verifies deterministic count, spacing, road/land exclusions, valid classes and broad region distribution.

## Cycle 073 — Road vehicle save and restore

- In a fresh production-preview context, started on foot at `(8,120)`, selected Sports car with C, entered with E and opened Pause with Escape to save while driving. The stored record contained a safe return point `(8,117.4494)` and a vehicle `{x:8,z:120,yaw:-1.571,classId:"sports",condition:100}`.
- Reloaded and selected Continue. The player restored on foot at the saved exit point and the vehicle probe retained its Sports class, position, yaw, dimensions and engine profile. Browser console: 0 errors and 0 warnings.
- Save tests verify vehicle round-trip, invalid class and out-of-bounds rejection, condition clamping, and compatibility with saves that lack a vehicle property. `npm test` passed 38/38; production build and `git diff --check` passed. Main JS bundle is 722.60 kB; Vite reports its 500 kB advisory. Screenshot: `artifacts/playtests/cycle-073-persisted-sports-car.png`.
- **Result/limits:** V03 advances to Partial. Runtime saving of a non-default damaged condition and entry into stopped NPC vehicles remain unverified.

## Cycle 072 — Road vehicle classes and safe van exit

- In the production preview, used C near the starter vehicle to cycle through compact, sedan, sports car, SUV, pickup and delivery van. Class probes showed distinct scale, paint, wheelbase, mass, handling limits and audio parameters. Actual E/W sports-car input reached approximately 23–25.5 m/s.
- Entered and exited the delivery van using actual E input. The avatar returned on foot at `(8,117.367)`, 2.633 m from the van center `(8,120)`, visibly outside the body on its camera-facing side. Reviewed `artifacts/playtests/cycle-072-vehicle-classes.png` and `artifacts/playtests/cycle-072-delivery-van-safe-exit.png`.
- `npm test` passed 37/37, production build passed, `git diff --check` passed and the browser console had 0 errors/warnings. Main JS bundle is 721.66 kB; Vite reports its 500 kB advisory.
- **Result/limits:** V01 advances from Fail to Partial for the selectable six-class roster and basic handling/audio differences. V04 remains Partial. The shared body model, single parked vehicle, absent NPC ownership, suspension, horn and broader surface tests remain open.

## Cycle 071 — Give the starter sedan responsive wheels and brake lamps

- **Change:** Replaced the sedan's static wheel meshes with wheel assemblies that can spin and steer. Added rear brake lamps that brighten while braking or reversing; left automatic headlights and the existing tail lamps intact.
- **Validation:** `node --check src/main.js`, `npm test` (35/35), production build and `git diff --check` passed. In the production preview, continued from normal spawn, entered the car with E and held W for 1.2 s; the car moved from x=8 to x=20.09 and the wheel assemblies rotated to -0.60 rad. A/D steering plus Space braking over the next 0.5 s produced front-wheel steering of 0.42 rad, brake-lamp emissive intensity 2.8 (idle is 0.12), and the car continued braking to about 6 km/h. Screenshot `artifacts/playtests/cycle-071-car-controls.png` was reviewed: the headlights illuminate the street and the sedan reads clearly at night, though wheel detail has low contrast in this angle.
- **Result/limits:** V04 is Partial; lights, wheel motion, steering and braking now have live evidence. Horn/audio and the other vehicle classes remain untested. V01 remains Fail because the project still has only one road-vehicle class.

## Cycle 070 — Aircraft and boat duration routes

- **Aircraft:** In the production preview, boarded the plane and used actual W/Space input to take off. Held a continuous W+A flight route while sampling position, altitude, mode and recovery toast every 100 ms. Over 308.4 seconds, integrated distance was 17,878 m; altitude stayed between 229.3 m and 229.3 m, the player remained in aircraft mode, and no recovery occurred. This verifies V08's five-minute aircraft category; it does not assess landing quality.
- **Boat:** After setup steering and recovery attempts, began a fresh timed segment at `(365,-397)` with actual W+A input and 100 ms position/mode sampling. The timed sweep lasted 350.2 seconds and integrated to 6,013.6 m. The player remained in boat mode and the sampler logged zero T recovery events. The boat had taken damage during setup before the timed segment; it remained controllable during the measured route. The route ended near `(421,-510)` at approximately 1 km/h after throttle release.
- **Result/limits:** Together with Cycle 069's 541.3-second car route, all three vehicle categories pass the V08 duration gate without an unrecoverable state. The boat's setup impacts and low speed at the end are disclosed; separate landing, docking, and broader vehicle-handling checks remain open. No screenshot was saved.

## Cycle 069 — Timed normal-spawn route

- Started the production preview at normal car spawn `(8,120)`, entered the starter car, selected Starfish Light in the atlas and drove using actual W/A/D/Space keyboard events. Initial GPS distance was 4.317 km. The HUD reached `ARRIVED · Starfish Light` at 0.0 km.
- Integrated successive car positions sampled every 100 ms: **4,297.8 m** traveled. Wall-clock time from timer initialization immediately before the first control batch to arrival: **541.3 seconds (9:01.3)**, including Playwright tool/batch delays; inputs were released during those pauses. Nearest region entry tracking recorded **Downtown → Neon Mile → Ocean Drive / Pier Lights → Starfish Key**. The revised causeway guidance crossed all three former obstruction points without a stop or recovery.
- W04 passes on this measured route. This supplies V08's five-minute car-category evidence; Cycles 070 also verify the aircraft and boat categories. No screenshot was saved; the region transitions use nearest manifest entry points as the region classification method.

## Cycle 068 — Causeway route regression

- Production preview reloaded after the bridge access tolerance and car recovery corridor changes. Started a new game at normal spawn `(8,120)`, entered the starter car, selected Starfish Light through the full atlas, and used actual keyboard W/A/D/Space input. The initial GPS route was 4.317 km; the HUD reached `ARRIVED · Starfish Light` at 0.0 km.
- The car passed the three prior obstruction locations around `(2142,-1693)`, `(2256,-1828)` and `(2334,-1912)` without stopping or using T. It crossed from Downtown through Neon Mile and Ocean Drive / Pier Lights into Starfish Key. Sampled bridge road access stayed at or below 7.53 m, within the new 7.6 m join threshold and the movement system's 8 m road corridor.
- Elapsed time and an odometer-based route distance were not recorded, so W04 remains partial. No screenshot or console audit was captured for this run.

## Cycle 067 — Starfish Light route continuation

- Resumed the production preview from the Cycle 066 route state and used actual Playwright W/A/D/Space keyboard events with GPS turn guidance. At GPS 1.2 km, T relocated the stopped vehicle from `(2142.15,-1692.67)` to `(2148.15,-1692.67)`, exactly 6 m. It drove onward and stopped twice more: from `(2255.79,-1828.26)` to `(2261.79,-1828.26)`, then from `(2333.73,-1914.00)` to `(2339.73,-1914.00)`, each a 6 m move.
- Continued to the destination through Ocean Drive / Pier Lights and Starfish Key. The HUD changed from `FOLLOW ROAD · 0.1 KM` to `ARRIVED · Starfish Light` at `0.0 KM`. Three recovery events were used over the obstruction-heavy segment; recovery enabled progress but the recurring collisions remain a defect.
- Elapsed time and a single audited end-to-end distance from a clean normal spawn were not recorded, so W04 remains partial. No screenshot or console audit was captured in this continuation.

## Cycle 066 — Move vehicle recovery off the blocked spot

- Finding: the clear-road recovery could select the car's current coordinates. In the route replay the car remained blocked while the recovery toast claimed success.
- Implemented: car recovery now requires a clear road point at least 6 m from the current position. The search remains bounded to nearby roads with building, tree and traffic clearance.
- Validation: `npm test` passed 33/33, including a regression that excludes a clear-but-obstructive origin; `npm run build` passed (32 modules). In the production preview, E then T moved the normal-spawn car from `(8,120)` to `(-3.84,121.98)`, a 12 m recovery, with the clear-road toast.
- Route evidence: a separate normal-spawn Starfish Light replay used live route geometry to steer through actual W/A/D/Space events. It reached GPS 1.1 km after about 3.3 km of route progress, with `FOLLOW ROAD` guidance, and crossed the nearest-region sequence Downtown → Neon Mile → Ocean Drive / Pier Lights. The car then stopped at an obstruction near `(2185,-1751)`; elapsed time and total distance were not captured, and the updated recovery has not yet been exercised at that exact obstruction. W04 remains partial.
- Limits: the minified JavaScript chunk is 716.41 kB, above Vite's 500 kB advisory. The remaining causeway/arrival and the large dark overhead surface at Starfish Light are still unverified.

## Cycle 065 — Stabilize GPS road joining

- Finding: the live route planner snapped the origin to the single closest road centerline on every frame. Small player movement near a road tie could switch the join road and flip the turn cue.
- Implemented: regional routes can retain their previous origin road while the player is still off-road. The previous snap is retained only within 3 m of the best candidate and 36 m of the player; after the route reaches road tolerance, normal rerouting resumes. Destination changes clear the preferred snap.
- Validation: `npm test` passed 32/32, including parallel-road jitter and clear rerouting cases. `npm run build` passed (32 modules); `git diff --check` passed. Production browser selected Starfish Light from the atlas and displayed `JOIN LEFT · 21 M · THEN RIGHT`; real W input moved the car about 0.4 m while retaining the same cue. The browser frame rate was too low for this to count as a road-join or route-completion acceptance run.
- Limits: W04 remains partial. No total time, full distance or region-transition set was recorded. The production JavaScript chunk is 716.33 kB, above Vite's 500 kB advisory.

## Cycle 064 — Clear-road vehicle recovery and fresh route attempt

- Implemented: vehicle recovery now searches for a walkable road point with clearance for the vehicle body, avoiding buildings, trees and nearby traffic. On-foot recovery keeps its existing safe-ground behavior.
- Validation: `npm test` passed 31/31; `node --check src/main.js`, `node --check src/gameplay/vehicle-recovery.mjs` and `git diff --check` passed. Production build passed (32 modules). In a clean production browser context, pressing E entered the normal-spawn car, T moved it from `(8, 120)` to `(-3.84, 121.98)` and displayed `Vehicle recovered to a clear road`; real W input moved it to `(-2.91, 121.98)` without further damage. Console errors/warnings and external requests: zero.
- Route acceptance: a fresh normal-spawn route to Starfish Light began at 4.3 km. Repeated real input produced oscillating join-road guidance and collisions; the attempt did not complete and W04 remains partial. The production recovery smoke is separate from the failed route attempt.
- Limits: the minified JavaScript chunk is now 715.75 kB, above Vite's 500 kB advisory. Route guidance and driving alignment still need work.

## Cycle 063 — Local production build and asset smoke

- Implemented: pinned the existing Three.js version locally, added Vite dev/build/preview scripts, self-hosted DM Mono and Space Grotesk, and updated the run instructions and license inventory. Production CSS, JavaScript, textures and fonts are emitted to `dist/`.
- Validation: `npm ci --offline` installed 19 packages from the lockfile; `npm run build` passed (31 modules); `npm test` passed 29/29; `node --check src/main.js`, `node --check src/systems/pulse.js` and `git diff --check` passed. Production preview loaded with zero console errors/warnings and zero external requests; requested font files came from the local preview origin. Continue City followed by real W input moved the player from `(4, 122)` to `(4, 124)`.
- Screenshot: captured from the production preview with the Playwright browser tool.
- Limits: Vite reports the minified JavaScript chunk at 714.90 kB, above its 500 kB advisory. A fresh clone on another machine remains unverified. This is an asset/build smoke, not full acceptance.

## Cycle 062 — Starfish Light route arrival

- Date: 2026-12-02 (America/New_York)
- Base SHA: `ea54002fd2be6eceb0872b681d8fb48a0ca73aa2`.
- Browser route: `http://localhost:4176/`, continued from the saved normal-play car position at x≈1,418 m, with the selected destination Starfish Light and GPS 2.2 km.
- Route: Real W/A/S/D and Space input followed the live road guidance, crossed the causeway and reached the selected destination. The HUD displayed `FOLLOW ROAD` during the causeway drive and `GPS 0.0 KM · ARRIVED · STARFISH LIGHT` at arrival; location showed `STARFISH KEY`. A roadside tree collision required T recovery and G service, both normal in-game controls. No developer teleport was used.
- Screenshot: `artifacts/playtests/cycle-062-starfish-route-arrival.png`, captured after arrival while exploring on foot. Visually reviewed; the screenshot shows the Starfish Key landscape, avatar, nearby roadway, and GPS 0.0 km. At the arrival-area camera angle, a large dark overhead surface obscured much of the scene; rotating the camera improved the framing but left this as a visual defect to investigate.
- Browser console: 0 errors and 0 warnings.
- Validation: `npm test` passed 29/29; `node --check src/main.js`, `node --check src/world/routing.mjs`, and `git diff --check` passed. `npm run build` was attempted but failed because `package.json` defines no `build` script; a pinned local runtime/build setup remains required by the spec.
- Limits: This is a continuation of the persisted normal-play route rather than a freshly timed spawn-to-opposite-side run. Total elapsed time, accumulated distance and region transitions were not recorded. W04 remains partial.

## Cycle 000 — Baseline and state instrumentation

- Date: 2026-12-01 (America/New_York)
- Base SHA: `06e94e3`; current changes were uncommitted during the run.
- Browser route: `http://127.0.0.1:4174/` (local Python HTTP server; 4173 returned empty responses in this environment).
- Viewport: 1037 x 655 CSS px for the reviewed desktop scenes.
- Scenarios: load and start the city; hold W for 1 second; toggle the atlas with M; read the diagnostic snapshot.
- Observed: player began at `(4, 0, 120)` and moved to `(4, 0, 125.3)`. Atlas opened and showed the original compact coastal map. Snapshot: 67 building bounds, 60 NPCs, 14 traffic vehicles, 13 scenic spots; 1,484 render calls, 180,034 triangles, 84 geometries and 11 textures in one sampled browser frame.
- Errors: browser console reported 0 errors and 0 warnings after the updated module loaded.
- Visual review: skyline/street proportions read clearly, but the city is a small, sparse prototype. Buildings repeat simple box masses, the atlas only covers the existing coastal core, and remote biomes needed by the spec are not present in this view. The initial 390 px check showed the longer project brand colliding with the live clock; shortening the header label and reducing its mobile type/gap fixed the overlap. Final mobile document width stayed at 390 px and brand/meta boxes no longer intersected. On the reviewed phone screenshot, touch controls stayed visible and the start message appeared; touch movement itself was not tested.
- Evidence: `artifacts/playtests/baseline-spawn.png`, `artifacts/playtests/baseline-city.png`, `artifacts/playtests/baseline-after-input.png` (captured before the title/diagnostics edit), and `artifacts/playtests/cycle-000-mobile.png`. The first images are references, not an art-quality pass.
- Implemented: project title/brand changed to VibeCodingGTA; read-only `window.__VIBE_DEBUG__.snapshot()` added for current bounds, player/camera/mode, mission/weather, entity counts and renderer counters.
- Next change: create the versioned world manifest and coordinate transform, then use it to build connected regional terrain/roads while retaining the original city and its activities.
- Tests: live Playwright route/input and screenshot inspection only; no automated test/build harness exists yet.
- Git: no commit or push.

## Cycle 001 — Deterministic chunk address contract

- Date: 2026-12-01
- Base SHA: `06e94e3` plus Cycle 000 workspace changes.
- Change: pure world-grid address/seed helpers and three focused Node tests; no gameplay world change.
- Automated checks: `npm test` passed 3/3. The generic `node --test` process runner failed with `spawn EPERM`; the npm script invokes the `node:test` module directly. No third-party package is installed.
- Browser route: `http://127.0.0.1:4174/index.html?cycle=001-final`.
- Real input: started the city, held W for 700 ms (player z `120.00→123.81`), then pressed M and observed the atlas open. Debug velocity while moving was `5.17 m/s` forward. Console errors/warnings: 0.
- Screenshot: `artifacts/playtests/cycle-001-atlas.png`, visually reviewed. It confirms the existing atlas still shows only the compact coastal city; this remains a major world-scale gap.
- Git: no commit or push.

## Cycle 002 — Macro world, road graph and regional atlas

- Date: 2026-12-01 (America/New_York)
- Base: `06e94e3` plus uncommitted Cycles 000–001.
- Implemented: versioned `neon-coast-expanded` manifest with a 10 x 10 km envelope and a transform preserving existing local city coordinates; a sampled coastal land mask, elevation field, 14 region entries, 17 connected regional road edges, rendered macro terrain/roads and a full regional atlas. Added a localhost/debug-only teleport setup helper and expanded the read-only snapshot with manifest measurements. Increased fog range for long sightlines and used the regional atlas for the full map.
- Model checks: `npm test` passed 7/7. The 100 m sample reports 85.78 km² land; all 14 region centers pass the land mask; the graph is connected and every sampled road centerline is land or road; northern peak exceeds 850 m. Road centerlines total 38.3 km, below the 180 km spec target. These are model/unit checks, not route acceptance.
- Browser route: local server `http://127.0.0.1:4176/?debug&cycle=macro-3`, 1038 x 655 CSS viewport. Entered the city at normal spawn `(4,0,120)`, then used the explicit debug setup helper to position on the West Cape route at `(-4300, 12.79, -1500)`. The collision probe reported walkable ground and no footprint/traffic overlap. Real Playwright W input for 700 ms moved the player to approximately `z=-1496.26` (3.74 m). M opened the expanded atlas.
- Visual review: the atlas screenshot shows all 14 region labels, a coherent broad land/water silhouette, Silver Lake, and a connected road sketch; city buildings/markers remain concentrated around the retained legacy core. The West Cape screenshot confirms the macro road and terrain render, but remote scenery is a plain green surface with sparse detail, and the local road mesh appears broad and angular from ground level. The spawn screenshot confirms the legacy street remains present. No claim is made for full-world driving or flight.
- Runtime: 0 browser page errors and 2 Three.js warnings about textures marked for update with no image data. A sampled frame reported about 1,280 draw calls, 228k triangles, 88 geometries and 12 textures in this browser; this is not a hardware benchmark.
- Evidence: `artifacts/playtests/cycle-002-city.png`, `artifacts/playtests/cycle-002-west-cape.png`, `artifacts/playtests/cycle-002-atlas.png`.
- Remaining: no active chunk streaming, only 38.3 km of the required >=180 km roads, no measured 12 km² urban/suburban footprint, no dense remote settlements/vegetation, and no continuous cross-map drive or flight. Existing vehicle and mission regressions are still to be checked.
- Next: extend road centerlines and terrain detail, implement chunk activation/eviction, and then test the legacy transports on expanded land.
- Git: no commit or push.

## Cycle 003 — 250 m terrain activation and eviction

- Date: 2026-12-01 (America/New_York)
- Implemented: split the 50 m macro terrain lattice into 250 m mesh chunks. The game activates intersecting land chunks in a 21 x 21 address window around the current player/vehicle and evicts out-of-window meshes with geometry disposal. The shared height/land functions still drive collision checks. Diagnostics now report active chunk IDs.
- Browser route: `http://127.0.0.1:4176/?debug&cycle=stream-2`, 1038 x 655 CSS px. At normal spawn the active land mesh count was 383. With development setup at West Cape it was 295; at Westbrook it was 417. These counts exclude empty water/core cells, not address-window size.
- Real input: at West Cape local `z=-1453`, a held W input for 1.9 s moved to `z=-1443.00` and crossed into the adjacent 250 m terrain row. The active set changed from 295 to 310 and added 15 terrain chunks. A dev setup teleport from West Cape to Westbrook evicted 100 old meshes and loaded 207 for the new window. Three repeated Cape/Brook setup cycles stayed around 455–528 renderer geometries, with no cumulative rise across those short checks.
- Performance spot check: 119 animation-frame intervals at Westbrook during rain measured median 8.3 ms, p95 8.6 ms, p99 12.5 ms (about 120 median FPS) in this Playwright browser. This is a short local-browser sample, not a hardware benchmark or soak.
- Visual review: the spawn screenshot shows the detailed legacy street remains. Westbrook still looks very plain at ground level; the main visible surface is a broad road against low-detail terrain. The atlas continues to show all regions/roads independent of which terrain chunks are active. Screenshots: `artifacts/playtests/cycle-003-streamed-spawn.png`, `artifacts/playtests/cycle-003-westbrook-streaming.png`.
- Runtime: after streamed loading, a separate clone of the asynchronous water texture caused two Three.js empty-image warnings. Replaced the early clone with a second loader-backed texture; a fresh `stream-3` page then reported 0 errors and 0 warnings. `npm test` passed 7/7, and `node --check src/main.js` passed.
- Limits: the 250 m window is square, terrain-only and uses one 50 m mesh resolution. Road ribbons, the atlas, legacy entities and collision data remain global/static. No 20-seam high-speed reverse/return test, entity streaming or long soak has been run.
- Next: add streamed regional vegetation/settlement instances and coarse far terrain, measure loaded geometry across a longer route, then expand roads and region-specific built detail.
- Git: no commit or push.

## Cycle 004 — Inland local road grids

- Date: 2026-12-01 (America/New_York)
- Implemented: added five generated 2 x 2 km local street grids around Westbrook, Palm Heights, Golden Valley, Redstone and San Amaro Airfield. Each full centerline is sampled every 25 m and omitted if any sample falls off land. Local road surfaces render at 8.8 m width and connect through the regional hub centerlines.
- Model checks: `npm test` passed 7/7. The network now contains 105 unique centerlines totaling 214.3239 km; the 14-region graph is reachable; local roads pass land-only sampling and each grid joins at its hub. This satisfies W03's graph/length model gate, while W04 gameplay traversal remains untested.
- Playwright route: `http://127.0.0.1:4176/?debug&cycle=roads-1`, viewport 1038 x 655 CSS px. Entered from normal spawn, opened the regional atlas and visually inspected the new inland street grids. A setup teleport to Westbrook followed by a real 1.9 s W hold moved the player 9.95 m along the local street alignment at local position `(-2600, 300)` to `(-2600, 309.95)`.
- Runtime/visual: atlas displays distinct street grids in the five inland hubs without crossing the lake or coastline. Ground view confirms road/terrain render and labels Westbrook Suburbs, but the surrounding terrain still lacks settlement buildings and vegetation. Runtime snapshot at city: 1,370 draw calls, 177,666 triangles, 188 geometries and 12 textures. A 119-frame sample with atlas open measured median 8.4 ms, p95 12.6 ms and p99 12.7 ms. Fresh page reported 0 errors and 0 warnings.
- Evidence: `artifacts/playtests/cycle-004-road-grid-atlas.png`, `artifacts/playtests/cycle-004-westbrook-ground.png`.
- Remaining: broad street grids alone do not establish the >=12 km² urban/suburban footprint. No developed parcels, buildings or named destinations were added; cross-map drive, high-speed seam stress and vehicle routes remain untested.
- Next: attach seed-based parcels and regional building/landmark assets to the developed hubs, then validate their exclusions and measure urban/suburban coverage.
- Git: no commit or push.

## Cycle 005 — Regional building parcels

- Date: 2026-12-01 (America/New_York)
- Implemented: seeded a 4,871-parcel set across five regional hubs. A 50 m occupancy grid prevents overlapping footprints; parcel centers avoid the land mask's water, road corridors and legacy city core. Each terrain chunk groups nearby building bodies and roofs as instanced meshes. The atlas displays the same parcel layout; nearby collision queries cover car/pedestrian blocking, aircraft impact/landing and exit checks.
- Automated: `npm test` passed 8/8, including deterministic parcel output, >=3,000 parcels, land/road exclusions, parcel separation, connected >=180 km roads, and world envelope/elevation requirements. `node --check src/main.js` passed.
- Browser route: `http://127.0.0.1:4176/?debug&cycle=regional-buildings-final`, viewport 1038 x 655 CSS px. World state reported 4,938 total bounds (4,871 regional + 67 legacy). A diagnostic query centered on `parcel-v1-westbrook-0` returned one building collision hit. Real W input for 1.2 s from Westbrook `(-2600,300)` moved the player to `(-2600,306.32)`.
- Runtime: a 120-RAF local-view sample at Westbrook reported median 9 ms, p95 10.3 ms, p99 12.1 ms, 961 calls, 72,328 triangles, 457 geometries, 13 textures, 417 active terrain chunks and 2,406 active regional parcels. With the atlas open, a second 120-frame sample measured 11.6 ms median, 14.6 ms p95 and 17.5 ms p99 after parcel drawing was batched into one canvas fill. Fresh browser page reported 0 errors/warnings. These samples are specific to the Playwright browser and do not establish device performance or soak stability.
- Visual review: `artifacts/playtests/cycle-005-westbrook-buildings.png` shows simple box homes on either side of the local road. The settlement reads clearly at street level; repeated geometry and empty yards remain visible. `artifacts/playtests/cycle-005-regional-atlas.png` shows the five parcel grids in context.
- Remaining: no 60 authored named destinations, urban-area measurement, remote hub art audit, high-speed vehicle collision, full drive, flight or long soak. No claim is made for these gates.
- Git: no commit or push.

## Cycle 006 — Named destination graph

- Date: 2026-12-01 (America/New_York)
- Implemented: created 60 unique named destinations with stable IDs across all 14 regions. Each point is sampled from the shared road graph and verified on land; the atlas renders a separate destination marker and legend entry. Game diagnostics report the destination count. Developed hub land is sampled separately from a conservative road-area allowance at 25 m resolution.
- Automated: `npm test` passed 10/10, including unique names/IDs, all-region coverage, road/land access checks and developed-area sampling. The five settlement zones contain 17.98375 km² sampled land, 0.1275 km² conservative road area, and 17.85625 km² non-road land.
- Browser route: `http://127.0.0.1:4176/?debug&cycle=destinations-1`, viewport 1038 x 655 CSS px. Entered the city and opened the atlas with M. Snapshot reports 60 destinations; fresh page had 0 errors and 0 warnings.
- Runtime: 120-RAF atlas sample measured median 11.5 ms, p95 12.4 ms, p99 13.2 ms in the Playwright browser.
- Visual review: `artifacts/playtests/cycle-006-destinations-atlas.png` shows all hub grids and destination marks across the map.
- Remaining: destinations are map data and markers only. No selection, waypoint, GPS routing, landmark structure or interior visit is implemented; W07 remains unverified. W02 area clears the model gate, while continuous access across 14 regions remains unverified.
- Git: no commit or push.

## Cycle 007 — Seeded vegetation

- Date: 2026-12-01 (America/New_York)
- Implemented: seeded 35,000 trees across 12 archetypes with four variants each, 60,000 shrubs across eight archetypes and 180,000 flower clusters across eight archetypes. Placements avoid water, macro roads, regional building parcels and the original city core. Trees and ground cover render as per-chunk instances with a near-field visibility limit; tree trunks join player/vehicle/aircraft obstacle checks.
- Automated: `npm test` passed 12/12, including seed checks, count/archetype/variant coverage, land/road/parcel/core exclusions and spacing. `node --check src/main.js` passed.
- Browser route: `http://127.0.0.1:4176/?debug&cycle=vegetation-grounded`, viewport 1038 x 655 CSS px. Diagnostics report the exact 35k/60k/180k populations. At a sampled Pinewood tree, the collision probe returned its trunk bound (1.75 m wide); real D input stopped near the trunk. Fresh page had 0 errors/warnings.
- Runtime: with 420 active chunks and 11,041 trees, 18,757 shrubs, 56,750 flower clusters active, 120 RAF intervals measured 9.1 ms median, 10 ms p95 and 10.3 ms p99. Render: 908 calls, 256,258 triangles, 485 geometries and 12 textures. This is browser-specific, not a soak.
- Visual review: `artifacts/playtests/cycle-007-pinewood-groundcover.png` and `artifacts/playtests/cycle-007-west-cape-trees.png`. Tree silhouettes and colored ground-cover points are visible; terrain stays broad and flat, and close tree crowns remain simplified.
- Remaining: A02's 20-site ground-density review, A04's tree silhouette quality, wind and LOD remain. No all-region art gallery, high-speed route or long soak.

## Cycle 008 — Atlas waypoint routing

- Date: 2026-12-01 (America/New_York)
- Implemented: clicking a named destination on the regional atlas selects it and overlays a highlighted route along the regional road graph. The destination is marked, and development diagnostics report waypoint name, route kilometres and graph-edge count.
- Automated: `npm test` passed 13/13, including routes from Downtown to all 60 named destinations and graph-edge membership. `node --check` passed for `src/main.js`, `src/world/atlas.mjs` and `src/world/routing.mjs`; `git diff --check` passed.
- Browser interaction: fresh page `http://127.0.0.1:4176/?debug&cycle=navigation-route-1`; entered the city, opened the atlas with M, and clicked Sunset Cinema. Diagnostics reported `destination: Sunset Cinema`, `routeKm: 2.4`, `routeEdges: 1`.
- Limits: the regional graph route connects entries and follows macro-edge polylines, then uses a straight segment to the destination center. Turn-by-turn guidance and exact local-road route-following are not implemented; pan/zoom and broader navigation acceptance remain open.
- Git: no commit or push.

## Cycle 009 — Regional tree silhouettes

- Date: 2026-12-01 (America/New_York)
- Implemented: the 12 seeded tree archetypes now select distinct silhouette construction by species, including fan/crown palms, narrow cypress, tiered pine/fir, branching willow, orchard, Joshua tree and broadleaf crowns. Shaded foliage lobes add color variation while using low-poly geometry.
- Automated: `npm test` passed 13/13; `node --check src/main.js` and `git diff --check` passed.
- Browser route: fresh page `http://127.0.0.1:4176/?debug&cycle=vegetation-form-2`; entered and teleported to Pinewood near an oak. The sample had 420 active chunks and 11,041 active trees. A 120-frame sample measured 9.1 ms median, 9.9 ms p95 and 10.3 ms p99; 908 calls, 239,842 triangles, 486 geometries and 12 textures. No console errors/warnings.
- Visual review: `artifacts/playtests/cycle-009-pinewood-tree-forms.png` shows layered evergreen tiers and broadleaf forms in the same forest. The world remains stylized and low-poly.
- Limits: only Pinewood silhouettes were reviewed here. The 20-site density pass, wind, LOD, five-minute drive and mixed soak remain open.
- Git: no commit or push.

## Cycle 010 — Destination landmark structures

- Date: 2026-12-01 (America/New_York)
- Implemented: exactly 25 named landmark structures across all 14 regions, using eight style-specific geometry kits. Deterministic placements are checked clear of land/water boundaries, road corridors, regional parcel footprints and other landmarks; landmark geometry streams by chunk and collision bounds are queried with buildings.
- Automated: `npm test` passed 14/14, including all 25 placements and clearance/non-overlap checks. `node --check src/main.js` and `node --check src/world/landmarks.mjs` passed.
- Browser route: `http://127.0.0.1:4176/?debug&cycle=landmarks-v1`; entered, teleported near Civic Plaza, and verified `__collisionProbe` reports the landmark bound. Fresh page had no errors/warnings.
- Runtime: Downtown 120-frame sample measured 13.6 ms median, 16 ms p95 and 19 ms p99; 1,784 calls, 260,090 triangles, 393 geometries and 13 textures. This is one browser sample, not a soak.
- Visual review: `artifacts/playtests/cycle-010-civic-landmark.png` and `artifacts/playtests/cycle-010-atlas-landmarks.png`. Atlas includes landmark footprints; close-up structure kit quality remains basic.
- Remaining: ten walkable public interiors and entry visits are not implemented. Facade detail and all-region landmark close-up review remain open.
- Git: no commit or push.

## Cycle 012 — Regional parcel facades and roofs

- Date: 2026-12-01 (America/New_York)
- Browser route: fresh page at `http://127.0.0.1:4176/?debug=facades-final-fresh`.
- Scenarios: enter the city, use the development teleport to stage at a Westbrook parcel, inspect the facade/roof view, and hold W for one second.
- Observed: facade windows/frames and roof details render. W moved the player 5.25 m. At the Westbrook parcel the active set contained 2,325 parcels; the renderer reported 1,050 calls, 477,336 triangles, 569 geometries and 16 textures.
- Errors: fresh page reported 0 console errors and 0 warnings. Earlier console output contained stale messages from other server sessions and was excluded.
- Visual review: `artifacts/playtests/cycle-012-westbrook-street.png`. Parcel detail is visible at street scale; this is one representative view and does not satisfy the broad all-region/landmark close-up review.
- Automated checks: `node --check src/main.js`, `node --check src/world/buildings.mjs`, `npm test` (17/17), and `git diff --check` passed.
- Git: checkpoint `4234235b553449a91019f09e81ba33fde18a9281` pushed to `origin/master` and verified by remote head lookup.

## Cycle 013 — Eight regional building kits

- Date: 2026-12-01 (America/New_York)
- Browser route: fresh page at `http://127.0.0.1:4176/?debug=building-kits-final`.
- Scenarios: enter the city; stage at one generated parcel for each kit using the development setup helper; inspect Golden Valley and San Amaro Airfield screenshots; hold W for one second from the Golden Valley setup.
- Observed: all eight kit samples teleported successfully. The corresponding active regional parcel counts ranged from 1,638 to 3,026. Real W input moved 5.28 m. Fresh page reported 0 console errors and 0 warnings.
- Visual review: `artifacts/playtests/cycle-013-golden-valley-kits.png` shows pitched rural/house roof shapes; `artifacts/playtests/cycle-013-airfield-kit.png` shows a taller office family. Remaining parcel massing and surrounding street/ground art still read as basic placeholders.
- Automated checks: `node --check src/main.js`, `node --check src/world/buildings.mjs`, `npm test` (17/17) and `git diff --check` passed.
- Git: checkpoint `8d86f1e50a9158c2a1b4f85f887b371b0d4b23f8` pushed to `origin/master` and verified by remote head lookup.

## Cycle 014 — Tree LOD and canopy wind

- Date: 2026-12-01 (America/New_York)
- Browser route: fresh page at `http://127.0.0.1:4176/?debug=vegetation-lod-wind-v4`.
- Scenarios: enter the city; stage at Downtown, Westbrook, Golden Valley and Pinewood; inspect high/mid/far LOD chunk counts and renderer metrics; hold W for one second after Westbrook setup.
- Observed: all three LOD bands appeared across sampled locations; Pinewood reported 12 high, 51 mid and 326 far-impostor chunks. `windActive` was true and `windSeconds` advanced. Westbrook W input moved 5.43 m. Fresh page reported 0 console errors and 0 warnings.
- Runtime: Pinewood 120-frame sample measured 12.5 ms median, 13 ms p95 and 21.2 ms p99, with 995 calls and 269,754 triangles. This is one browser sample, not a soak.
- Visual review: `artifacts/playtests/cycle-014-pinewood-lod.png`. Distant silhouettes persist outside the full-detail ring. The scene remains dark and rough, and understory density/grounding still need the required 20-site review.
- Automated checks: `node --check src/main.js`, `npm test` (17/17) and `git diff --check` passed.
- Git: checkpoint `2ae72bab1953e1d2d3ee30af2a4a46e1719a64bc` pushed to `origin/master` and verified by remote head lookup.
- Git: no commit or push.

## Cycle 015 — Close ground-cover silhouettes

- Date: 2026-12-01 (America/New_York)
- Browser route: fresh page at `http://127.0.0.1:4176/?debug=groundcover-silhouette-v1`.
- Scenarios: enter the city; stage 20 on-foot sites (14 regional tree samples plus six contrasting extras); confirm tree LOD chunk counts; inspect a first-person Westbrook understory sample.
- Observed: all 20 setup teleports succeeded and each reported active high-, mid- and far-detail chunks. The previous repeated shrub balls were replaced with a smaller, irregular five-lobe instanced shrub. The representative Westbrook screenshot shows the new silhouette at player scale.
- Runtime: 120-frame Westbrook sample measured 12.1 ms median, 15.9 ms p95 and 22.6 ms p99; 1,228 calls, 732,296 triangles, 472 geometries and 13 textures. Single browser sample, not a soak.
- Errors: fresh reload reported 0 console errors and 0 warnings. Earlier retained browser messages came from other server sessions and are excluded.
- Visual review: `artifacts/playtests/cycle-015-westbrook-understory-v1.png`. Only this representative scene received close review; the other staged sites still need density/grounding scores. Several steep hill/water-edge compositions show terrain occluding the view and need a separate camera/terrain review.
- Automated checks: `node --check src/main.js`, `npm test` (17/17) and `git diff --check` passed.
- Git: checkpoint `dd893ce94cea06fb2e4d82e6ce3765a3e5a5b009` pushed to `origin/master` and verified by remote head lookup.

## Cycle 016 — Clip streamed terrain boundaries

- Date: 2026-12-01 (America/New_York)
- Browser route: fresh page at `http://127.0.0.1:4176/?debug=terrain-edge-clipping-v1`.
- Scenarios: enter the city; stage edge scenes in Downtown, Ocean Drive and Port Azure; wait for the third-person follow camera to settle; inspect screenshots. In Port Azure, hold real W for 1.1 seconds after setup.
- Observed: terrain rendered across partial 50 m cells that previously disappeared where land/water or legacy-core masks mixed. Fresh load reported 0 errors and 0 warnings. Real W moved the player 5.76 m; elevation changed -0.04 m over that short inland route.
- Runtime: Pinewood 120-frame sample measured 12.2 ms median, 14.8 ms p95 and 15.7 ms p99, with 995 calls, 278,564 triangles, 649 geometries and 420 active chunks. Single browser sample, not a soak.
- Visual review: `artifacts/playtests/cycle-016-ocean-edge-terrain-clip.png` and `artifacts/playtests/cycle-016-port-azure-terrain-clip.png`. The selected scenes show continuous ground at those points; the Downtown setup 0.4 m from the legacy-core boundary still straddles the transition and is not a pass.
- Automated checks: `node --check src/main.js`, `npm test` (17/17) and `git diff --check` passed.
- Remaining: safe offset samples at the legacy core and coast, steep-slope camera collision, 20-site density scoring, and high-speed terrain seam routes remain unverified.
- Git: checkpoint `9e74e5633b10a9b2fcb0dacab0b78f98375ceb98` pushed to `origin/master` and verified by remote head lookup.

## Cycle 017 — World-scale ground color variation

- Date: 2026-12-01 (America/New_York)
- Browser route: fresh page at `http://127.0.0.1:4176/?debug=terrain-variation-v1`.
- Scenarios: enter the city; stage at Pinewood and Westbrook; wait for the third-person camera to settle; inspect the terrain palette and sample 120 Pinewood frames.
- Observed: broad terrain patches now show smooth, world-positioned color variation. Fresh page reported 0 console errors and 0 warnings.
- Runtime: Pinewood sample measured 10.4 ms median, 11.2 ms p95 and 11.6 ms p99; 994 calls, 278,564 triangles, 496 geometries, 12 textures and 420 active chunks. Single browser sample, not a soak.
- Visual review: `artifacts/playtests/cycle-017-pinewood-ground-variation.png`. This is vertex-color variation only; ground-level detail textures and smooth biome blending remain absent.
- Automated checks: `node --check src/main.js`, `npm test` (17/17) and `git diff --check` passed.
- Git: checkpoint `a394ff6907de8bb959bb701c9708124eb25159a1` pushed to `origin/master` and verified by remote head lookup.

## Cycle 018 — Legacy-city terrain seam repair

- Fresh browser load at `http://127.0.0.1:4176/?debug=terrain-variation-v1&cycle=018-core-seam-fix`.
- The previous terrain mask excluded expanded terrain to local x=-810, while the old ground plane began at x=-800. This left a 10 m strip with no ground; the Cycle 016 point checks had not caught it.
- After extending the plane to the mask edge and easing regional elevation over 180 m, real D input walked from x=-830 through x=-793.43 without a fall. Player y changed from 0.38 m at setup to the legacy floor at 0 m.
- Fresh reload: 0 console errors and 0 warnings. Screenshot: `artifacts/playtests/cycle-018-core-seam-fixed.png`.
- `node --check src/main.js`, `npm test` (17/17) and `git diff --check` passed. This validates the west-edge crossing only; other legacy boundaries, shoreline transitions, high-speed seams and soak remain open.
- Git checkpoint `f6e68a920adf246fe23edb49028456e99634366c` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 019 — Legacy north-edge ground continuity

- Before image at local (0, 1025) showed open water across the north edge: `artifacts/playtests/cycle-019-north-edge-before.png`. The mask excluded regional terrain through z=1030, but the legacy ground plane stopped at z=1020.
- Extended the ground plane by 10 m to meet the mask. The after image at z=1025 shows continuous legacy ground: `artifacts/playtests/cycle-019-north-edge-after.png`.
- Real W input continued across the edge to z=1043.29; player height rose smoothly from 0 to 0.53 m. Fresh page reported 0 errors and 0 warnings.
- `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed.
- Git checkpoint `1263804cbe0f2e3eea764e0f8b853e0d72443741` was pushed to `origin/master` and confirmed by remote head lookup. Other boundaries, shorelines, high-speed crossings, and soak remain unverified.
- Git checkpoint `7f76679f30e2c82cc2429ee5716d75df3677f6df` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 020 — World-aligned terrain surface detail

- Fresh browser loaded Pinewood at local (955, 4045). A procedural 256 px grayscale texture now adds subtle ground detail, mapped in global world coordinates to remain continuous across streamed chunks and clipped land edges.
- Screenshot: `artifacts/playtests/cycle-020-pinewood-detail.png`. This view is rainy night; daylight texture scale/readability and biome-specific grass, soil, sand and rock blending remain open.
- No console errors or warnings. 120-frame sample: 16.7 ms median, 16.9 ms p95, 17.0 ms p99, 994 calls, 278,564 triangles, 420 active chunks, 13 textures. The browser was near 60 Hz; single sample only.
- `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed.
- Git checkpoint `1263804cbe0f2e3eea764e0f8b853e0d72443741` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 021 — Expanded ocean and West Cape shore

- Before: `artifacts/playtests/cycle-021-west-cape-shore.png` shows the green coastal terrain meeting a distant water horizon.
- After: `artifacts/playtests/cycle-021-west-cape-shore-after.png` shows the new repeated water surface, pale sand band, and muted inland coast transition at West Cape. The shore is still polygonal at 50 m terrain spacing and has no foam.
- Real D input walked 15.69 m inland; terrain height rose from 3.553 m to 3.602 m. Fresh page reported 0 errors/warnings. Coastal frame: 916 calls, 146,926 triangles, 308 geometries, 14 textures.
- `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed. East coast, Starfish, lake margins, wake and foam behavior, and high-speed/soak checks remain open.
- Git checkpoint `aa72af79e140654adef0d97f14a0d7bdbc94d1a0` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 022 — Expanded ocean animation

- The expanded-ocean texture now scrolls in two axes. `window.__environmentState()` reports its offset for development checks.
- Playwright observed the offset advance from `[0.0112, 0.0223]` to `[0.0148, 0.0295]` in 1.2 seconds at a West Cape setup. Screenshot: `artifacts/playtests/cycle-022-animated-ocean.png`.
- Fresh load: 0 console errors and 0 warnings. `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed. Existing player-boat wakes over expanded water, shore foam and other coast types remain unverified.
- Git checkpoint `1f83b97a2b3e7020d8d73a5d636a462159420d21` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 023 — City traffic and pedestrian population

- City snapshot now reports 80 vehicles (14 full-detail plus 66 instanced background cars) and 120 pedestrians (60 existing actor groups plus 60 moving instanced silhouettes).
- At normal city spawn, traffic positions changed during a 5-second interval; one vehicle stopped. Minimum measured same-direction, same-lane gap was 9.53 m. Real W input moved 10.49 m. Fresh load had 0 errors and 0 warnings.
- Screenshot: `artifacts/playtests/cycle-023-city-population.png`. Only a small part of the population appears in this forward view; visual distribution is not accepted yet.
- 120-frame sample: 16.7 ms median, 17.0 ms p95, 33.3 ms p99, 2,083 calls, 351,037 triangles, 380 geometries, 18 textures. Single browser sample, ~60 Hz; 600-call target is not met.
- `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed. Signal conflict, merge, medium preset and longer city-route coverage remain.
- Git checkpoint `6bec289f7b45fd204cb467f55abd6bc048f2e5f5` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 024 — Increase visible sidewalk population

- Before screenshot from Cycle 023 showed one visible pedestrian in the forward view. Doubled moving sidewalk proxies from 60 to 120; combined with existing actors the runtime count is now 180 pedestrians and 80 vehicles.
- After screenshot `artifacts/playtests/cycle-024-population-review.png` shows two pedestrians in the same view. Density remains partial; the 20-site visual audit has not been completed.
- Fresh load: 0 errors/warnings. `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed.
- 120-frame sample: 16.7 ms median, 33.3 ms p95, 33.6 ms p99, 2,082 calls, 383,389 triangles, 364 geometries, 18 textures. One browser sample; dense-scene frame-time target remains open.
- Git checkpoint `8c6414840903d1a9102256541ea33c6bb7398d30` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 025 — Terrain-aware third-person camera

- A live terrain scan located an approximately 27-degree Northern Range slope near local (-2350, 3770). Before the change, the uphill-facing camera line came within 0.38 m of terrain.
- After adding terrain sampling and arm retraction, real mouse orbit reached yaw 3.72 rad; real W input moved 5.26 m. The sampled camera ray stayed 0.430 m above terrain after movement, above the 0.42 m clearance target.
- Before/after screenshots: `artifacts/playtests/cycle-025-slope-before.png`, `artifacts/playtests/cycle-025-slope-after.png`. The after view retains the player and surrounding terrain in frame at the steep setup.
- Fresh page: 0 errors and 0 warnings. `node --check src/main.js`, `npm test` (17/17), and `git diff --check` passed. The 120-frame script stalled in the browser tool; frame performance was not recorded.
- Terrain clearance is tested on one outdoor slope only. Wall/object collision, other orbit angles/slopes, interiors and vehicle cameras remain open; P02 is partial.
- Git checkpoint `4b65f7babd43bc724fdf27957bb00e64b0c160fd` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 026 — Third-person camera wall clearance

- Reused the existing nearby 3x3 building-chunk bounds and added segment/AABB camera-arm clipping with a small radius; terrain clipping remains active and indoor views are exempt.
- At Civic Plaza from local (-2, -43), real mouse orbit to yaw -1.572 rad pointed the camera arm into the building. The live arm shortened from 8.4 m to 6.13 m and stopped outside the facade. Screenshot: `artifacts/playtests/cycle-026-camera-wall.png`.
- Fresh browser: 0 errors and 0 warnings. `node --check src/main.js`, `node --check src/systems/camera-collision.mjs`, `npm test` (18/18) and `git diff --check` passed.
- The staged frame had 1,755 calls, 297,550 triangles and 17 textures; no frame-time or soak result was collected. Other building walls, orbit angles, interiors, vehicles and view toggle remain open; P02 is partial.
- Git checkpoint `67840f3f8f650eb3a60d7c50b86a6a5380ec9ed7` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 027 — Pinewood willow branch form

- Pinewood's high-detail willow now extends five tapered branches downward and adds a leaf cluster at each tip, making its crown more pendulous at walking distance.
- Same local setup before/after: (1009, 4041). After streaming, 12 high-detail chunks were active. The close willow remains low-poly but its drooping form is clearer. Evidence: `artifacts/playtests/cycle-027-willow-before.png`, `artifacts/playtests/cycle-027-willow-after.png`.
- Fresh page: 0 console errors and 0 warnings. `node --check src/main.js`, `npm test` (18/18), and `git diff --check` passed. After sample: 1,004 draw calls, 293,194 triangles, 289 geometries, 14 textures; frame-time/soak not measured.
- Other tree species, flower forms, all 20-site visual samples, LOD transitions and grounding remain open; A04 is partial.
- Git checkpoint `849a5bf19fcedd3113398423768f1a9de10aaac5` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 028 — Expanded terrain resolution and east-edge review

- Expanded terrain sampling changed from 50 m to 25 m. The render offset now matches the legacy ground plane, vertex color blends toward its grass palette within 240 m, and clipped core boundaries use 16 bisection steps.
- Playwright setup at local (800, 400), followed by real D input to (811.41, 0.001, 400). No fall occurred. V toggled first person on and returned to third person. Fresh page: 0 errors and 0 warnings.
- Inspected east before/after screenshots. Terrain remains walkable, but a thin material line is still visible at the core edge; this is not a visual pass. Inspected West Cape at (-5650, -1500): 25 m terrain renders, but the shoreline remains angular. Evidence: `artifacts/playtests/cycle-028-east-before.png`, `artifacts/playtests/cycle-028-east-after.png`, `artifacts/playtests/cycle-028-west-coast-25m.png`.
- 60-frame sample at the east edge: 16.6 ms median, 18.0 ms p95, 18.4 ms p99; 1,319 calls, 555,683 triangles, 314 geometries, 14 textures, 381 active chunks. Short single-browser sample only.
- `node --check src/main.js`, `npm test` (18/18) and `git diff --check` passed. A07, A08 and W08 remain partial. The east color line, other legacy boundaries, shore foam, high-speed crossings and soak remain open.
- Git checkpoint `1331183c7fc384046077b4dd3650fed05822cb86` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 029 — Pause and resume state

- Escape opens an accessible pause dialog when neither the map nor dialogue is open. The pause handler clears keyboard and touch input, disables mouse/touch look, suspends the simulation update and wind clock, and suspends synthesized vehicle audio. Escape and the Resume button restore play.
- Playwright used real W input before, during and after pause. Player position moved from z=120.95 to z=124.42 during active intervals, remained fixed during pause, and ignored W while paused. Wind time also remained fixed. Audio state changed running -> suspended -> running. Escape closed an open map without entering pause.
- Inspected `artifacts/playtests/cycle-029-pause-open.png`; the dialog is centered above the game, legible and clickable. Fresh browser: 0 console errors and 0 warnings.
- `node --check src/main.js`, `node --check src/systems/vehicle-audio.js`, `npm test` (18/18), and `git diff --check` passed. Blur/visibility behavior and save/new-game/settings remain open; P03 and U04 are partial.

- Git checkpoint 4f4f98425c205da5924e1a80dba7205d712aa506 was pushed to origin/master and confirmed by remote head lookup.

## Cycle 030 — Centralized input release

- Added one release function for keyboard state, plane input lock, queued jump, walking speed, mouse hold, touch-look coordinates and held touch buttons. It runs when the atlas or pause dialog opens and when the window blurs or document becomes hidden.
- Playwright held W through window blur: the player moved from z=128.458 to z=128.572 in the in-flight frame, then remained fixed for 600 ms. A later mouse drag did not change yaw. Opening the map during W held position at z=123.105 over 450 ms; Escape closed the map without pausing. W input resumed after the map. Synthetic touch W was canceled on blur; player position remained fixed afterwards.
- Inspected `artifacts/playtests/cycle-030-map-controls.png`; atlas remains legible and its destination/road layout is unchanged. Fresh page: 0 console errors and 0 warnings.
- `node --check src/main.js`, `npm test` (18/18), and `git diff --check` passed. Actual tab-visibility and scrolling behavior remain open; P03 is partial.

- Git checkpoint `de3dedd3223f9c715fd620a1212be79f6e980ae1` was pushed to `origin/master` and confirmed by remote head lookup.

## Cycle 137 — Road grounding and on-foot response

- Reviewed the atlas and Neon Mile in a 1920×1080 browser at high visual quality, sunny/dry, 13:00, seed `1313034049`. At player position `(1000, 12.539, -700)`, third-person yaw `0`, the road followed the visible terrain at the reviewed intersection without an obvious floating edge after matching road heights to the terrain triangles and increasing road-strip tessellation. A full 100-point numeric fit survey remains unrun; W10 stays Partial.
- Actual yaw-0 keyboard checks: A moved X by `-2.265 m` and D by `+2.265 m` over 600 ms. Held W reached walk/run/sprint speeds of `4.000/6.500/9.000 m/s` after 900 ms. Unit tests cover all four cardinal camera headings. Real-input integration at other headings remains open (P06 Partial).
- The street view still has large green gaps and simple boxy masses. The atlas shows more varied roads than the street-level scene, so the broader GTA-like city-art request and A05 remain Partial.
- This sample reveals an unprogrammed green area larger than the new 100 m² A13 limit. The required six-view reviews in both Downtown and Neon Mile are still outstanding.
- Console errors/warnings: `0/0`. The isolated test storage was cleared before closing Playwright; the browser reported no open tabs.
- Evidence: `artifacts/playtests/cycle137/baseline-atlas.png`, `baseline-neon-mile-day.png`, `neon-mile-road-fit-1920x1080.png`, and `manifest.json`.
- `npm test`, `npm run build` and `git diff --check` pass. Vite reports the 817.09 kB JS chunk advisory. Git checkpoint: pending.


## Cycle 138 — denser Neon Mile frontages and High first-launch quality

- Neon Mile parcel count rises from 274 to 456 using a deterministic 20 m frontage rhythm with 16–21 m wide, 14–20 m deep commercial footprints. The three core districts total 820 parcels. All 267 commercial Neon Mile fronts receive signs and paired planted beds; 208 receive modeled balconies. The 3.2 m clear entrance forecourt remains.
- High is now the default visual preset for first launch. A fresh isolated first-launch check confirms it is selected before changing settings. Existing player quality selections remain respected.
- Reviewed the 1920×1080 sunny High-quality view at seed `1313034049`, local position `(1000, 12.539, -700)`, yaw `0`. Road-to-ground contact appears aligned at this intersection. The view still has a large green gap and boxy building masses; A05 and A13 remain Partial. Six-view sampling in both Downtown and Neon Mile is not complete.
- Browser console errors/warnings: `0/0`. Playwright storage was cleared and the isolated test tab closed; the pre-existing blank tab was left alone.
- Evidence: `artifacts/playtests/cycle138/neon-mile-high-density-1920x1080.png`, manifest `artifacts/playtests/cycle138/manifest.json`; Cycle 137 baseline: `artifacts/playtests/cycle137/baseline-neon-mile-day.png`.
- `npm test`, `npm run build`, and `git diff --check` pass. The production JS bundle remains about 817 kB with Vite's >500 kB advisory. Git checkpoint: pending.
