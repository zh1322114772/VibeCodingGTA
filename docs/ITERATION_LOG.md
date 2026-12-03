Warning: truncated output (original token count: 85089)
Total output lines: 2021

# Playtest Iteration Log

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
- **Validation:** `npm test` passes all 116 tests; `npm run build`, changed-module syntax checks and `git diff --check` pass. The JS bundle is 810.10 kB; Vite emits its over-500 kB advisory.
- **Artifacts:** `artifacts/playtests/cycle133/neon-mile-storefront-planters-after-1920x1080.png` (SHA-256 `68e312ee8028741bf7fb187e14a78884e1d517205fd4cccb01f4771cb8b0c4f9`). The manifest records counts, conditions, clearance and review.
- **Spec review:** Added a paired-planter gate with collision and entry/sidewalk clearance requirements, preserving the broader city art target.
- **Git:** Code/evidence checkpoint `693587b561156112125bc581bd54cb12c9a2b9f8` pushed to `origin/master` and verified with `git ls-remote`.

## Cycle 132 — give Neon Mile storefronts visible identities

- **Base SHA:** `fd27e5f` (Cycle 131 documentation checkpoint).
- **Requirements:** A05, T01, E01, E02.
- **Change:** Add 32 original shop names on one generated sign atlas. Place a deterministic sign and contrasting physical backing above each Neon Mile Art Deco or mid-rise commercial entrance. Combine panels by active terrain chunk and dispose their geometry when chunks unload.
- **Results:** All 168 eligible Neon Mile commercial façades receive signs. The 1920×1080 high-quality street view shows a readable `ORCHID CLUB` sign above the entrance. The atlas view from Cycle 131 shows the regional road patterns; the close street view still exposes repeated upper-floor windows, boxy massing and sparse public-space dressing.
- **Browser evidence:** Seed 1313034049; sunny, noon, high quality; 1920×1080. Neon Mile position (885.90, 3.22, -388.20), camera yaw 0. Console errors/warnings: 0/0. Original localStorage values were restored after review and Playwright closed with no open tabs.
- **Validation:** `npm test` passes all 113 tests; `npm run build`, changed-module syntax checks and `git diff --check` pass. The JS bundle is 807.46 kB; Vite emits its over-500 kB advisory.
- **Artifacts:** `artifacts/playtests/cycle132/neon-mile-storefront-signs-after-1920x1080.png` (SHA-256 `4df9ef245100dbffb3b10459281428c01022d501e3aa18895b7d9d25a0247cf1`). The manifest records sign counts, conditions, viewport and review.
- **Spec review:** Added a measurable sign-identity gate for Neon Mile commercial fronts without weakening the broader architectural and city-art targets.
- **Git:** Code/evidence checkpoint `0e5fd14dc39c436da0c059f37f2bff3fda31d6d6` pushed to `origin/master` and verified with `git ls-remote`.

## Cycle 131 — compact Neon Mile storefront frontage

- **Base SHA:** `9abe6d6` (Cycle 130 documentation checkpoint).
- **Requirements:** A05, A06, T01, E01, E02.
- **Change:** Tighten Neon Mile road-derived frontage spacing from 46 m to 36 m and widen generated commercial parcels to fill most of each interval. Derive each lot setback from its source road width, sidewalk width and actual building depth, leaving a consistent 3.2 m paved forecourt gap. Add rotated rectangle overlap checks for parcel placement. Use the visible rotated footprint for generated building collision and pedestrian placement; this fixes false collisions that had stopped a player on the sidewalk in front of an angled facade.
- **Results:** 274 Neon Mile parcels (up from 224), 638 metropolitan parcels total and 3,768 generated parcels. All 274 generated storefront facades sit 3.2 m behind the sidewalk outer edge; seven candidates without a road-clear entry path were omitted. Metropolitan parcel footprint overlap checks find zero overlaps. The atlas keeps the Downtown grid local to its core and shows the mixed urban and regional patterns. Every retained entrance has a paved route to the sidewalk that clears each road class width. The close screenshot shows the shorter storefront setback, connected entrance paving and walkable sidewalk. Building silhouettes and street-level dressing still need a larger art pass; A05/A06 remain Partial.
- **Browser evidence:** Seed 1313034049; sunny, noon, high quality; 1920×1080. Storefront view at local (885.90, 3.22, -388.26), camera yaw 5.916 rad. Actual W input moved 1.57 m in 0.6 s toward the entrance after the collision fix. Console errors/warnings: 0/0. Playwright closed with no open tabs.
- **Validation:** `npm test` passes all 109 tests; `npm run build`, changed-module syntax checks and `git diff --check` pass. Vite emits its existing bundle-size advisory (803.10 kB).
- **Artifacts:** `artifacts/playtests/cycle131/neon-mile-storefront-after-1920x1080.png` (SHA-256 `cb35fba6ee647b318e57299cbce51475a3b23f1d720ac13801fa48426c212062`); `artifacts/playtests/cycle131/regional-atlas-after-1920x1080.png` (SHA-256 `6cd4b59094ed04db7c73a3ec82759b0c822ecbecc684a27e71d442356b296dad`). Viewport, counts, conditions and review are in the Cycle 131 manifest.
- **Spec review:** Section 5.1.1 already rejects repeated grid layouts and requires city patterns to reflect neighborhood use. Added a measurable Neon Mile frontage and entrance-path gate without lowering the broader city art target.
- **Git:** Code/evidence checkpoint `b910b333ddda85d5616892bc3da9c7a958c388a8` pushed to `origin/master` and verified with `git ls-remote`.

## Cycle 130 — detail the Neon Mile Art Deco frontage

- **Base SHA:** `97cc27d` (Cycle 129 metropolitan streets and terrain support).
- **Requirements:** A05, A06, T01, E01, E02.
- **Change:** Reuse the existing Art Deco facade texture on generated Neon Mile Art Deco buildings as four physically tiled, UV-scaled facade panels. Generic window meshes are omitted on those faces to avoid duplicate windows. Narrow the Art Deco entrance awning to a six-metre maximum so it no longer runs across most of the facade.
- **Browser evidence:** At 1920×1080, high quality, sunny/noon, seed 1313034049, the sidewalk view at local (958, 10.17, -590), camera yaw 1.575 rad, visibly shows the texture and entrance detail. The same view still contains broad empty turf and untextured box buildings; A05/A06 remain Partial. Actual W input advanced +2.46 m on X in 0.9 s at east-facing yaw; this checks direction, not speed acceptance. Console errors/warnings: 0/0. Playwright closed with no open tabs.
- **Validation:** `npm test`, `npm run build`, `node --check src/main.js`, `node --check src/world/facade-panels.mjs`, and `git diff --check` pass. Vite still reports its bundle-size advisory (800.80 kB).
- **Artifact:** `artifacts/playtests/cycle130/neon-mile-art-deco-1920x1080.png` (SHA-256 `f3ff1136d0604fc91e45c29c57c3362e5bceac3ce373269b6fe01efad1a4af50`); viewport, coordinates, conditions, and review are in the Cycle 130 manifest.
- **Spec review:** No spec change was needed; sections 5.1.1 and 6.2–6.4 already require varied city blocks, detailed facades, grounded streets, and street-level visual review. The high-quality city target is not met yet.
- **Git:** Code/evidence checkpoint `3a6defe510591703b5b93ba2a838938e53378f29` pushed to origin/master and verified with `git ls-remote`.

## Cycle 124 - Palm Heights materials and entry-yard detail

- **Change:** Add stronger procedural plaster color/bump texture, staggered roof shingles, detached-house trim/pilasters/gable vent, expanded raised garden beds with edging and fuller shrubs. Keep the path-joint, mailbox and shell/porch shadow work in the same quality slice.
- **Evidence:** True 1920x1080 day and 21:00 views at seed 1313034049, medium quality, DPR 1.25, position (365, 32.68, 1270). npm test passes 93 cases; production build, node --check src/main.js and git diff --check pass. Clean page console has 0 errors/warnings. Active stream snapshot: 969 parcels and 796 garden beds; render sample: 1.13M triangles.
- **Limits:** House massing is still simple and low-poly; ground remains broad and empty. No distinct streetlamp spill is evident in the close night view. Bundle is 781.46 kB with Vite advisory; no frame-rate acceptance is claimed. A05 remains Partial.
- **Artifacts:** artifacts/playtests/cycle-124-palm-heights-textured-roof-day-1920x1080.png, cycle-124-palm-heights-textured-roof-night-1920x1080.png, cycle-124-manifest.json.
- **Git:** Code/evidence checkpoint 0526390203ef989b9685c08c6710d5fdf1b4458f is pushed to origin/master and verified with git ls-remote.

## Cycle 123 — Redesign Palm Heights and detail street-facing homes

- **Change:** Replace the repeated concentric contour roads with 24 named, curved hillside streets and connecting estate drives. Palm Heights parcel frontage is 28 m; detached houses use 13–20 m by 14–20 m footprints. Put windows on the street-facing front wing and add a porch canopy, supports and a roof ridge cap.
- **Evidence:** Atlas changed from nested ovals to uneven residential loops and branches. Palm Heights generates 629 parcels, 65.7% detached houses; all districts generate 3,080 parcels. World roads total 182.9 km across 147 edges. Day and 21:00 clear 1920×1080 street views reviewed. `npm test` passes 93 cases; production build and `git diff --check` pass; browser console 0 errors/warnings; browser closed.
- **Limits:** The new atlas reads less like a grid but the Palm Heights network is visually busy. The close street view still shows simple wall/ground materials and limited street furnishing; no high-quality-art acceptance is claimed. All-region road contact, house collisions, performance soak and A05 remain open. The existing art spec already sets the intended higher quality; no spec target was lowered.
- **Evidence manifest:** `artifacts/playtests/cycle-123-manifest.json`.
- **Git:** Feature/evidence checkpoint `43b0a0b5bf7fb41972bceb49a81628f073f67ccb` was pushed to `origin/master` and verified with `git ls-remote`.


