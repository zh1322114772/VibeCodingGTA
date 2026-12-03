Warning: truncated output (original token count: 85183)
Total output lines: 2033

# Playtest Iteration Log

## Cycle 142 — break Neon Mile loop blocks into mixed-grain streets

- **Base SHA:** Local Cycle 141 documentation checkpoint `9db5ec3`; remote `master` `48a9b8339a5b1b8a437e005a84d0babdd4b0a54d`.
- **Change:** Add eight sidewalk-lined, crooked or diagonal local streets that attach to the existing Neon Mile street network. Roads, atlas, routing, sidewalks, traffic and parcel frontage continue to derive from shared road centerlines. Add A14 to track the mixed-grain block topology and clarify that Neon Mile should not be dominated by concentric loops.
- **Coverage:** Neon Mile grows from 15 to 23 local streets and from 9.51 km to 11.43 km of local centerlines. The district now has 496 frontage parcels (up from 456), including 65 on the new links; the metropolitan core has 860 (up from 820). Eight links span at least six heading bins, connect to established streets and pass 65 road-derived parcels through clearance and overlap checks. In the reviewed 100 m radius, frontage rises from 10 to 12 lots.
- **Review:** At local `(863.69, 3.08, -743.11)`, sunny/dry 13:00, High quality, third-person yaw `0` and pitch `.42`, the new Lantern Row lane, sidewalk and adjacent storefronts render. The 1920×1080 view still shows simple building masses and bare green ground; the zoomed-out atlas remains ring-heavy. A05/A13/A14 remain Partial; this is a topology increment, not completion of the high-quality city target.
- **Spec:** `docs/spec/02-world-and-art.md` now explicitly calls for mixed-grain Neon Mile links and no dominant concentric-loop pattern. A14 sets the eight-link/45-frontage minimum and requires atlas and eye-level review.
- **Validation:** The full `npm test` chain passes, including the new topology/frontage test. `npm run build` passes with a 829.46 kB production JS bundle and Vite's existing >500 kB advisory; `git diff --check` passes. Browser console errors/warnings: `0/0`.
- **Evidence:** `artifacts/playtests/cycle142/neon-mile-lantern-row-after.png`, `neon-mile-atlas-infill-after.png`, and `manifest.json`.
- **Browser hygiene:** Console errors/warnings `0/0`; closed the isolated Playwright tab and left the pre-existing `about:blank` tab untouched.
- **Git:** Feature, spec, test and evidence checkpoint will be published to `origin/master` and API-verified under the automatic publishing requirement in `docs/spec/01-mission-and-workflow.md`.

## Cycle 141 — urban lane rhythm and sidewalk fixtures

- **Base SHA:** Local Cycle 140 checkpoint `7e6461b`; remote `master` checkpoint `0bb27cd8f3d5e3fed3f227d15a51f3ab25ff8f26`.
- **Change:** Urban roads now use road-class-aware lane and edge markings, commercial core facades use a denser deterministic window grid, and chunk-streamed Downtown/Neon Mile/Port Azure streets receive benches, bins, and fire hydrants. Furniture chooses a clear sidewalk side and retries nearby frontage positions around junctions, trees, and buildings.
- **Coverage:** The Neon Mile High-quality runtime snapshot reports 373 street-furniture instances in active chunks. The review view shows the yellow road centerline and a hydrant on the far sidewalk.
- **Review:** At local `(900, 7.99, -895)`, sunny/dry 13:00, High quality, third-person yaw `0` and pitch `.42`, the hydrant and fuller facade window rhythm render. Broad asphalt, unprogrammed green ground, and simple building massing remain visible; A05/A13 remain Partial.
- **Spec:** `docs/spec/02-world-and-art.md` already calls for detailed streets, varied building forms, and a six-view 100 m gap survey. No acceptance criteria were changed; those gates remain open.
- **Validation:** `npm test`, `npm run build`, and `git diff --check` pass. Browser console errors/warnings: 0/0. The isolated review tab was closed and the pre-existing `about:blank` tab was left open.
- **Evidence:** `artifacts/playtests/cycle141/neon-mile-before.png`, `neon-mile-after.png`, `neon-mile-furniture-after.png`, and `manifest.json`.
- **Git:** Feature/evidence checkpoint `5978f8589b4daba3e37e7a1bcf8e7766557905b9` was published to `origin/master` through the GitHub API and verified as the remote head.

## Cycle 140 — connect urban sidewalk corners and crossings

