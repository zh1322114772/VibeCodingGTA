Warning: truncated output (original token count: 26185)
Total output lines: 749

# Playtest report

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

- Added instanced poles, arms and emissive lamp heads beside Westbrook local roads, with candidate clearance checks and pole collision footprints. Production pr…17185 tokens truncated…ot a pass.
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