## Cycle 122 — Break the Golden Valley road grid and align regional placement

- **Change:** Rebuild Golden Valley around irregular farmstead/orchard/irrigation/harvest/field routes and curved connectors. Use the blended terrain height for regional buildings, landmarks and vegetation, matching the player’s ground surface. Keep Palm Heights weighted toward detached houses.
- **Evidence:** 1920×1080 Golden Valley atlas and Palm Heights day/night views reviewed. Tests and build passed during this pass; the later Cycle 123 suite passes 93 cases and the current world retains 182.9 km/3,080 parcels.
- **Limits:** The close house view remained box-dominated and the previous Palm street system was too regularly nested. Grounding and road joins are sampled rather than accepted across all regions; A05/A06 remain Partial.


## Cycle 121 — Add sidewalk streetlights

- **Change:** Place seeded collision-clear streetlights beside sidewalk streets at 48 m intervals; pool four nearby point lights and use emissive lamps for the rest.
- **Evidence:** Palm Heights street and atlas views captured in daylight and at night. Cycle 123 nighttime runtime reported four active local lights and the nearest pole 9.53 m from the player. Current console has 0 errors/warnings.
- **Limits:** One nearby configuration does not clear per-region placement, visible light spill, all road contacts, performance or A06.

## Cycle 120 — Narrow and ground regional roads

- **Base SHA:** `58e022b`; **requirements:** W03, W06, A06.
- **Change:** Add class-based ribbon half-widths: 3.8 m local/farm, 4.2 m ordinary connectors, 4.6 m regional ring roads, 5.2 m truck routes and 4.8 m bridges. Lower road lift to 0.035 m and place lane marks 0.02 m above paved/bridge surfaces.
- **Evidence:** All 90 cases in `npm test` pass; `npm run build` and `git diff --check` pass. Playwright at 1920×1080, seed 1313034049, medium quality, 1.25 pixel ratio, sunny/noon: viewed Golden Valley at legacy (-4000,1700) and (-4000,1675), heading 0. Road surfaces joined continuously and no obvious float gap appeared at the sampled site. Console errors/warnings: 0; browser closed with no tabs. Images and view metadata are in `artifacts/playtests/cycle-120-manifest.json`.
- **Limits:** Only one hub and two camera positions were reviewed. The central junction still fills much of the view from its center, rural road shoulders are abrupt, and buildings/landscaping remain visibly low-detail. No all-region grounding gate, sustained performance run or A06 acceptance pass is claimed.
- **Git:** Code checkpoint `b209f2ac3c657710617db7f0aa64b36ffc8c6132`; evidence/docs checkpoint pending.

## Cycle 119 — Improve regional building profiles

- **Base SHA:** `ade0667`; **requirements:** W03, W06, A05, A10.
- **Change:** Add terrain-checked foundation plinths on level parcels, storefront awnings and supports, stepped crowns for Art Deco and office buildings, and kit-specific roof silhouette clearance. Reduce the flat roof slab beneath pitched house roofs to a thin inset deck. The existing world-art spec already sets the detailed-city target, so its requirements remain unchanged.
- **Evidence:** `npm test` passes 89 cases, including roof/crown clearance allowances; `npm run build` and `git diff --check` pass. Local browser startup completed with 0 console errors/warnings; browser closed afterward. No street-level visual review was completed for this slice.
- **Limits:** Building bodies are still mostly box massing; facade detail, roof intersections, road/ground contact and collision behavior need visual review across urban and rural districts. This does not meet the A05 visual acceptance gate.

## Cycle 118 — Replace district grids and correct lateral controls

- **Base SHA:** `4367bc4`; **requirements:** W02, W03, W06, A05 and P01.
- **Change:** Replace the generated local grids in five districts with named contour, field, desert, airport and island street plans, and add routes to four more rural/coastal hubs. Generate stable parcels by road frontage across ten hubs. Render terrain-following sidewalk ribbons for four marked urban districts. Correct on-foot left/right input and raise player/traffic wheel roundness to 40 radial segments.
- **Evidence:** Road graph has 128 centerlines and 180.2 km; seeded generation returns 3,087 parcels; regional area sample is 16.7025 km² land with 15.6769 km² outside the paved-road allowance. A/D actual input moved in expected directions by 0.0396 m during 0.9 second holds at yaw 0. `npm test` passes 88 cases; build, syntax and diff checks pass. Console 0 errors/warnings. Atlas and street screenshots are referenced in `PLAYTEST_REPORT.md`.
- **Limits:** The sample move distance is frame-limited in the automation environment; no movement-speed acceptance is claimed. The ground-level views still show box-like buildings, sparse street dressing and simple materials. Road/roof contact across all cities and sustained performance remain open. Vite reports a 773.02 kB JavaScript chunk.
- **Next:** Complete one full high-quality neighborhood slice with sculpted regional building silhouettes, foundations, detailed facades, coherent sidewalks and furniture; test collisions and performance at street level before expanding it.
- **Git:** Feature/evidence checkpoint `4e1c4d63878235dfa1fd38ef918febccb85a1c53` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 117 — Shape detailed traffic cars

- **Base SHA:** `9d06091`; **requirements:** recognizable vehicle body panels, glazing and detail.
- **Change:** Replace the detailed traffic car box and rectangular cabin with a shaped hood/body, sloped glazing, roof, bumpers, mirrors and window pillars. Shared merged geometries keep detail grouped; existing round wheels and lights remain.
- **Evidence:** A setup placed the player ahead of a moving car; it stopped 4.65 m away and resumed after actual W input. `artifacts/playtests/cycle-117-traffic-coachwork.png` was visually reviewed after lowering lights that initially sat too high. Tests/build/diff pass; console 0 errors/warnings; browser closed. One sample reported 1,379 calls and 814,313 triangles.
- **Limits:** The silhouette remains stylized and all detailed traffic cars share the same base shape. Only one car, time of day and road position were visually sampled; other scales, brake lamps, wheel contact, damage, interiors and sustained performance remain unverified. Proxy cars remain boxes. Vite retains its large-chunk warning.
- **Git:** Feature/evidence checkpoint `a605f2821415a2384cd4f1f9b270ec361d49f39c` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 116 — Smooth traffic lane transitions

- **Base SHA:** `3caf3bb`; **requirements:** traffic turn behavior and motion quality.
- **Change:** Preserve the incoming travel direction across graph nodes and blend the visual lane offset and heading over seven meters. Junction decisions still use the centerline state. Debug setup chooses a non-straight route for repeatable inspection.
- **Evidence:** Unit tests cover lane/heading continuity at a 90-degree turn. Tests/build/diff pass. At a controlled mixed junction, 223 sampled browser frames included a shallow turn with max 0.17 m position step and 0.0039 rad heading step; the other vehicle yielded and later resumed. `artifacts/playtests/cycle-116-traffic-turn.png` was visually reviewed; actual mouse drag/W movement worked; console 0 errors/warnings; browser closed.
- **Limits:** The visual scene had only a shallow turn and the building partly obscured it. Sharp turns, short successive segments, U-turns, road-edge clearance, vehicle collisions, high speeds and long-run performance remain unverified. The smoothing is a visual lane/heading blend, not full steering physics; the city still looks simple. Vite retains its large-chunk warning.
- **Git:** Feature/evidence checkpoint `e5305eb6597ce5fa8ead9566b29c687a2ae93140` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 115 — Connect traffic at arterial crossings

- **Base SHA:** `75e455a`; **requirements:** shared road geometry and traffic junction behavior.
- **Change:** Split same-grade traffic graph segments at geometric crossings; include four nearby regional arterials and four additional cars. Neighborhood cars can use in-district arterial segments while avoiding segments outside a broad Westbrook boundary. A local debug setup selects an interior crossing for repeatable tests.
- **Evidence:** Unit tests cover four-way crossing creation, grade separation and district-boundary selection. Tests/build/diff pass. At world (-2085.162602,1158.780488), a local and arterial car were set up approaching the newly split crossing: the arterial car waited at 0 m/s, and both later continued. Screenshot `artifacts/playtests/cycle-115-mixed-junction.png` was visually reviewed; actual mouse drag and W input exercised nearby controls; console 0 errors/warnings; browser closed.
- **Limits:** One controlled mixed crossing. Cars still change lanes/heading abruptly at nodes, can reverse at boundaries, lack signals/pedestrian rules, and need multi-car, road-contact, long-run population and performance testing. The arterial cars may leave the district. The GPS graph remains separate; this is not a complete shared navigation model. Vite retains a large-chunk warning.
- **Git:** Feature/evidence checkpoint `53f8c1f896e59373dcec342777c7e3e2857968fb` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 114 — Coordinate Westbrook junction approaches

- **Base SHA:** `b49af76`; **requirements:** traffic headway and junction behavior.
- **Change:** Cars approaching a shared graph junction yield to vehicles leaving it or to the closest competing approach, with IDs breaking equal-distance ties. Added a local debug setup for repeatable two-car testing and unit coverage of priority and release.
- **Evidence:** Tests/build/diff pass. A controlled two-car setup at world (-1430,1110) showed car 1 decelerate and wait while car 0 passed; car 1 then resumed and crossed. Screenshot `artifacts/playtests/cycle-114-junction-yield.png` was reviewed from a clear setup viewpoint. Actual mouse drag and W input moved/rotated the player camera; console 0 errors/warnings; browser closed.
- **Limits:** One two-car junction scenario only. This rule covers shared graph nodes, not all physical road crossings, signals, pedestrian yielding, multiple simultaneous approaches, deadlocks, smooth turns, emergency braking or on-foot car collision. Vehicle models and city detail remain simple. Vite retains a large-chunk warning.
- **Git:** Feature/evidence checkpoint `64a645ad037dfc6e4bb96cf5a7dac450bab480d9` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 113 — Add initial Westbrook traffic