- **Base SHA:** `331f362a6783ada841b00dbacec3f901235e72a5` (local tree `ed3329afecd9f00d6349c89138d73895ee51853c` matches remote master checkpoint `25704db039346aa8f7b6478047a850729dea8f55`).
- **Change:** Generate corner paving and 12 cm curb segments from shared same-grade street intersections. Sidewalk ribbons now reach the corner returns, zebra stripes span each road class width, and stop bars sit on both sides of every crossing. The atlas and route graph remain driven by the same road centerlines.
- **Coverage:** The city network generates 87 corner aprons and 102 crossings in Downtown, 60 aprons and 58 crossings in Neon Mile, and 25 aprons and 27 crossings in Port Azure.
- **Review:** At the same 1920×1080 High-quality Neon Mile view, the pedestrian corners and crossings are more legible. The center remains a broad asphalt junction and the surrounding building forms still read as simple box masses. A05/A13 remain Partial; the six-view, 100 m infill survey is still open.
- **Spec:** `docs/spec/02-world-and-art.md` now requires paved sidewalk returns, curbs, and full-width crosswalks at same-grade sidewalk intersections.
- **Validation:** `npm test`, `npm run build`, and `git diff --check` pass. The production JS bundle is 821.41 kB and Vite retains its >500 kB advisory. Browser console errors/warnings: 0/0. The isolated review tab was closed; the pre-existing blank tab remains.
- **Evidence:** `artifacts/playtests/cycle140/neon-mile-before.png`, `neon-mile-after.png`, and `manifest.json`.
- **Git:** Feature/evidence checkpoint `ddb6abfe862afb18f5673757eed14de0e4e380c9` was published to `origin/master` through the GitHub API and verified as the remote head.

## Cycle 139 — four-sided physical relief on urban-core facades

- **Base SHA:** `56ffc1a44ff283aa62b10c75f5fb2719b7f2c6bf` (local tree matches remote master checkpoint `c0732e4139af46c5fec1c964a779db76f91f2e71`).
- **Change:** Downtown and Neon Mile office towers, mid-rise commercial buildings, apartments and Art Deco parcels now receive deterministic floor bands, cornices and narrow piers on all four walls. The previous detail pass only decorated the street-facing wall.
- **Coverage:** The seed generates 31,300 relief parts across the two cores: 18,776 floor bands, 2,992 cornices and 9,532 piers (12,552 Downtown; 18,748 Neon Mile).
- **Review:** At the same 1920×1080 High-quality Neon Mile position, the side-wall relief is visible. Large plain surfaces and the unprogrammed green corner gap remain, so A05/A13 are still Partial; this is a focused facade improvement, not a completed city-art pass.
- **Validation:** `npm test`, `npm run build` and `git diff --check` pass. The production JS bundle is 817.78 kB and Vite retains its >500 kB advisory. Browser console errors/warnings: 0/0. The isolated Playwright review tab was closed; the pre-existing blank tab remains untouched.
- **Evidence:** `artifacts/playtests/cycle139/neon-mile-relief-review-1920x1080.png`; its manifest records the seed, view, geometry totals and SHA-256.
- **Git:** Feature/evidence checkpoint `a9b684481fbbb70058d1fd8c22f5def6d16583a7` was pushed to `origin/master` through the GitHub API and verified against the remote master head.

---

## Cycle 138 — denser Neon Mile frontages and High first-launch quality

- **Base SHA:** `865a040` (Cycle 136 documentation checkpoint; Cycle 137 changes were still in the working tree).
- Neon Mile now generates 456 deterministic street-front parcels on a 20 m frontage rhythm, up from 274. Commercial parcels use compact 16–21 m by 14–20 m footprints while retaining the 3.2 m entry forecourt and collision-clear sidewalks. The Downtown/Neon Mile/Port Azure core now has 820 parcels; all 267 Neon Mile commercial fronts receive original signs and paired planters, and 208 receive modeled balconies.
- High is now the default visual-quality preset on first launch; a fresh isolated storage context confirmed it before any manual setting change. Players can still select Medium or Low, and existing saved settings continue to load as selected.
- The 1920×1080 sunny High-quality Neon Mile capture uses seed `1313034049`, local position `(1000, 12.539, -700)`, third-person yaw `0`. The reviewed road follows the rendered terrain without an obvious floating edge. The view still contains a large green gap and broad boxy masses, so A05/A13 remain Partial and the city-art goal is not complete.
- The automated browser reported 0 console errors and 0 warnings. Isolated storage was cleared and the test tab was closed; the pre-existing blank tab was left alone.
- **Validation:** `npm test`, `npm run build`, and `git diff --check` pass. The production JS bundle is about 817 kB and retains Vite's >500 kB advisory.
- **Evidence:** `artifacts/playtests/cycle138/neon-mile-high-density-1920x1080.png`; the Cycle 137 baseline is in `artifacts/playtests/cycle137/baseline-neon-mile-day.png`. The cycle138 manifest records configuration and limitations.
- **Git:** Feature/evidence checkpoint `edc6383f161c1f5e0e2aa6ff1d7c27cecfae3b92` was pushed to `origin/master` through the GitHub API and verified against the remote master head. Direct `git push` is blocked by the workspace proxy at `127.0.0.1:9.

## Cycle 137 — conform road ribbons to rendered ground and improve foot response

- **Base SHA:** `865a040` (Cycle 136 documentation checkpoint).
- **Requirements:** W10, P01, P06, A13, T01, E01, E02.
- **Change:** Sample the exact rendered terrain triangles for dynamic ground height, road edges, sidewalks and markings; remove the 0.12 m terrain sink; subdivide road ribbons to at most 4 m along the route and 3 m across the carriageway. Raise walk/run/sprint to 4/6.5/9 m/s and accelerate/decelerate more promptly.
- **Results:** The 1920×1080 Neon Mile review shows road surfaces following the nearby terrain at the reviewed intersection with no obvious floating edge. A numerical 100-point terrain/road survey remains outstanding, so W10 stays Partial. Real yaw-0 input moved left 2.265 m and right 2.265 m in 600 ms. After 900 ms of held W, measured speeds were 4.000 m/s walk, 6.500 m/s run and 9.000 m/s sprint. Broad empty green areas and simple boxy building masses remain visible, so A05 stays Partial.
- **Browser evidence:** Seed 1313034049; Neon Mile at local player position `(1000, 12.539, -700)`, third-person yaw 0 and pitch 0.19, sunny/dry at 13:00, 1920×1080. Baseline and reviewed screenshots plus SHA-256 values are in `artifacts/playtests/cycle137/manifest.json`. Console errors/warnings: 0/0. The isolated test storage was cleared and Playwright closed with no open tabs.
- **Validation:** `npm test`, `npm run build`, and `git diff --check` pass. The JS bundle is 817.09 kB; Vite reports its existing over-500 kB advisory.
- **Spec review:** `docs/spec/03-gameplay-and-systems.md` now sets responsive foot-speed targets; `docs/spec/05-acceptance-and-scoring.md` adds W10 road/terrain fit, P06 control/speed, and A13 city-block infill gates. A13 comes from the broad unprogrammed grass area in the reviewed street view; the visual bar was not lowered.
- **Artifacts:** `artifacts/playtests/cycle137/baseline-atlas.png`, `baseline-neon-mile-day.png`, `neon-mile-road-fit-1920x1080.png`, and `manifest.json`.
- **Git:** This code and evidence are included in the Cycle 138 checkpoint.

---

## Cycle 136 — varied stepped urban roof profiles

- **Base SHA:** `123ac91` (Cycle 135 documentation checkpoint).
- **Requirements:** A05, T01, E01, E02.
- **Change:** Add deterministic 3/4-tier Art Deco crowns and 2/3-tier office-tower crowns, with three stable profiles per kit. Keep every crown within the building's roof silhouette allowance and instance the geometry in its owning streamed chunk.
- **Results:** Downtown crowns 84/122 eligible roofs (68.9%); Neon Mile 114/159 (71.7%). Each district contains all six kit/profile signatures. The 1920×1080 street review confirms the Art Deco facade and surrounding block but does not show the steps clearly enough to pass the visual roofline gate. Repeated massing remains; A05 stays Partial.
- **Browser evidence:** Seed 1313034049; sunny, noon, high quality; 1920×1080. Neon Mile player position (929.4, 6.17, -405.6), first person, camera position (929.4, 7.75, -405.6), yaw -0.261 radians and pitch -0.05. Console errors/warnings: 0/0 after a fresh browser review. Original localStorage values were restored and Playwright closed with no open tabs.
- **Validation:** `npm test` passes all 126 tests; `npm run build`, changed-module syntax checks and `git diff --check` pass. The JS bundle is 815.86 kB; Vite emits its over-500 kB advisory.
- **Artifacts:** `artifacts/playtests/cycle136/neon-mile-rooftop-profile-review-1920x1080.png`; the manifest records counts, camera and console conditions.
- **Spec review:** Added a 60% per-district roof-coverage gate and four-profile minimum; the structural count passes, while the broader visual review remains open.
- **Git:** Code/spec/evidence checkpoint `96c64d7c771e907c23b6392bf0c81f89d4e9aa5f` was pushed to `origin/master` and verified with `git ls-remote`.

---

## Cycle 135 — projecting bay windows interrupt the facade grid

- **Base SHA:** `17937a4` (Cycle 134 documentation checkpoint).
- **Requirements:** A05, A06, T01, E01, E02.
- **Change:** Deterministically select about one in five upper-floor windows on suitable Downtown and Neon Mile mid-rise commercial, office-tower and apartment fronts for a projecting bay shell with a deep sill and cap. Leave shop-level openings flat and instance the detail with its building chunk.
- **Results:** 6,027 of 30,000 eligible upper-floor openings across 400 parcels receive the bay treatment (20.09%). The close street view confirms depth around the windows. The block still has broad flat stretches and simple box massing.
- **Browser evidence:** Seed 1313034049; sunny, noon, high quality; 1920×1080. Neon Mile position (786.9728, 1.58, -452.561), first person, camera yaw 2.292 radians and pitch -0.05. Console errors/warnings: 0/0. Original localStorage values were restored and Playwright closed with no open tabs.
- **Validation:** `npm test` passes all 122 tests; `npm run build`, changed-module syntax checks and `git diff --check` pass. The JS bundle is 814.54 kB; Vite emits its over-500 kB advisory.
- **Artifacts:** `artifacts/playtests/cycle135/neon-mile-bay-windows-after-1920x1080.png` (SHA-256 `897749eb472eb6ae2cd55881f20445587c46440bb3f3087ee0bc6c20e9c7d5e2`). The manifest records counts, conditions, position and review.
- **Spec review:** Added a 17% minimum bay-depth threshold for suitable urban upper-floor openings; no full-city target was lowered.
- **Git:** Code/spec/evidence checkpoint `701220a4d30f225a8719b501cc47ced3f18fe016` was pushed to `origin/master` and verified with `git ls-remote`.

## Cycle 134 — balcony depth on Neon Mile commercial fronts

- **Base SHA:** `161b59f` (Cycle 133 documentation checkpoint).
- **Requirements:** A05, A06, T01, E01, E02.
- **Change:** Add deterministic upper-floor balconies to eligible Neon Mile Art Deco and mid-rise commercial parcels. Chunk-owned instancing groups decks and rails; each balcony also receives a framed pair of tinted sliding-door panes aligned to the facade.
- **Results:** 119 of 168 eligible fronts receive 186 balconies. Balcony widths are 2.35–2.91 m; depths are 0.95–1.13 m. The door frames fit within the balcony frontage. The street view confirms the assembled rail, glazing and facade placement; repeated square windows, flat walls and simple massing remain.
- **Browser evidence:** Seed 1313034049; sunny, noon, high quality; 1920×1080. Neon Mile position (858.3826, 3.1379, -399.5123), first person, camera yaw 2.676 radians and pitch 0.19. Console errors/warnings: 0/0. Original localStorage values were restored and Playwright closed with no open tabs.
- **Validation:** `npm test` passes all 119 tests; `npm run build`, changed-module syntax checks and `git diff --check` pass. The JS bundle is 813.20 kB; Vite emits its over-500 kB advisory.
- **Artifacts:** `artifacts/playtests/cycle134/neon-mile-balconies-after-1920x1080.png` (SHA-256 `94c8ce8a42e8912772580c699330926ed854ad1e1e5a6e1a65fb56e627762ee4`). The manifest records counts, conditions, position and review.
- **Spec review:** Added a balcony-and-access-door threshold of 40% for eligible Neon Mile commercial fronts. The broad regional high-quality target is unchanged.
- **Git:** Code/spec/evidence checkpoint `6256e91afc1e6c7549d124cefdaa268b09f24386` was pushed to `origin/master` and verified with `git ls-remote`.

## Cycle 133 — planted commercial storefront approaches

- **Base SHA:** `827f3d4` (Cycle 132 documentation checkpoint).
- **Requirements:** A05, A06, T01, E01, E02.
- **Change:** Add two low stone planter beds to each Neon Mile Art Deco and mid-rise commercial entrance, with deterministic stone, foliage and bloom palettes. Instance the box, soil, shrubs and flowers with the building chunk. Add oriented planter collision bounds to the nearby building index so the beds block walking without narrowing the center entry path.
- **Results:** 168 of 168 eligible storefronts receive a paired set: 336 beds, 1,008 shrub clumps and 672 flower clusters. Each set leaves a 1.4 m entry route and at least 0.6 m before the sidewalk. The live view shows the ORCHID CLUB sign, planting and clear entrance; repeated upper-floor facade patterns and simple box massing remain.
- **Browser evidence:** Seed 1313034049; sunny, noon, high quality; 1920×1080. Neon Mile position (885.90, 3.22, -388.20), camera yaw 0. Console errors/warnings: 0/0. Original localStorage values were restored and Playwright closed with no open tabs.
- **Validation:** `npm test` passes all 116 tests; `npm ru…76183 tokens truncated…he opposite side; W04 and end-to-end U02 remain partial. The one-tab timing explains that earlier multi-tab browser drives were performance-confounded, but does not establish reliable cross-map driving. Atlas pan/zoom remains open.
- Next: Continue the normal-input route at the junction and determine why join guidance changes as the car turns; then drive through the remaining route to the opposite side. Keep the confirmed low-speed tuning if it remains controllable on the next straight and turn.
- Git: Feature/evidence checkpoint `e1ed2b71eb9107af676f4cb20ef2c981b762c440` and documentation checkpoint `7445193376f714941ec8473e8084dd96f6e95d64` were pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 059 — Keep road guidance stable near the centerline