- **Base SHA:** `c3304d3`; **requirements:** regional traffic, road grounding and round vehicle wheels.
- **Change:** Twenty cars follow a graph built from shared vertices of the authored Westbrook streets, placed at terrain height with basic same-segment following and braking for the player. Player-car impact checks include these cars. Detailed traffic wheels now use 24-sided cylinders with hubs and rotate with speed.
- **Evidence:** Unit tests cover connected segment traversal and shared vertices. Tests/build/diff pass. A setup placed the player ahead of a car moving 7.6 m/s; it stopped 4.65 m away, then resumed to 7.04 m/s after actual W moved the player clear. Screenshot `artifacts/playtests/cycle-113-westbrook-traffic.png` was visually reviewed; console 0 errors/warnings; browser closed. Sample frame: 1,390 calls / 865,327 triangles.
- **Limits:** This is basic traffic, not the specified simulation: no intersection priority, crosswalk yielding for NPC pedestrians, smooth lane transitions, takeover, offscreen scheduling or deadlock handling; dead ends reverse abruptly. Cars can collide at junctions and wheel-ground contact across slopes is unverified. On-foot car collision and long-run performance remain open. Vite retains the large-chunk warning.
- **Git:** Feature/evidence checkpoint `f1433074dcca8bd5b8c2661f324f0134a79eeb50` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 112 — Restore regional terrain texture coordinates

- **Base SHA:** `266c057`; **requirements:** environmental materials and performance observation.
- **Change:** Attach the generated world-space UVs to terrain meshes, including clipped boundary vertices. Replace the first visibly striped procedural pattern with tileable multi-scale noise and use a 48 m texture period.
- **Evidence:** A setup view after actual W movement of 3.07 m was visually reviewed at `artifacts/playtests/cycle-112-terrain-texture.png`; the previously missing texture now produces subtle variation. Tests/build/diff pass, console 0 errors/warnings; browser closed. At the same setup location, short 120-frame browser samples reported baseline median/p95 13.0/16.9 ms and final 16.6/17.0 ms, with 420 chunks and 1,334 draw calls in both; these samples are not controlled performance proof.
- **Limits:** Terrain remains visually flat and lacks close grass detail. UV seams and different biomes were not visually audited, startup cost and sustained frame time remain unmeasured, and 420 active chunks remain a streaming concern. Vite reports a large-chunk warning.
- **Git:** Feature/evidence checkpoint `b3f83e94fcc4aa24de412fb717c48d73674bc43d` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 111 — Add residential planting beds

- **Base SHA:** `df05735`; **requirements:** A-01, A-12 and residential entrance landscaping.
- **Change:** Eligible Westbrook detached houses receive instanced soil beds with small shrubs and flowers on either side of the entry. Placement checks local slope, road clearance and nearby tree trunks; beds use chunk-scoped instancing and leave the central entry path clear.
- **Evidence:** Setup view `artifacts/playtests/cycle-111-house-garden.png` was visually reviewed. Actual W moved 8.22 m from the sidewalk toward the porch and stopped at collision; 364 beds existed across currently active chunks. Tests, build and diff checks pass; console 0 errors/warnings; browser closed.
- **Limits:** One entrance was viewed and walked. Bed contact on other slopes, plant overlap, unloading, frame time, nighttime appearance and vehicle views remain unverified. Beds are small and repeated and the lawns remain sparse; this does not meet the visual-quality target. Vite retains its large-chunk warning.
- **Git:** Feature/evidence checkpoint `f0c577b2d1fff3f9c64a90d1c24f81d1c948efb3` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 110 — Match house walking and camera collision to massing

- **Base SHA:** `3526f45`; **requirements:** movement collision and camera obstruction.
- **Change:** Walking and camera collision use rotated main-block, wing, porch and bay volumes for Westbrook detached houses; other buildings keep their prior axis-aligned collision. Vehicle, spawn and recovery checks still use conservative bounds.
- **Evidence:** Unit tests cover recess, wall, porch, rotation, existing building behavior and camera obstruction. Tests, build and diff checks pass. At a setup house, actual W moved from local (6.06,13.50) to (7.70,3.67), stopping at the main facade; screenshot `artifacts/playtests/cycle-110-house-recess.png` shows the player and camera in the recess. At the same house the front approach moved 8.22 m and stopped at the porch. Console 0 errors/warnings; browser closed.
- **Limits:** One house, one recess and one porch were exercised; roof-camera interaction, other house dimensions, angles, neighboring obstacles, performance and vehicle collision are unverified. Some non-walking systems intentionally retain the larger collision box. Vite reports a large-chunk warning.
- **Git:** Feature/evidence checkpoint `ddea1d9b7853b0255248a9fe7ce9c183ba340f58` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 109 — Step Westbrook house massing

- **Base SHA:** `1cc246a`; **requirements:** A-01, A-12, building massing and street-level visual review.
- **Change:** Westbrook detached houses now have a narrower-depth main volume and a lower projecting front wing with its own pitched roof and gable. Main windows follow the recessed walls and the entrance remains at the road-facing wing. Existing conservative parcel collision bounds are retained.
- **Evidence:** Tests, build and diff checks pass. Setup view `artifacts/playtests/cycle-109-stepped-house.png` was visually reviewed; actual W input moved 6.72 m toward the entrance before collision stopped movement. Nearby crossing count remained 56; console 0 errors/warnings; browser closed.
- **Limits:** One house and one approach were checked; roofs, windows, contact with sloped ground, collision from other directions and different sizes remain unverified. The scene still has plain walls and sparse landscaping. The conservative old collision box includes empty recessed space. Vite still reports a large-chunk warning.
- **Git:** Feature/evidence checkpoint `4bb2581778d3c24672bb04ffc2fc068c08f72352` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 108 — Mark Westbrook crossings

- **Base SHA:** `97551fc` (Cycle 107 documentation confirmation); **requirements:** A-01, A-12 and street-level verification.
- **Change:** Generate zebra crossings on local Westbrook approaches to same-grade intersections, following road polylines and excluding bridges, shallow-angle intersections, nearby competing roads and duplicate candidates. Render terrain-following stripes with the regional markings. Added crossing tests.
- **Evidence:** `npm test`, production build and diff checks pass. At a setup location, `artifacts/playtests/cycle-108-crosswalk.png` shows one marked approach; actual A input moved 7.59 m through its marked area. Runtime reports 56 crossings, 342 streetlights and no active local lights at noon. Console: 0 errors/warnings; browser closed.
- **Limits:** Only one crossing was visually sampled; placement on bends and slopes, full sidewalk continuity, complete end-to-end walking and traffic behavior remain unverified. There are no curb ramps or crossing signals. The Vite large-chunk warning remains.
- **Git:** Feature/evidence checkpoint `16f420d235e4011c48733f9c5e40c29bf0059617` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 107 — Replace faceted flower placeholders

- **Base SHA:** `9bfdd30` (Cycle 106 documentation confirmation).
- **Change:** Flower clusters use a shared instanced mesh with three stems and radial petals in place of solid icosahedrons. They start at the recorded terrain elevation and retain seeded color and scale.
- **Evidence:** A debug setup at the same Westbrook spot as Cycle 106 shows small flower shapes in `artifacts/playtests/cycle-107-flower-clusters.png`, visually reviewed. Tests, build, syntax and diff checks pass. Browser closed after inspection.
- **Limits:** Flowers remain highly simplified, use one shape for all variants, and have not been audited on slopes or across biomes. The view reported 628,921 triangles and 1,309 draw calls; no controlled frame-time comparison or performance audit was performed. Building and landscaping quality remains below target.
- **Git:** Feature/evidence checkpoint `784d8ed08f451f9f83d25906d099d0ee1547e247` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 106 — Illuminate nearby Westbrook streets

- **Base SHA:** `6475952` (Cycle 105 documentation confirmation).
- **Change:** Lamp emissive brightness now follows the day/night cycle. Four reusable, unshadowed point lights select nearby Westbrook poles twice per second and turn off during daylight and indoors. A local debug hour override supports repeatable checks.
- **Evidence:** At a setup location near a pole, debug time 12:00 reported 0 active lights and 23:00 reported 3; the night view `artifacts/playtests/cycle-106-westbrook-night.png` was visually reviewed. Tests, production build, syntax and diff checks pass. Browser closed after inspection.
- **Limits:** The screenshot shows simple buildings and sparse surroundings. Other placements, light transitions while traveling, interior transitions, real-input pole collision, and frame-time/streaming performance remain unverified. The build retains the Vite large-chunk warning.
- **Git:** Feature/evidence checkpoint `3fab02f6fe2af6afb5aff9c42a968e59eebae666` was pushed to `origin/master` and confirmed through the GitHub API.


## Cycle 105 — Add Westbrook streetlights

- **Base SHA:** `8e04756` (Cycle 104 documentation confirmation).
- **Change:** Added instanced poles, arms and emissive lamp heads along Westbrook local streets, outside the sidewalk strips. Candidate placement checks land, nearby junctions, buildings and tree trunks; pole footprints are included in the existing spatial collision lookup.
- **Evidence:** Production preview reports 342 generated lights. A setup view shows a pole and lamp head beside a sidewalk in `artifacts/playtests/cycle-105-westbrook-streetlights.png`, visually reviewed. `npm test`, production build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** Lamps are emissive and do not cast local light. Other locations, night appearance, actual-input pole collision, traffic clearance, lighting budgets and startup/streaming performance remain unverified; street design and architecture are still incomplete.
- **Git:** Feature/evidence checkpoint `4047ba7ecfdfa9939cfc472ca41b7fe4440cc350` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 104 — Add residential facade depth

- **Base SHA:** `aa0d84d` (Cycle 103 documentation confirmation).
- **Change:** Added projecting bay windows with trim to road-facing Westbrook houses and balcony slabs with railings to apartments. The existing conservative entry-depth collision bounds cover the ground-level projection.
- **Evidence:** Setup views show a bay window and apartment balcony rails in `artifacts/playtests/cycle-104-westbrook-house.png` and `artifacts/playtests/cycle-104-westbrook-apartments.png`, both visually reviewed. Production build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** The buildings still look like simple boxes. Balconies need doors, deeper design and materials; other facades, roof variety, terrain contact, real-input collision and performance are unverified. This is not a pass for the high-quality architecture gate.
- **Git:** Feature/evidence checkpoint `95463504e3e3d48595d5f061e4090353e9ff1a05` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 103 — Keep vegetation off Westbrook entry paths