- Base SHA: `899adc5dcb16ef080cb5f1dd4241fc1cf547279c`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Increased the road-access tolerance from 2 m to 3 m. This treats a vehicle within a small lane-centering correction of the centerline as joined, so a slight offset continues to receive road-heading guidance instead of a sharp 90° cue toward the exact centerline.
- Validation: `npm test` passes 29/29; routing/main syntax and `git diff --check` pass. Unit coverage checks both the 3 m tolerance and the 4 m join case. In a normal-spawn, real-keyboard single-tab run, GPS distance dropped from 4.32 km to 4.1 km by x≈175 m. At 1.49 m from the mapped centerline, the live app displayed `TURN RIGHT NOW`; at 5.9 m it still displayed `JOIN RIGHT NOW`. Visually reviewed screenshot: `artifacts/playtests/cycle-059-road-access-tolerance.png`.
- Limits: The normal-input route remains near the original city; destination arrival, map pan/zoom and broader route use remain unverified. W04 and end-to-end U02 remain partial.
- Next: Follow the corrected centerline cue through more intersections and continue toward Starfish Light without a developer teleport; inspect why low-speed turning still causes lateral drift on long straights.
- Git: Feature/evidence checkpoint `74d88687224d91298c9ddac6faf001485f1da44b` was pushed to `origin/master` and confirmed through the GitHub API; the documentation checkpoint follows.