- **Base SHA:** `a3877fb` (Cycle 102 documentation confirmation).
- **Change:** Added a rotation-aware, spatially indexed entry-path mask for Westbrook parcels. Trees, shrubs and flowers inside potential entry corridors are excluded from rendered chunk lists; excluded tree trunks are also excluded from collision. Seeded placements and IDs are left unchanged.
- **Evidence:** The current world audit found 0 tree trunks, 0 shrubs and 2 flower clusters in the masked corridors. A setup preview at the Cycle 101 path rendered without console errors/warnings. `npm test`, production build, syntax and diff checks pass (747.27 kB JS bundle; existing Vite advisory). Unit tests cover rotation and corridor boundaries.
- **Limits:** The conservative mask also covers potential paths omitted near junctions, and the diagnostic manifest counts remain logical placement counts, not rendered counts. This does not validate every path, sidewalk, canopy, terrain seam, streaming performance or real-input approach. The neighborhood remains visually basic.
- **Git:** Feature/evidence checkpoint `bd409e1fb1640563c1aa0b99db8e192576ede01f` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 102 — Guard regenerated parked-vehicle identity

- **Base SHA:** `e32c71a` (Cycle 101 documentation confirmation).
- **Change:** Save the original parked-site coordinates with an acquired fleet vehicle. On reload, suppress a regenerated numeric site ID only when its location matches the saved source. Missing or mismatched sources retain the owned car as a standalone saved vehicle rather than hiding a potentially unrelated fleet car.
- **Evidence:** Unit tests cover matching, mismatched and missing source locations and save normalization; `npm test`, production build, syntax and diff checks pass. A deliberately stale setup save restored the sedan at (8,120) with 90% condition, switched its owner to `saved-player-vehicle`, and reported 150 fleet sites. Browser console: 0 errors/warnings; the prior browser save was restored after the check.
- **Limits:** Legacy saves without source coordinates use the standalone fallback and can leave a duplicate at an old source site. Regeneration can still change fleet IDs/locations; stable identity across all future world changes and real-input acquire/drive/reload with a matching source remain open.
- **Git:** Feature/evidence checkpoint `58914cfee72e62dc76abdf50b93d358dd4746147` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 101 — Connect Westbrook entrances to sidewalks

- **Base SHA:** `2b72c1d` (Cycle 100 documentation confirmation).
- **Change:** Added terrain-following paths from eligible road-facing Westbrook entrances to sidewalk edges. Paths are skipped near detected junctions or when their sampled centerline crosses a road; chunk eviction disposes their generated geometry.
- **Evidence:** The setup view at the Cycle 100 street shows a paved path connecting a house entry to the sidewalk in `artifacts/playtests/cycle-101-westbrook-entry-paths.png`, visually reviewed. Production build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** One view does not establish all path connections. Width, slopes, buildings, vegetation, curb transitions, junction gaps, actual-input walking and streaming performance remain unverified. These paths are an initial visual connection, not a complete pedestrian network.
- **Git:** Feature/evidence checkpoint `6d060f6e809be66b6c4c6b5c076fa6f24e441fed` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 100 — Add initial Westbrook sidewalks

- **Base SHA:** `94ff097` (Cycle 099 documentation confirmation).
- **Change:** Added two-meter-wide terrain-following sidewalk strips along authored Westbrook local streets. Segments near same-grade road junctions are omitted to leave crossings open.
- **Evidence:** A setup view on the market collector shows strips on both sides of the road in `artifacts/playtests/cycle-100-westbrook-sidewalks.png`, visually reviewed. Actual A input moved 5.16 m across the sampled road area in 1.8 seconds. Build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** This is an initial visual surface, not a complete pedestrian network: junction gaps, curbs, crosswalks, driveways, connections to doors, slopes, vegetation exclusion and normal travel need review. The sample does not establish safety or continuity throughout Westbrook.
- **Git:** Feature/evidence checkpoint `714fbaa1a6407a651ae4c54dbd6f4af9da6d8de0` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 099 — Verify moved farmstand service and exit

- **Base SHA:** `321f1c6` (Cycle 098 documentation confirmation).
- **Evidence:** With a setup save at 62% health/$100 and setup teleport to the moved farmstand entrance, actual H restored 100%/$40 and saved both. Actual E entered the market, Shift+W moved to its interior exit, and E returned outside. Reload + Continue restored 100%/$40 and the outside position. Browser console: 0 errors/warnings; browser closed.
- **Change:** Restored the dollar sign in first-aid success and insufficient-funds feedback after observing it missing during the check. Production build, syntax and diff checks pass after this text change.
- **Limits:** Full normal travel to the market, the updated feedback in a fresh runtime, richer farmstand surroundings and other interior entrances remain unverified.
- **Git:** Feature/evidence checkpoint `cafc614a627864c6cc9e8ce537d06e4b868b201d` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 098 — Give the farmstand a storefront

- **Base SHA:** `2430389` (Cycle 097 documentation confirmation).
- **Change:** Replaced the Golden Valley Farmstand's tower-style rendering with a lower storefront, door, windows, canopy and posts. The market interaction point is now two meters outside the centered eastern door; its interior ID and first-aid service are unchanged.
- **Evidence:** From a setup teleport 10 m outside the entrance, actual W moved 5.18 m and displayed the market prompt; actual E entered Farmstand Market. Screenshot `artifacts/playtests/cycle-098-farmstand-exterior.png` was visually reviewed. The test suite, production build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** The storefront remains simple, with no readable sign, authored access path or landscaping. H purchase at the newly moved point, exit, reload, full normal travel and collision/terrain alignment remain unverified; collision bounds remain conservatively sized to the original landmark.
- **Git:** Feature/evidence checkpoint `dfd84772a7ca42cc6a56f71f8d63027b759058fe` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 097 — Align school interior and first-aid shop

- **Base SHA:** `1aabde5` (Cycle 096 documentation confirmation).
- **Change:** Renamed the Westbrook interior to School Hall and placed its interaction point two meters outside the centered school doorway. The Golden Valley farmstand now hosts Farmstand Market and first aid, identified by a service field rather than its display name. Existing interior IDs remain unchanged. Restored dollar signs in service feedback.
- **Evidence:** The test suite checks school doorway coordinates, stable region assignments and the unique first-aid service; tests, build, syntax and diff checks pass. Setup teleport to the school interaction point followed by actual E entered Westbrook School Hall. A setup save at 62%/$100, teleport to Golden Valley and actual H produced 100%/$40 and saved both. Screenshot `artifacts/playtests/cycle-097-farmstand-service.png` visually reviewed; browser console: 0 errors/warnings.
- **Limits:** These interactions used setup teleport rather than normal travel. The farmstand entrance still appears as open ground beside plain buildings and needs an authored doorway, access path and visual redesign. School camera and normal approach, other interior entrances, and shop reload after relocation remain unverified.
- **Git:** Feature/evidence checkpoint `c998b7cee464ee4d98a6447174e9bfaff4cdd027` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 096 — Add Westbrook School facade

- **Base SHA:** `0eda8c8` (Cycle 095 documentation confirmation).
- **Change:** Added a school-specific landmark mesh with rows of windows on four sides, roof trim and framed entries, retaining the existing landmark footprint and collision.
- **Evidence:** The setup view from Cycle 095 now shows windows and an entry on the school wall; screenshot `artifacts/playtests/cycle-096-school-facade.png` was visually reviewed. Build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** The school remains basic and needs detail, signage and human-scale review. The existing public interior for Westbrook School is named Farmstand Market and its interaction point is offset from the modeled entry; the health-kit shop depends on that name. Rename/relocation and interaction alignment need a coordinated fix and real-input validation.
- **Git:** Feature/evidence checkpoint `665a9574ea5342ef9cd68dcf08921e22a864ec7b` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 095 — Ground regional landmarks

- **Base SHA:** `5300607` (Cycle 094 documentation confirmation).
- **Finding:** A diagnostic camera ray identified the dark overhead surface in the Westbrook setup view as the Westbrook School landmark. Its geometry is authored from y=0 upward, but the instance was positioned at terrain elevation plus half its height. The school's underside was y=29.423 m while its terrain elevation was y=17.423 m: a 12 m gap.
- **Change:** Position regional landmark instances at their terrain elevation. Development teleport now moves the camera with the player and applies camera obstruction handling, reducing misleading cross-world camera transitions during setup.
- **Evidence:** The school no longer appears as a dark overhead underside at the same setup position; a large plain wall now meets the ground in `artifacts/playtests/cycle-095-grounded-school.png`, visually reviewed. Production build, syntax and diff checks pass; browser console: 0 errors/warnings.
- **Limits:** The school facade remains a placeholder and other landmarks, sloped foundations, interior alignment and normal-input approaches require visual and collision checks. The previous dark-surface screenshot captured a real floating landmark; camera lag alone did not explain it.
- **Git:** Feature/evidence checkpoint `0a5f66e971004df6468c9253983646edf4620a9e` was pushed to `origin/master` and confirmed through the GitHub API.

## Cycle 094 — Clear road markings at junctions