## Cycle 060 — Match road-access tolerance to local road width

- Base SHA: `6082bd6ced3e0bb79b9b7928fd52a51a8a670c72`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Raised the road-access tolerance to 4.5 m, matching the 4.4 m half-width of local road surfaces. Cars that remain on the paved width keep turn-by-road guidance rather than being sent toward an exact centerline point.
- Validation: `npm test` passes 29/29; routing/main syntax and `git diff --check` pass. Boundary cases check road alignment at 4.4 m and road joining at 4.6 m. In the active real-input browser route at x≈760 m, z≈104 m, GPS route access was 4.06 m. Importing the updated routing module in the page returned `left, 20 m` for the next intersection; the page's already-loaded HUD still had the previous 3 m implementation until reload, so the direct browser result is recorded as a route-calculation check, not a rendered HUD capture.
- Limits: The normal-input run reached GPS 3.5 km but remains far from the Starfish Light destination; opposite-side arrival and full U02 acceptance remain open.
- Next: Reload onto the current build, confirm the 4.5 m cue in the HUD, follow the 20 m left turn, and continue toward Starfish Light with real input.
- Git: Feature checkpoint `c8b5c11daded29ccd0e2e4fe6c9eb46bf04cade5` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 061 — Use road width for GPS access guidance

- Base SHA: `38e2854467f16e56848123bf23b83c761ee0bc35`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Carry road-surface access tolerance through the route graph: 4.5 m for local roads, 7.6 m for arterials and 9.1 m for bridges, using the authored surface half-width plus 0.1 m. Vehicles still on the road mesh keep route-heading guidance.
- Validation: `npm test` passes 29/29; routing/main syntax and `git diff --check` pass. Unit cases cover local and arterial boundary widths. In the real-input route, the car reached about x=797 m with 3.43 km remaining. The updated routing module, imported into the live page for a calculation at x=796.53, z=-8.46, measured 5.66 m to an arterial with a 7.6 m tolerance and returned `continue`. The page HUD itself still held the earlier loaded module, so this was a browser route-calculation check rather than a rendered HUD confirmation.
- Limits: No end-to-end route arrival; current car position remains well short of Starfish Light. Rendered HUD confirmation after a fresh load remains open; W04 and U02 remain partial.
- Next: Reload the app with the current build, verify that the HUD stays in route guidance while on the arterial, then complete the branch and continue toward the destination with normal input.
- Git: Feature checkpoint `8890df16c477cc9e6f223d52efe818cf2cd364e2` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 062 — Complete a real-input road route to Starfish Light

- Base SHA: `ea54002fd2be6eceb0872b681d8fb48a0ca73aa2`.
- Requirements: U02, W04, T01, E01, E02.
- Goal: Confirm the current route UI in the live app and continue the existing normal-play drive across the causeway to its selected destination.
- Validation: `npm test` passes 29/29; `node --check src/main.js`, routing-module syntax, and `git diff --check` pass. Browser console: 0 errors and 0 warnings. A real-input Playwright continuation started from the saved car position near x=1,418 m with 2.2 km on the GPS; W/A/S/D and Space drove the car through the Starfish causeway, with the rendered HUD advancing through `FOLLOW ROAD` and reaching `GPS 0.0 KM · ARRIVED · STARFISH LIGHT`. The current-location label changed to `STARFISH KEY`. No developer teleport or debug-state mutation was used. A roadside tree collision was recovered using the in-game T and G controls. Screenshot `artifacts/playtests/cycle-062-starfish-route-arrival.png` was visually inspected after arrival; it shows the Starfish Key ground scene and 0.0 km GPS state.
- Visual observation: the selected landmark/causeway view had a large overhead dark surface that occluded much of the camera at the arrival area. Rotating the camera away from the landmark improved the view but did not resolve the obstruction; investigate the landmark geometry and camera clearance before treating the destination presentation as visually accepted.
- Limits: This completes the saved continuation and records the arrival cue, but not a freshly timed, uninterrupted normal-spawn-to-opposite-side replay with total distance/time and region transitions. W04 remains partial. Route-access misses still require careful steering, and the landmark camera obstruction remains open. `npm run build` is unavailable because `package.json` has no build script; add the spec's pinned local runtime/build path next.
- Next: Add a reproducible pinned local Three.js/Vite build and clean launch path, then rerun W04 from normal spawn while recording elapsed time, route distance, region transitions and arrival evidence. Investigate the Starfish Light overhead surface and inspect remaining route/collision cases.

## Cycle 063 — Self-contained pinned production build

- **Change:** Added Vite 8.4.1 scripts for local development, production build and preview; pinned Three.js 0.170.0; bundled DM Mono and Space Grotesk locally; removed runtime CDN/import-map and Google Fonts dependencies; updated package lock, README run instructions, ignored build output and asset licenses.
- **Validation:** `npm ci --offline` installed 19 packages from the lockfile; `npm run build` passed (31 modules); `npm test` passed 29/29; `node --check src/main.js`, `node --check src/systems/pulse.js` and `git diff --check` passed. Production preview loaded with zero console errors/warnings or external requests. Font requests resolved from the local preview. Real W input moved the player from `(4, 122)` to `(4, 124)`.
- **Evidence/limits:** The browser tool captured a production preview screenshot. Vite reports the minified JavaScript bundle at 714.90 kB, above its 500 kB advisory; fresh clone/install on another machine and bundle splitting remain open.
- **Next:** Consider code splitting only if it can preserve startup behavior, then resume the fresh normal-spawn W04 route and landmark occlusion investigation.
- **Git:** Feature checkpoint `9768ccc2314f83751dd5a0bc3ec6ee9f45b69cc2` and documentation checkpoint `a5e2f05581530c33230882536057267f6b2b5251` are pushed to `origin/master` and confirmed with the GitHub API.