- **Base SHA:** `c77b855` (Cycle 093 documentation confirmation).
- **Change:** Suppressed regional center dashes within 14 m of another same-grade road. A different-grade bridge does not suppress markings below it. The shared clearance helper is covered by a crossing/bridge unit test.
- **Evidence:** `npm test`, production build, syntax and diff checks pass. The setup preview at the Westbrook junction no longer shows the overlapping center dashes; screenshot `artifacts/playtests/cycle-094-clear-junction.png` was visually reviewed. Browser console: 0 errors/warnings.
- **Limits:** This does not add s…55089 tokens truncated…e treated as land by the water mask, and the broad dock walkability rectangle extended past the rendered pier. Hypothesis: use the legacy ocean/pier shapes for local water, and prefer the authored pier when exiting.
- Change: boat water checks now use the authored legacy ocean mask and actual pier extent; the last safe water point retains its heading. The boarding boat stays at (195.5,-442), while the pier walk boundary ends at z=-445 and its exit is preferred.
- Playwright: car recovery moved from x=14.94 to x=17.27 and stopped. At the pier (195.5,-446), E boarded the boat, T returned it to validated water (195.5,-442) at zero speed, and E exited to the pier. A real D turn then W throttle reached shallow water, snapped back to the last safe water point at zero speed, and T confirmed recovery. Screenshot: `artifacts/playtests/cycle-032-boat-recovery.png`. Visual review shows the player on the pier; fresh browser had 0 errors and 0 warnings.
- Validation: `node --check src/main.js`, `npm test` (18/18), and `git diff --check` passed.
- Remaining: foot-in-water and stuck-terrain recovery edge cases remain; P04 is partial.
- Git: checkpoint fe4f71123c9e2a03060893661d67805b6a9fc64b pushed to origin/master and confirmed with `git ls-remote`.


## Cycle 033 - Legacy shoreline collision

- Date: 2026-12-02 (America/New_York); base SHA `f20525c6b6c5bfb89d86a5774bd768c149f9c927`.
- Requirements: P01, P04, E01. Regional land sampling extended across part of the legacy ocean, allowing on-foot movement into visible water with no feedback. Hypothesis: the authored legacy coastline should override the regional mask inside the legacy ocean, with a clear stop message.
- Change: walkability now treats authored legacy land/pier shapes as land and the surrounding legacy ocean as water. Blocked foot movement displays a throttled water prompt and clears walk speed when neither axis advances. Boat water checks use the same shoreline shapes; the pier boundary and boat exit were fixed in Cycle 032.
- Playwright: at the pier, real W input moved from z=-446 to z=-445.07, stopped at the water edge, displayed "Water ahead - board a boat or turn back", and remained fixed with zero reported velocity for another 600 ms. Screenshot: `artifacts/playtests/cycle-033-water-edge.png`. Fresh browser had 0 console errors and 0 warnings; screenshot visually checked.
- Validation: `node --check src/main.js`, `npm test` (18/18), and `git diff --check` passed.
- Remaining: P04 recovery from a genuinely trapped on-foot setup still needs direct playtesting.
- Git: checkpoint f910e2d8f6363a5db318815ee288a5d65453781a pushed to origin/master and confirmed with `git ls-remote`.


## Cycle 034 - Trapped-water recovery

- Date: 2026-12-02 (America/New_York); base SHA `335539d26a76dd7894a4fff460e0d7c9d3ae380a`.
- Requirements: P04, E01. A direct trapped-water recovery check was missing, and shoreline recovery initially selected land-mask points too close to the water edge. Hypothesis: require clear surrounding land around a foot recovery point and use a debug-only unsafe setup for verification.
- Change: foot recovery candidates now require an 8 m ring of walkable land as well as building/tree clearance; the known safe fallback remains. The local-only debug teleport accepts an optional allowUnsafe setup flag; normal calls still reject water.
- Playwright: setup at (195.5,-440) was rejected by normal teleport as non-walkable. Real T moved the player to (186.26,-436.17); normal teleport then accepted the recovered point. Visual review shows the player on the causeway above the water. Screenshot: `artifacts/playtests/cycle-034-trapped-water.png`. Fresh page had 0 console errors and 0 warnings.
- Validation: `node --check src/main.js`, `npm test` (18/18), and `git diff --check` passed.
- Remaining: the game does not reproduce a player wedged inside terrain geometry; that narrower stuck-terrain scenario remains unverified, so P04 stays partial.
- Git: checkpoint 7bdd3758efb7abc88303c130ff6241bbf255e623 pushed to origin/master and confirmed with `git ls-remote`.


## Cycle 035 - Jump, fall and landing pose

- Date: 2026-12-02 (America/New_York); base SHA `9f2890973b754bf50fe8a3456953ac6074f7312e`.
- Requirements: P01, E01. Real Space input already produced a near-1 m jump and floor landing, but the body kept its neutral pose in the air. Add distinct takeoff/descent and brief touchdown poses.
- Change: airborne pose bends both legs and moves both arms; descent uses a deeper pose, and touchdown holds a short recovery bend. Grounded walking animation remains driven by actual movement.
- Playwright: at spawn (4,0,120), real Space input peaked at 0.987 m and returned to y=0 within the observed interval. A second sample peaked at 0.987 m and landed at baseline (within 0.02 m). Screenshot at the jump apex: `artifacts/playtests/cycle-035-jump-apex.png`; visually checked. Fresh page had 0 console errors and 0 warnings.
- Validation: `node --check src/main.js`, `npm test` (18/18), and `git diff --check` passed.
- Remaining: slope/step routes, blocked locomotion, and distinct walk/run/landing transitions need more playtesting; P01 remains partial.
- Git: checkpoint e3e4ad39d30336c97db580698ca6e3307d279536 pushed to origin/master and confirmed with `git ls-remote`.

## 2026-12-02 / Cycle 036 - Versioned progress saves

- Base SHA: `25bfcc8d50c4165b0cf9010127c4b71e8122e772`.
- Requirements: U03, U04, T01, E01, E02.
- Change: Added a versioned localStorage save scoped to world ID and seed. It records the player's last safe on-foot location, scenic discoveries, visited public interiors, and mission state; the existing discovery/interior keys continue to load and are left intact. Safe intervals, pause entry and page exit trigger saves. The menu offers Continue when a compatible save exists. Invalid, incompatible and unavailable storage gets a recovery message; quota errors are caught and surfaced. Mission restore limits text and assigns it with `textContent`.
- Validation: `npm test` passes 22/22, including save round-trip, wrong-world/out-of-bounds, malformed JSON preservation, quota and unavailable storage cases. Node syntax checks and `git diff --check` passed. Playwright saved at (60,220) on Escape pause and restored the same position after reload; the button read “Continue city”. A separately seeded valid coast mission restored its objective title, detail and target. A malformed save showed “Save data is unreadable; starting in the city” and remained intact. Fresh browser reported 0 errors and 0 warnings. Screenshots: `artifacts/playtests/cycle-036-save-reload.png`, `artifacts/playtests/cycle-036-save-mission.png`; pause evidence: `artifacts/playtests/cycle-036-save-pause.png`.
- Limits: U03 remains partial: the mission check used seeded save data rather than a mission played to completion; discovery/interior reload needs an end-to-end browser check. Currency, settings, owned/last-used vehicles and sparse world changes are not implemented. Periodic writes only capture a safe on-foot state, so time spent in vehicles/interiors resumes from the prior safe foot save. Weather is clock-driven and is not falsely claimed as saved. U04 still lacks New Game confirmation and audio/quality settings.
- Next: Add settings and New Game flow; test mission restore and discovery/interior reload end to end, then continue collision, streaming and world visual gates.
- Git: feature checkpoint `681482e0d351c777a4362c304e707d3f02874f59` pushed normally to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 037 - Audio and quality settings, new game reset

- Base SHA: `3f57ba44abd9d295e32c25c4176bbb5ffde9e545`.
- Requirements: U03, U04, T01, T05, E01, E02.
- Change: Added a start-menu and pause-menu settings panel with vehicle-audio volume and Low/Medium/High visual presets. Volume scales the vehicle-audio master gain; quality changes render resolution, shadows and vegetation detail radii while keeping world coordinates/layout unchanged. Preferences persist immediately under a separate versioned key and are copied into normal progress saves. A confirmed New Game reset clears progress, discoveries and interior visits while preserving settings.
- Validation: `npm test` passes 23/23, including settings defaults, bounds and invalid-preset normalization. Syntax checks and `git diff --check` passed. Playwright changed volume to 35% and quality to Low, verified 0.85 pixel ratio and shadows off, reloaded and confirmed settings restoration. Pause-menu selection switched to High and Resume worked. New Game cancel kept progress; confirming returned to “Enter the city”, removed the progress save, and retained settings. Fresh console check: 0 errors / 0 warnings. Screenshot: `artifacts/playtests/cycle-037-settings.png`.
- Limits: U04 remains partial: control remapping, camera sensitivity, reduced motion and a broader controls/settings page are open. T05 still needs same-world/gameplay and performance comparisons at all quality levels on multiple regions/devices. Audio volume presently governs vehicle audio only; there is no music or ambience mix.
- Next: Verify discovery and interior visits through normal gameplay and reload; then continue T05 quality comparisons, collision/streaming and world visual gates.
- Git: feature checkpoint `e8beb0330c87783aee16fd868578a418d4bc6053` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 038 - Camera sensitivity and persistence reload checks

- Base SHA: `151425eda6c1900b3f2abcf15ce72b23e852966e`.
- Requirements: U03, U04, T01, E01, E02.
- Change: Added a 25–200% camera sensitivity slider for mouse and touch orbit, persisted with audio and quality preferences and in the versioned save. Completed an end-to-end reload check for one scenic discovery and one public interior visit through the normal interaction handlers.
- Validation: `npm test` passes 23/23; syntax checks and `git diff --check` passed. Playwright proximity-discovered Downtown Vista, saved on page exit, and Continue restored the location and discovery. From the Civic Plaza Hall entrance, real E entered and W/E exited; page exit/reload restored its visited ID and the discovery. Sensitivity 160% survived reload; a synthetic mouse delta of 100 changed yaw by -0.48 rad, matching the 1.6 multiplier. Browser reported 0 errors and 0 warnings. Evidence: `artifacts/playtests/cycle-038-discovery.png`, `artifacts/playtests/cycle-038-settings-sensitivity.png`.
- Limits: The location setup used the debug teleport to stage the scenic spot and entrance; this does not verify a full route from spawn. Currency, owned/last-used vehicles and sparse world changes remain outside the save. T05 still needs performance and same-gameplay comparisons across quality presets and devices. U04 still lacks remappable controls and reduced motion.
- Next: Continue T05 comparisons and the highest-impact world traversal/visual gates; add reduced-motion behavior if it can be implemented without changing gameplay.
- Git: feature checkpoint `dba366eec9e26be4193a7481252ce4d935d8ee7e` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 039 - Reduced decorative motion