## Cycle 064 — Recover vehicles onto clear roads

- **Finding:** A clean-spawn Starfish Light route attempt repeatedly left the road at its initial join, with GPS varying around 4.3-4.5 km and car condition falling from collisions. The in-game recovery moved only a short distance and could return the car to an obstructed point because it reused the on-foot clearance check.
- **Change:** Added a pure nearest-safe-vehicle position selector. Car recovery now requires walkable land, an authored road, vehicle-sized building/tree clearance and distance from traffic. Failure reports when no safe road is available; on-foot, aircraft and boat recovery behavior is unchanged.
- **Validation:** Added two helper tests; `npm test` passes 31/31. Production build, syntax and diff checks pass. In Playwright, normal-spawn E then T relocated the car from `(8,120)` to `(-3.84,121.98)` with a clear-road message; real W moved it to `(-2.91,121.98)` with condition still 100%. Production console reported no errors/warnings or external asset requests.
- **Limits/next:** W04 remains partial: the fresh road trip did not reach Starfish Light and no complete distance/time/region-transition set was recorded. Vite's JS chunk is 715.75 kB (500 kB advisory threshold). Continue improving road guidance and retry the route; test vehicle recovery after actual obstruction, then record a full route.
- **Git:** Feature checkpoint `ea210418f11fd7f215389b19276412908d0dc3a2` is pushed to `origin/master` and confirmed through the GitHub API. This record will be included in the documentation checkpoint for Cycle 064.

## Cycle 065 — Stabilize GPS road joining

- Base SHA: `ea210418f11fd7f215389b19276412908d0dc3a2`.
- Requirements: U02, W04, E01, E02.
- Finding: the per-frame nearest-road snap could alternate between nearby road candidates, changing the off-road connector and the join-turn cue.
- Change: carry the current origin road into replanning while it remains within 3 m of the best snap and 36 m of the player. The preference is used only while the route is still outside that road's access tolerance, so normal route recalculation resumes after joining the road or selecting a different destination.
- Validation: `npm test` passes 32/32, including small-position jitter retention and clear reroute cases. `npm run build` passes (32 modules); `git diff --check` passes. Production browser selected Starfish Light from the atlas and rendered `JOIN LEFT · 21 M · THEN RIGHT`; W input held the cue while movement advanced about 0.4 m. Low browser frame pacing prevented a meaningful actual road-join check, so this is not W04 acceptance evidence.
- Limits/next: retest fresh-spawn steering and complete the measured Starfish Light route with time, distance and region transitions. The JS bundle is 716.33 kB versus Vite's 500 kB advisory. W04 and end-to-end U02 remain partial.
- Git: feature and evidence checkpoints are being uploaded per the delivery rule in `docs/spec/06-delivery-and-evaluation.md`.

## Cycle 066 — Move vehicle recovery off the blocked spot

- Base SHA: `8047cbcd930d55f425dabc086646b1fb87b5ee29`.
- Requirements: P04, V07, W04, E01, E02.
- Finding: the previous vehicle recovery treated the current coordinate as valid whenever it was on a clear road. This could report recovery success without moving a car blocked immediately ahead.
- Change: the car recovery search now enforces a 6 m minimum displacement before accepting a point; it still checks road surface, vehicle-sized building/tree clearance and nearby traffic.
- Validation: `npm test` passes 33/33, including a clear-origin displacement regression. `npm run build` passes (32 modules). Production E/T smoke moved the car 12 m from normal spawn to a clear road. A real-input normal-spawn route follower reached GPS 1.1 km from Starfish Light after about 3.3 km progress and crossed from Downtown through Neon Mile into Ocean Drive / Pier Lights. The car then stopped at an obstruction near `(2185,-1751)`. This route predates the new recovery change and the updated T behavior has not yet been replayed at that exact obstacle.
- Limits/next: resume the route after exercising updated T at the obstruction, then continue over the causeway and record elapsed time, distance and region transitions. W04 remains partial. Bundle is 716.41 kB against Vite's 500 kB advisory.
- Git: verified feature/evidence checkpoints will be pushed automatically under the delivery rule in `docs/spec/06-delivery-and-evaluation.md`.

## Cycle 067 — Complete the Starfish Light route and replay stuck recovery