- Base SHA: `3160686cdbc627732749b9b855f806dad6d62ffb`.
- Requirements: U03, U04, T01, E01.
- Change: Added a persisted Reduce decorative motion checkbox. When enabled, shader-driven tree wind and ambient bird flight/wing animation stop. Player movement, traffic, objective logic and world coordinates continue unchanged.
- Validation: `npm test` passes 23/23, including strict boolean normalization for the new preference. `node --check src/main.js`, `node --check src/systems/save.mjs`, and `git diff --check` passed. Playwright confirmed the checkbox persists across reload and tree wind time stays at 0; real W input still moved 4.29 m in 0.8 s. Browser reported 0 errors and 0 warnings. Screenshot: `artifacts/playtests/cycle-039-reduced-motion.png`.
- Limits: Rain, water, traffic and landmark motion remain animated; this is a partial reduced-motion treatment. User preference honors the OS setting only after manual selection; automatic `prefers-reduced-motion` detection is open.
- Next: Continue same-world quality comparisons, remappable controls and world traversal/visual gates.
- Git: feature checkpoint `267d0bfb66ef1474a0cc98543e26e06be6496ab2` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 040 - Remappable movement controls

- Base SHA: `fe595801dc013a048e408842f2b82af9965e4ce2`.
- Requirements: U04, T01, E01, E02.
- Change: Added persisted Forward/Back/Left/Right key bindings for letters and arrow keys. Reserved gameplay keys and duplicate bindings are rejected. Keyboard movement hints and touch-button key codes update with the new mapping.
- Validation: `npm test` passes 23/23, including rejection of a reserved action key. `node --check src/main.js`, `node --check src/systems/save.mjs`, and `git diff --check` passed. Playwright bound Forward to I, confirmed the setting and touch code persisted after reload, measured 4.27 m of movement from I and 0 m from the old W binding, and confirmed reserved E did not replace the binding. At a 390x844 viewport, the remapped touch button sent I, moved 3.70 m and released cleanly. Browser reported 0 errors and 0 warnings. Screenshots: `artifacts/playtests/cycle-040-remap-controls.png` and `artifacts/playtests/cycle-040-mobile-touch.png`.
- Limits: Touch input was simulated at a mobile viewport, not exercised on a physical device; non-English keyboard layouts and broader OS reduced-motion behavior remain open. U04 remains partial.
- Next: Continue same-world quality comparisons, automatic OS reduced-motion preference detection, broader reduced-motion coverage and world traversal/visual gates.
- Git: feature checkpoint `430aadf67cc640aa46799ed7a7bce8edc18df05f` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 041 - System reduced-motion preference

- Base SHA: `5be98e1ab89f4064fd4267b632c01a745ed7cfa8`.
- Requirements: U04, T01, E01, E02.
- Change: A fresh settings profile follows `prefers-reduced-motion`, including live OS preference changes. Changing the checkbox records a manual preference that survives reload and is not overridden by later OS changes. The settings panel labels whether the value follows the device or the saved setting. Existing legacy boolean preferences are retained as manual choices.
- Validation: `npm test` passes 23/23, covering automatic defaults and legacy/manual normalization. Syntax checks and `git diff --check` passed. In an isolated Playwright context, emulated OS reduce enabled the setting and held tree wind at zero; switching to no-preference disabled it live. A manual off choice remained off after switching the OS back to reduce and after reload. Browser reported 0 errors and 0 warnings. Screenshot: `artifacts/playtests/cycle-041-system-motion.png`.
- Limits: Other decorative effects beyond the existing trees and birds remain animated; physical touch-device checks remain open. U04 remains partial.
- Next: Extend reduced-motion treatment to rain, water and landmark effects, then continue the open world visual and traversal gates.
- Git: feature checkpoint `21999bee7fd6c89f5aafeec9dd6422f477725e5d` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 042 - Reduced-motion world effects

- Base SHA: `e008a24d3642f4fccf47ad5fceff980a86517e05`.
- Requirements: U04, T01, E01, E02.
- Change: Reduced-motion mode now suppresses rain streaks, water-texture drift, scenic marker ring/beam motion and mission marker pulse. The ferry continues along its route with a steady light; boat wake, player input, traffic and other gameplay remain active. Added development-only effect diagnostics and a weather override to stage the rain case.
- Validation: `npm test` passes 23/23; syntax checks and `git diff --check` passed. Playwright held rainy weather true in an isolated context: reduced mode hid rain, and automatic no-preference showed it. Over a 900 ms sample, reduced mode held wind at 0, both water offsets, the scenic ring rotation and beam height constant; disabling reduced motion advanced water and marker values. Real W input moved 4.24 m during reduced mode. Browser reported 0 errors and 0 warnings. Screenshot: `artifacts/playtests/cycle-042-reduced-motion-world.png`.
- Limits: Active-mission marker animation was not staged through the normal mission flow; ferry, traffic and boat wakes continue moving. U04 remains partial.
- Next: Continue cross-region visual and traversal gates, including same-world quality comparisons and remaining accessibility checks.
- Git: feature checkpoint `3950f434c890d83148789f29b0d176338de3369c` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 043 - Compact landscape HUD spacing

- Base SHA: `79533e8f0a450a1b225ed9a1097da1861cc64712`.
- Requirements: P05, U01, E01, E02.
- Change: Hide the local minimap when the viewport is at most 1000 px wide and 500 px tall, preventing it from colliding with the Pulse HUD in short landscape layouts. Portrait retains the minimap.
- Validation: `npm test` passes 23/23; `node --check src/main.js` and `git diff --check` passed. Playwright observed Pulse/minimap overlap at 844x390 before the change; afterward the map is hidden. With touch emulation enabled, the touch pad and action cluster were visible in separate lower corners and a Forward touch hold moved 3.74 m, releasing cleanly. At 390x844, the map remained visible and the Pulse HUD did not overlap it. Browser reported 0 errors and 0 warnings. Screenshots: `artifacts/playtests/cycle-043-mobile-landscape-before.png`, `artifacts/playtests/cycle-043-mobile-landscape-after.png`, `artifacts/playtests/cycle-043-mobile-portrait-after.png`.
- Limits: Tested through Playwright device emulation rather than a physical phone; other resolutions and HUD states remain open. P05 remains partial.
- Next: Continue world traversal, visual scoring and quality/performance gates.
- Git: feature checkpoint `1fb89b5f2c28c8470c6120a551bbd4457f8d3e26` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 044 - Northern Range slope traversal

- Base SHA: `c4cf847f9fbd753f88890991d75b90b4abe0a923`.
- Requirements: P01, P02, T01, E01, E02.
- Goal: Sample actual on-foot movement and camera behavior on a Northern Range slope.
- Validation: Sampled an 81-point local terrain grid; the steepest neighbor in the sample was 25.5% grade (~14.3°) across 5 m. From (989, 4069), real D input moved 5.76 m downhill while terrain height fell 1.40 m. Real A input climbed 5.85 m uphill while height rose 1.49 m. The third-person camera followed to the new elevation. `npm test` passes 23/23, syntax checks and `git diff --check` passed, and Playwright reported 0 errors and 0 warnings. Screenshot: `artifacts/playtests/cycle-044-northern-slope.png`.
- Observation: This route did not reveal a slope traversal or camera failure. It samples one moderate hillside and does not cover steps, steep faces, walls, collisions, run/jump transitions or vehicle cameras.
- Next: Continue cross-region traversal and visual scoring; return to steeper-slope, steps and wall-intersection checks.
- Git: checkpoint `929bfe38d6c43ff7fd3cb04fae43e7a52a80b7ae` pushed to `origin/master`; `git ls-remote` confirmed the remote head.

## 2026-12-02 / Cycle 045 - Same-world quality preset comparison

- Base SHA: `175f53b7d6006467b7637c4c5b670463ef883b83`.
- Requirements: T02, T05, E01, E02.
- Goal: Compare gameplay continuity and rendering across Low, Medium and High from the same test location and world state.
- Validation: In Chrome 157 at 1280x720, world seed 1313034049, teleported to the same (4, 120) setup point and held real W input for 800 ms per preset. Movement was 4.25 m Low, 4.30 m Medium and 4.20 m High. Each retained 4,963 buildings, 80 traffic vehicles, 180 NPCs and 392 active chunks. Low used pixel ratio 0.85/shadows off; Medium and High were capped at 1.0/shadows on. Renderer snapshots were 1,734 calls/326,185 triangles Low, 1,841/366,381 Medium and 1,890/452,697 High. A 90-frame sample measured Medium median/p95 33.3/33.8 ms and High 33.3/50 ms. The browser exposed ANGLE/NVIDIA GeForce RTX 3080, but the short RAF sample ran around 30 FPS; this is recorded as an observed browser result, not a sustained hardware benchmark or verified performance-target pass. Visual screenshots were reviewed at all three settings. No gameplay divergence observed.
- Evidence: `artifacts/playtests/cycle-045-quality-low.png`, `cycle-045-quality-medium.png`, `cycle-045-quality-high.png`.
- Limits: One point in one browser session; the 30 FPS RAF cadence and short sample make it unsuitable for the required warmed five-minute drive, p99, multi-region or 15-minute soak assessment. T02 remains partial.
- Next: Continue the cross-region route and visual gate; return to T02 with a warmed sustained route and per-frame distribution when the browser harness permits reliable timing.
- Git: checkpoint `ed44af191c3df8a3dce8214dc39774a4a0334de5` pushed to `origin/master`; GitHub search confirmed the published SHA. Direct `git ls-remote` verification remains unavailable through this environment proxy.