- **Base SHA:** `85ba7b71adddd84ec2bbe13363da4f720c53d6d6`.
- **Requirements:** W04, P04, V07, E01, E02.
- **Validation:** Continued the production-preview replay with real Playwright keyboard events. At `(2142.15,-1692.67)`, `(2255.79,-1828.26)` and `(2333.73,-1914.00)`, T moved the car exactly 6 m and displayed “Vehicle recovered to a clear road.” The car resumed route progress after each stop. The route passed through Ocean Drive / Pier Lights into Starfish Key and the HUD reached `ARRIVED · Starfish Light` at GPS 0.0 km. No code changed in this cycle.
- **Limits/next:** This completes a destination arrival, but W04 remains partial because elapsed time and a single audited total-distance measurement from a reproducibly clean normal spawn were not recorded. The repeated collision stops show route reliability still needs work; recovery restores progress but does not remove the underlying obstructions. No screenshot or console/error audit was captured for this continuation. Bundle size advisory and the remaining acceptance gates are unchanged.
- **Git:** Documentation checkpoint will be pushed to `origin/master` and API-confirmed under the automatic publishing requirement in `docs/spec/01-mission-and-workflow.md`.

## Cycle 068 — Align causeway GPS access with vehicle clearance

- **Base SHA:** `9d23a46b0c773dc05f1279d16129b6ef582d702e`.
- **Requirements:** W04, U02, P04, V07, E01, E02.
- **Finding/change:** The Starfish causeway route treated positions up to 9.1 m from its centerline as joined, while car movement accepts road positions only within 8 m. At the prior stop `(2333.73,-1914.00)`, the car was 8 m from the centerline and GPS had already switched to road-following. Bridge road-access tolerance is now 7.6 m, so guidance keeps targeting the road connector until the car is inside the movement corridor. Vehicle recovery now searches within 5 m of the road centerline, keeping a 3 m margin from the 8 m movement edge.
- **Validation:** Added a bridge GPS regression at the recorded 8 m offset; it requires `JOIN ROAD` and confirms the connector ends on the causeway centerline. Added an inset-road recovery test. `npm test` passes 35/35; `npm run build` passes (32 modules); `git diff --check` passes. In the rebuilt production preview, started at normal spawn `(8,120)`, entered the starter car and selected Starfish Light in the atlas. Actual W/A/D/Space input drove the 4.317 km GPS route to `ARRIVED · Starfish Light` at 0.0 km, passing Downtown, Neon Mile, Ocean Drive / Pier Lights and Starfish Key. The car passed all three recorded obstruction points, including `(2333,-1912)`, at roughly 11–13 m/s without stopping or using T. At the approach, sampled route access remained within the new 7.6 m tolerance.
- **Limits/next:** W04 remains partial because elapsed time and an odometer-based total distance were not captured. The earlier collision sequence is now avoided in this replay, but broader road-edge alignment and other destinations still need real-input routes. The production bundle is 716.42 kB and still exceeds Vite's 500 kB advisory. No screenshot or console audit was captured in this cycle.
- **Git:** Code, regression tests and evidence will be committed and pushed to `origin/master`, then confirmed through the GitHub API under the automatic publishing rule.

## Cycle 069 — Record a timed normal-spawn route

- **Base SHA:** `933a68407d768a843440bba762d25c7bdd1a7b9a`.
- **Requirements:** W04, U02, V08, E01, E02.
- **Validation:** Reloaded the production preview, started at the normal car spawn `(8,120)`, entered the car, selected Starfish Light through the atlas and drove with actual W/A/D/Space keyboard events. GPS began at 4.317 km and displayed `ARRIVED · Starfish Light` at 0.0 km. Position samples at 100 ms intervals integrated to 4,297.8 m of vehicle travel; wall-clock elapsed from timer initialization immediately before the first control batch to arrival was 541.3 seconds (9:01.3), including Playwright tool/batch delays. Nearest-region-entry tracking recorded Downtown → Neon Mile → Ocean Drive / Pier Lights → Starfish Key. The car crossed the causeway without a stop or recovery.
- **Status/limits:** W04 is Pass for this route. This also records a >5-minute car route for V08; V08 remains Partial until aircraft and boat routes meet the duration gate. The timing includes automation pauses between input batches; movement was released between batches. No screenshot was saved, and the nearest-entry tracker is the region-transition method used. Broader map coverage and remaining spec gates stay open.
- **Git:** Evidence checkpoint will be committed and pushed to `origin/master`, then API-confirmed under the automatic publishing rule.