## 2026-12-02 / Cycle 046 - Distinct walk, run and sprint movement

- Base SHA: `c7496ea08b3f6fbd17f06386ac9621296dea7065`.
- Requirements: P01, P05, T01, E01, E02.
- Goal: Match on-foot movement to the spec's walk/run/sprint targets while retaining Shift as Run and adding an accessible Sprint action.
- Change: Added tested movement-speed selection for walk (2 m/s), run (4.5 m/s) and sprint (6.5 m/s). On-foot speed now accelerates and decelerates smoothly; Shift continues to run and Ctrl sprints. Added touch SPRINT control, responsive button placement, keyboard hints, and correctly reports actual on-foot velocity in diagnostics.
- Validation: `npm test` passes 24/24, including the new speed-selection unit test; `node --check src/main.js` passed. Playwright real input from (4, 120) held 1.5 s moved 2.86 m walking, 6.39 m running and 9.11 m sprinting; measured in-motion speeds were 2.0, 4.5 and 6.5 m/s. After releasing walk, speed fell to 0.03 m/s in 500 ms. At 390x844 the Run/Sprint touch controls were visible and distinct; holding touch Sprint with W moved 7.36 m in 1.2 s at 6.5 m/s, and pointerup cleared the held state. A 0.9 s uphill sprint from (998, 4069) advanced 5.49 m while gaining 1.40 m at 6.5 m/s. Continuing toward x≈988.9 encountered the Pinewood Campground 48 m footprint collider; the local bounds matched its manifest placement. Browser console had no errors or warnings. `git diff --check` passed. The portrait screenshot was reviewed: both speed controls fit beside the movement pad, though small-screen city HUD remains dense.
- Evidence: `artifacts/playtests/cycle-046-on-foot-sprint-mobile.png`, `artifacts/playtests/cycle-046-sprint-uphill.png`.
- Limits: Touch action used Playwright pointer simulation, not a physical phone. Steps, constrained indoor turns, collision response at sprint speed and full walk/run/sprint/jump/landing animation quality remain untested; P01 and P05 remain partial.
- Next: Test sprint collision on slopes and near walls; continue the open cross-region route and visual gates.
- Git: feature checkpoint `bbbd9ba0be81a3bbf77c9acc3da72de874593b44` and uphill-evidence checkpoint `d5cff94237b006eb87ab131c58715e92da78e7aa` pushed to `origin/master`; GitHub search confirmed the latest SHA.

## 2026-12-02 / Cycle 047 - Normal-spawn cross-region drive attempt

- Base SHA: `4279d39ead7d775dc652a2268a2cdb729cbe0fe1`.
- Requirements: W04, W08, E01, E02.
- Goal: Start at the normal spawn, enter a vehicle, and test a continuous drive toward the opposite side using only gameplay controls.
- Validation: In a fresh browser context on seed 1313034049, entered the default car with E and drove about 0.86 km using real W input, crossing from Palm Avenue into Neon Mile. The straight eastbound line left the road and stopped against a building. After selecting West Cape Fishing Village from the atlas, the route showed 6.2 km and two graph edges; subsequent real steering/reverse inputs avoided the initial obstacle but the car remained off-road and later stopped against a tree. Vehicle condition reached 30%. No teleport or dev setup was used during the route attempt. Screenshot: `artifacts/playtests/cycle-047-route-progress.png`.
- Result and limits: W04 remains partial. The normal-spawn route did not reach the opposite side, and the current atlas route does not provide enough turn-by-turn road guidance for this manual drive. The collision sequence is a real driving obstacle, not evidence of successful road traversal. The first navigation on a clean load briefly failed to fetch `on-foot-movement.mjs`; a subsequent navigation loaded it with HTTP 200 and the playable session continued. This run does not isolate whether the initial transient was app or local-server startup behavior.
- Next: Re-run the route by centering on mapped roads and following the atlas graph junctions; inspect vehicle recovery/collision behavior and the minimap/route presentation. Continue broader visual and terrain seam gates.
- Git: Documentation/evidence checkpoint `5581fb3a1a1d3bde4ed89bd22bcf02e22a3945de` pushed to `origin/master`; GitHub API confirmed the commit.

## 2026-12-02 / Cycle 048 - Live GPS route on the local map

- Base SHA: `92c4d7c5ddd0219cbced1dcb18fdbdbc4e723aee`.
- Requirements: U02, W04, E01, E02.
- Change: The local minimap now draws nearby shared regional-road centerlines and overlays the active route. It recalculates the route from the active player/vehicle position on every map update, including while the atlas is closed. The map header shows the current GPS distance and exposes the destination name as its title.
- Validation: `npm test` passes 24/24; `node --check src/main.js` and `git diff --check` passed. In a fresh Playwright context, selected West Cape Fishing Village through the atlas, closed the atlas, then drove 143 m from the normal spawn with real E/W input. The GPS display changed from 5.4 km to 5.5 km and the route origin/line shifted while the atlas remained closed. Screenshots: `artifacts/playtests/cycle-048-gps-minimap.png`, `artifacts/playtests/cycle-048-gps-minimap-reroute.png`. Browser console: 0 errors, 0 warnings.
- Limits: The sample shows automatic route refresh, not successful travel toward the destination. The underlying graph still lacks complete local-street turn guidance; pan/zoom and broader route acceptance remain open. U02 remains partial and W04 remains partial.
- Next: Use the live minimap route while following streets from the normal spawn; fix any route or vehicle obstacles found. Continue open visual, seam, and traffic acceptance gates.
- Git: Feature/evidence checkpoint `e30cbfa335f9bea9a63364008cf7e855552ced0d` pushed to `origin/master`; GitHub API confirmed the commit.

## 2026-12-02 / Cycle 049 - Road-snapped GPS routing

- Base SHA: `77b38965c05947628b9a07002d0cf7fe09bfe05a`.
- Requirements: U02, W03, W04, T01, E01, E02.
- Change: Rebuilt the route planner around physical road geometry. It now splits road centerlines at intersections (including local streets crossing arterials), snaps origin and destination to the nearest road segments, and uses weighted shortest-path search across the resulting graph. Routes include only the short access connectors plus connected road segments; local same-region streets now participate instead of being discarded.
- Validation: `npm test` passes 25/25. The all-destination route test samples every route segment at 25 m spacing for all 60 destinations and confirms each point lies on the shared road data. A spawn-to-West-Cape sample uses five road edges, measures 5.42 km and has a 16.54 m access connector; its routed centerline samples pass. `node --check src/world/routing.mjs`, `node --check src/main.js` and `git diff --check` passed. Playwright selected West Cape at the normal spawn and displayed the route on the minimap; after a clean reload, the app loaded with no console errors or warnings. Screenshot: `artifacts/playtests/cycle-049-road-snap-route.png`.
- Limits: This verifies the path geometry and display, not a completed real drive. Manual driving around the first downtown turn remains error-prone; mode-specific aircraft/boat guidance and atlas pan/zoom also remain open. W04 and U02 remain partial.
- Next: Follow the displayed road path farther using actual car input; improve junction-level guidance if the line remains ambiguous. Continue the visual, seam, traffic and mission acceptance gates.
- Git: Feature/evidence checkpoint `ba1df8156b18a91d970680db961a86804f2ed640` pushed to `origin/master`; GitHub API confirmed the commit.

## 2026-12-02 / Cycle 050 - Turn-by-turn minimap cue

- Base SHA: `97992e5b9e1cd868b377663cdf45ab7304c5494c`.
- Requirements: U02, P05, T01, E01, E02.
- Change: Added a concise next-step strip below the minimap. The route geometry now yields “join road” with connector distance, the next meaningful left/right turn and distance, “follow road” when no turn remains, or “arrived”. Curved samples under 36 degrees do not create false turn prompts. The cue is announced politely to assistive technology and fits the responsive minimap.
- Validation: `npm test` passes 26/26, including join-road, left/right, straight and arrival cases. `node --check` on `src/main.js` and `src/world/routing.mjs`, and `git diff --check` passed. In a fresh Playwright run, West Cape showed `JOIN ROAD · 17 M`; real A+Shift movement moved 12.6 m, then the cue updated to `JOIN ROAD · 9 M` and `NEXT LEFT · 120 M`. Desktop and 390x844 screenshots were reviewed; the cue fits under the minimap in both. Browser console: 0 errors, 0 warnings. Evidence: `artifacts/playtests/cycle-050-gps-next-step.png`, `artifacts/playtests/cycle-050-gps-next-step-mobile.png`, `artifacts/playtests/cycle-050-gps-next-turn.png`, `artifacts/playtests/cycle-050-gps-next-turn-mobile.png`.
- Limits: This validates instruction generation and a short local movement, not destination arrival or road-turn completion. U02 and W04 remain partial.
- Next: Follow the guided route through the first junction with a vehicle; continue map pan/zoom, transport modes and the other open acceptance gates.
- Git: Feature/evidence checkpoint `972fdb2ecff5fa808a3e73aed1c3725f32c46ca1` pushed to `origin/master`; GitHub API confirmed the commit.

## Cycle 051 — Direct GPS guidance for air and boat travel

- Base SHA: `b7faba32b4fe7485f89d81568c5765ee508a96c3`.
- Requirements: U02, T01, E01, E02.
- Change: Added a direct route planner for transport modes that do not follow road centerlines. Plane and boat mode now show straight-line distance guidance; on-foot and car navigation continue using the road graph and turn instructions.
- Validation: `npm test` passes 27/27; syntax checks for `src/main.js` and `src/world/routing.mjs` and `git diff --check` pass. Browser staged the player at the airfield, entered the plane and selected West Cape. The snapshot reported `mode: plane`, 5.3 km, zero road edges and `FLY DIRECT · 5.3 KM`. The boat was then boarded with E near its dock; the snapshot reported `mode: boat`, 4.6 km, zero road edges and `BOAT DIRECT · 4.6 KM`. Console had 0 errors/warnings. Evidence: `artifacts/playtests/cycle-051-flight-direct-route.png`, `artifacts/playtests/cycle-051-boat-direct-route.png`.
- Limits: The staged checks validate mode switching and route display, not a completed flight/boat trip or destination arrival. U02 remains partial.
- Next: Verify direct guidance in boat mode, exercise the route through real flight movement, then continue the remaining world, transport and acceptance gates.
- Git: Feature/evidence checkpoint `fce11e2d09d5e61e78dac408113fcc76c113f05b` pushed to `origin/master` and confirmed through the GitHub API. This documentation follow-up records that verified SHA.

## Cycle 052 — High altitude clearance for regional flight

- Base SHA: `4bf494145c2b46bbac12d7b97b891b20ddf1aa98`.
- Requirements: W05, T01, E01, E02.
- Change: Replaced the aircraft's 95 m ceiling and 13 m/s climb with a 1,100 m flight ceiling and 22 m/s controlled climb. Extracted altitude stepping into `src/systems/aircraft-flight.mjs` for regression coverage.
- Validation: `npm test` passes 28/28, including a 200 m sample of regional terrain and a >=100 m ceiling clearance assertion. Syntax checks and `git diff --check` pass. In a reloaded browser, real W/Space input took the plane from the runway to 262.8 m altitude while moving 929 m; the GPS distance decreased from 5.4 to 5.0 km, no collision/recovery occurred, and the console had 0 errors/warnings. Evidence: `artifacts/playtests/cycle-052-high-altitude-flight.png`.
- Limits: This confirms climb above the former ceiling and a short regional flight, not the full-map out-and-back or broad terrain/skyline coverage. W05 remains partial.
- Next: Fly across the full envelope and back, inspect mountain clearance and skyline, then continue open road, streaming and stability acceptance routes.
- Git: Feature/evidence checkpoint `7fe1e4d001b22bce9c6ad7ff529d5b7143817775` pushed to `origin/master` and confirmed through the GitHub API. This documentation follow-up records that verified SHA.

## Cycle 053 — Full-map flight out and back

- Base SHA: `65af70316cad5096d17e66cfd6bc97b7ef8eb72d`.
- Requirements: W05, U02, E01, E02.
- Change: No code change. Exercised the aircraft with real keyboard input across the complete north-south world span and returned to the northern boundary; used the Low quality setting to keep the browser responsive during the long route.
- Validation: From `z=-3700`, flew to `z=6300` (10.05 km) and back to `z=-3700` (10.22 km), covering 20.27 km boundary-to-boundary and return. Maximum altitude was about 1,100 m; minimum at the southern edge was 904.9 m. The Northern Range crossing produced no terrain recovery. The console had 0 errors/warnings. Reviewed edge screenshots; the ground and skyline remained rendered without major holes. Evidence: `artifacts/playtests/cycle-053-northern-boundary.png`, `artifacts/playtests/cycle-053-southern-boundary.png`, `artifacts/playtests/cycle-053-north-return.png`.
- Limits: This validates the north-south flight path at the Low quality preset. Other weather/quality combinations and east-west flight remain untested. W05 passes for the required full-map out-and-back route.
- Next: Complete the normal-spawn east-west road drive, then continue terrain seam, vehicle stability and soak checks.
- Git: Evidence checkpoint `a6d61d2f44cfe19e1146f9dd3baa5bfd8258069d` pushed to `origin/master` and confirmed through the GitHub API. This documentation follow-up records the verified SHA.

## Cycle 054 — Heading-aware vehicle GPS guidance

- Base SHA: `a6d61d2f44cfe19e1146f9dd3baa5bfd8258069d`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Vehicle guidance now considers the car's current yaw when choosing how to join the road and align with the first route segment. The initial world-Z conversion and turn-label assumption from this cycle were corrected in Cycle 055 after a clean-spawn browser check.
- Validation: `npm test` passes 29/29; `node --check src/main.js`, `node --check src/world/routing.mjs`, and `git diff --check` pass. A live Playwright run showed a direction-aware `JOIN RIGHT` cue and accepted real D/W input. The car left the road and contacted a building (condition 86%); visual review confirms the drive did not complete and W04 remains partial. Screenshot: `artifacts/playtests/cycle-054-heading-aware-driving.png`.
- Limits: This improves steering cues but does not establish reliable road following or destination arrival. W04 and U02 remain partial.
- Next: Retest from a clean normal-spawn state and complete the cross-map road route; investigate the road-access/obstacle behavior seen in this drive.
- Git: Feature/evidence checkpoint `d7a28022d725bb0a2f7a59f0737267060d1601c4` was pushed to `origin/master` and confirmed through the GitHub API. This documentation follow-up records the verified SHA.

## Cycle 055 — Correct GPS access alignment and intersection cue

- Base SHA: `1687f8a64001bcd8ecdf2626ffe327a144689e02`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Corrected heading conversion for routes stored in reflected world coordinates and car yaw stored in legacy coordinates. Vehicles now keep a join-road cue while still more than 2 m from road access, even when already pointed toward it; near the road, heading alignment uses the first actual road segment rather than the short access connector.
- Validation: `npm test` passes 29/29 with checks for reflected-world heading, left/right alignment, aligned access at 4 m and the road turn immediately after a 1 m connector. Syntax and diff checks pass. A clean normal-spawn browser session showed the car aligned north at yaw -0.041 and `JOIN ROAD · 20 M`; screenshot visually reviewed: `artifacts/playtests/cycle-055-road-access-guidance.png`.
- Limits: This confirms the cue and alignment states, not successful completion of the cross-map drive. W04 and U02 remain partial.
- Next: Continue the real-input route from the clean spawn and verify the road join, intersection turn and opposite-side arrival.
- Git: Feature/evidence checkpoint `7bced90fa59f8d87954eb1bfd7d7a8c3879678ab` was pushed to `origin/master` and confirmed through the GitHub API. This documentation follow-up records the verified SHA.

## Cycle 056 — Preview the turn after joining a road

- Base SHA: `7bced90fa59f8d87954eb1bfd7d7a8c3879678ab`.
- Requirements: U02, W04, T01, E01, E02.
- Change: While the car is more than 2 m from road access, GPS now previews a sharp turn at the road entry in addition to the join direction and distance. For example, the aligned normal-spawn route reports `JOIN ROAD · 20 M · THEN RIGHT`.
- Validation: `npm test` passes 29/29; main/routing syntax checks and `git diff --check` pass. A clean normal-spawn Playwright session selected Starfish Light, aligned the vehicle north with real A+Space input, and rendered the join/turn preview. The screenshot was visually reviewed: `artifacts/playtests/cycle-056-route-turn-preview.png`.
- Limits: A later real-input approach reached the first intersection but did not complete the turn or cross-map route; W04 remains partial. The new preview is verified at the normal spawn and in unit cases for both turn directions.
- Next: Follow the early turn preview with active braking, pass the first road intersection and complete the east-west drive without a developer teleport.
- Git: Feature/evidence checkpoint `7d844b2a4953906d150e9f259d8e45cf0a4115f1` was pushed to `origin/master` and confirmed through the GitHub API. This documentation follow-up records the verified SHA.

## Cycle 057 — Make close road-access prompts immediate

- Base SHA: `05683b93e2534d1075498252e761baf038d5a8a0`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Road-access prompts below 15 m now say `JOIN … NOW` instead of showing a countdown too short to react to. Longer approaches retain the distance and next-turn preview.
- Validation: `npm test` passes 29/29; main/routing syntax checks and `git diff --check` pass. In the normal-spawn real-keyboard run, the car travelled about 0.77 km and route distance fell from 4.3 km to 3.5 km, but missed the first junction and needed a recovery maneuver. A separate atlas/UI check placed the on-foot marker 10 m from road access, selected Starfish Light, and displayed `JOIN ROAD NOW · THEN RIGHT`; screenshot `artifacts/playtests/cycle-057-close-road-access-now.png` was visually reviewed. A 66 m approach still displays `JOIN ROAD · 66 M · THEN LEFT`.
- Limits: W04 and end-to-end U02 remain partial. The real-input run did not complete the turn or reach the opposite side; atlas pan/zoom remains open. The close-cue screenshot is a separate UI validation and does not count toward W04.
- Next: Restart at normal spawn and use the close-range `NOW` cue with braking through the first intersection; continue to opposite-side arrival without a developer teleport.
- Git: Feature checkpoint `30f1552d628c8b425ee7b3915851279c735ec484` and screenshot/acceptance checkpoint `69ae644954cb5f1666703775ac771bdc7fbc52bd` were pushed to `origin/master` and verified through the GitHub API.

## Cycle 058 — Tune low-speed driving control

- Base SHA: `2f2c50e2d008170020fc5a3711f917032219133a`.
- Requirements: U02, W04, T01, E01, E02.
- Change: Increased low-speed steering response and made Space braking decelerate more quickly so the driver can approach local-road turns with finer control.
- Validation: `npm test` passes 29/29; `node --check src/main.js` and `git diff --check` pass. With a single Playwright game tab, the browser ran near 61 FPS. In a normal-spawn real-keyboard route (no developer teleport), the car covered about 0.77 km from spawn and the selected route decreased from 4.3 km to 3.5 km. Braking brought speed down to 1 km/h at a junction, where the HUD displayed `JOIN LEFT NOW · THEN RIGHT`; steering input changed the cue to `JOIN RIGHT NOW · THEN LEFT`, showing the car had not yet completed the road join. Screenshot: `artifacts/playtests/cycle-058-low-speed-turn-guidance.png`.
- Limits: The route remains 3.5 km and the car has not completed the junction or reached the opposite side; W04 and end-to-end U02 remain partial. The one-tab timing explains that earlier multi-tab browser drives were performance-confounded, but does not establish reliable cross-map driving. Atlas pan/zoom remains open.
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
