# City redesign: atlas and street-level audit

## Current evidence

Cycle 136 adds six deterministic stepped roof profiles across Downtown and Neon Mile. Crowns fit the existing building silhouette allowance and use chunk-owned instanced architecture details. The data gate passes at 68.9% of eligible Downtown roofs and 71.7% of eligible Neon Mile roofs. The street-level review does not show the new steps strongly enough to count as visual acceptance; the broader city still has repetitive boxy massing, and A05 remains Partial.

The December 3, 2026 atlas comparison confirms the generated square street patches are gone from Palm Heights, Golden Valley, Redstone, San Amaro Airfield and Starfish Key. Those regions now have different contour, field-lane, wash-loop, airport-circulation and shoreline-drive plans. Pinewood, Silver Lake, West Cape and Northern Range also have named local routes. The legacy downtown grid remains intentionally distinct.

The shared road graph has 196 edges totaling 212.4 km. Ten regional hubs generate 3,768 deterministic parcels, including 638 across Downtown, Neon Mile and Port Azure. Regional sidewalks follow sampled centerlines; route planning, atlas display and road collision use the shared roads; simulated traffic remains on the Westbrook road graph. This is a structural layout improvement, not evidence of a finished city.

Before/after atlas and ground views are in `artifacts/playtests/cycle-118-city-atlas-before.png`, `cycle-118-city-after-atlas.png`, `cycle-118-city-spawn-before.png`, `cycle-118-city-after-spawn.png`, `cycle-118-golden-valley-walk.png` and `cycle-118-redstone-sidewalks-after.png`. Cycle 131 tightens Neon Mile frontage; Cycle 132 adds readable shop signs; Cycle 133 plants and makes those entrance beds collidable. The close views still show repeated upper-floor facades, boxy massing and sparse street furniture. The user-requested high-quality GTA-like visual target has not been met.

Cycle 118 also corrected the on-foot lateral basis: at camera yaw 0, a live A hold moved x by -0.0396 m and D moved x by +0.0396 m over 0.9 seconds. Three movement-direction regression tests pass. The Playwright preview produced about 1.28 frames/second in a 1.56 second sample, so movement speed and sustained performance remain open; that automation sample is not a hardware performance result.

The existing `docs/spec/02-world-and-art.md` requires varied road patterns, detailed human-scale massing, region-specific architecture, grounded roads and street-level visual review. Cycles 131–133 add measurable frontage-spacing, sign-identity and planting gates while keeping the broader art target unchanged.

Cycle 119 adds foundations on level lots, supported commercial awnings, stepped Art Deco/office crowns, and roof silhouette clearance; gabled roofs use a thinner inset deck. Automated tests and the production build pass, but this renderer pass has not been visually reviewed in a browser. Building bodies are still mostly box-massed and the A05 gate remains open.

Cycle 120 classifies paved ribbon widths and reduces the road-to-ground offset. The Golden Valley four-way hub and a point 25 m south were reviewed at 1920×1080, seed 1313034049, medium quality, sunny/noon. The ribbons meet without an obvious visible gap at the sample site, while the four-way pavement union still dominates the center-camera view and road shoulders are abrupt. Evidence: `artifacts/playtests/cycle-120-golden-valley-junction-1920x1080.png`, `cycle-120-golden-valley-road-width-approach-1920x1080.png` and `cycle-120-manifest.json`. No all-region grounding result is claimed.


Cycle 121 added sidewalk streetlights at 48 m spacing with land, junction, road and obstruction filters. Cycle 122 replaced Golden Valley’s straight agricultural lanes with irregular loops and connectors. It also made regional building, landmark and vegetation positions sample the blended terrain height used by player grounding and camera collision.

Cycle 123 replaces Palm Heights’ seven nested contour rings with 24 varied hillside routes. Its atlas now shows a connected network of curved estate roads and short branches rather than a repeated oval pattern. To retain the minimum footprint target while reducing oversized homes, Palm Heights now has 629 parcels with 13–20 m wide and 14–20 m deep footprints; 65.7% are detached houses. The shared graph has 147 road edges and 182.9 km, with 3,080 generated regional parcels.

Day/night and atlas evidence: `artifacts/playtests/cycle-123-palm-heights-atlas-1920x1080.png`, `cycle-123-palm-heights-house-front-day-1920x1080.png`, `cycle-123-palm-heights-house-night-1920x1080.png`, plus Cycle 121/122 evidence in `cycle-123-manifest.json`. The close view verifies street-front windows, a bay window, porch canopy and posts. The atlas is less regular but its center remains visually busy. The house still has simple box-based massing/materials and the entry walk is plain; this pass is not high-quality-art acceptance.

The art specification already calls for varied region-specific roads, detailed massing/facades, grounded landscaping and 1920×1080 day/night review. No target change is needed; A05/A06 remain Partial.

Cycle 124 adds textured regional plaster and roof shingles, raised entry-bed edging, larger shrubs, house trim and gable vents to the Palm Heights frontage. Two day/night screenshots were reviewed at the spec-sized 1920x1080 viewport and committed with a hash manifest. This increases surface and entry detail, but the close view still looks low-poly, the surrounding lawn is mostly empty and the night view has no clear local lamp spill. The visual acceptance target remains unmet; the art spec already names these exact gaps, so its requirement level was not changed.

Cycle 125 reviewed the regional atlas plus Palm Heights and Downtown street views at 1920×1080. The atlas keeps distinct patterns: winding Palm Heights streets, Golden Valley farm loops, Westbrook cul-de-sacs and the Redstone desert spiral; the downtown grid is intentional. Added 5,424 deterministic roadside trees at varied 17–21 m spacing, moved their planting strip beyond the sidewalk, added small instanced mulch and stone tree pits, softened the flowering-tree palette and enabled shadows for nearby high-detail trees. Regional ground now has finer color/bump variation, asphalt texture and concrete sidewalk slabs with world-planar UVs. Evidence in `artifacts/playtests/cycle-125-manifest.json` includes the atlas, matched before/after Palm Heights views and a Downtown sample. `npm test`, `npm run build`, syntax checks and `git diff --check` pass; a fresh browser review had no console errors or warnings.

The atlas patterns and street edge improved, but the street capture still shows broad open lawns and simple box-massed homes. The night pass and more varied block-level facade/landscape density remain open, so A05/A06 are still Partial. The existing specification already requires detailed region-specific massing, grounded landscaping, street furniture and day/night review; no requirement change was needed.

Cycle 126 begins the building-shell slice with a reusable extruded facade body that has softly profiled edges instead of sharp box geometry. The matched Downtown capture is in `artifacts/playtests/cycle-126-manifest.json`; build, tests and browser console checks pass. The change is subtle at street distance, and the sampled buildings still read as box masses. A06 remains Partial; region-specific silhouette changes, facade depth and stronger yard dressing remain necessary.

Cycle 127 reduces Palm Heights' residential setback from 28 m to 22 m, derives the entry walk length from each parcel's road frontage, and adds a low planted frontage with a clear center opening to detached-house entries. Side-yard planting remains behind the house line. Roof pitches now vary across three slopes, selected homes gain chimneys, and upper windows on stepped houses align with the recessed upper wall instead of the lower porch face. The updated density gate in `docs/spec/02-world-and-art.md` requires a 100 m player-height residential review and frontage detail on 70% of planned urban/suburban lots. The atlas still shows curved and looped regional streets; the central downtown grid remains intentional.

Evidence: `artifacts/playtests/cycle-127-manifest.json` includes the 1920×1080 Palm Heights capture and the Cycle 125 atlas reference. `npm test`, `npm run build`, syntax checks and `git diff --check` pass; the browser review had no console errors or warnings and closed all Playwright tabs. The capture still shows stylized low-poly houses, broad lawn, and simple wall surfaces. This is a frontage and massing slice, not a high-quality-art pass; A05/A06 remain Partial and the visual gate stays open.

## Cycle 128 — residential finish variation and map review

Detached houses now receive deterministic clapboard, plaster, or brick wall materials from their parcel palette. The selected material is shared by each house shell, front wing, and gables so stepped homes do not switch finish between masses. Before/after Palm Heights views and a fresh regional atlas capture are recorded in `artifacts/playtests/cycle-128-manifest.json`.

The atlas confirms that outer districts have different route patterns; the Downtown grid remains intentional. Street review shows the wall finishes are more varied, but homes still read as simple low-poly masses and the foreground still has repeated faceted shrubs and broad turf. The requested high-quality city target remains unmet; A05/A06 are Partial and the visual gate stays open. The spec already contains the no-repeated-grid, detailed-street, and visual-review requirements, so its targets were not lowered or changed.

`npm test`, `npm run build`, syntax checks, and `git diff --check` pass. Browser console errors/warnings were zero; the reviewed medium-quality frame showed 1,740 draw calls and 1,121,340 triangles. No sustained FPS or hardware result was measured. Playwright closed all tabs after review.

## Next quality slice

1. Replace the remaining repeated house silhouettes with distinct regional kits and deeper facade geometry; verify collision, roof edges and grade transitions.
2. Connect entry walks cleanly to sidewalks and curbs; replace repeated shrub blobs with varied garden beds, fences, driveways and street furniture while preserving walking and vehicle clearance.
3. Review multiple streets from pedestrian and vehicle height in daylight and at night. Fix ground contact, roof intersections, empty lots and road-edge gaps before applying the kit elsewhere.
4. Recheck controls and collision with normal keyboard input, and measure sustained frame time in a foreground local browser. Keep A05/A06 Partial until those views meet the visual target.

Do not claim a high-quality city from map counts, a successful build, or one screenshot.

## Cycle 129 — metropolitan street network and missing ground

Replaced the central city's hard-coded square streets, blocks, and fixed building rows with the shared authored road graph. Downtown now connects its civic core, market, museum, garden, and waterfront blocks through 23 mixed-grain streets; Neon Mile has 15 entertainment-district streets; Port Azure has 11 service and terminal roads. These districts generate 588 deterministic road-front parcels, and the city's atlas, radar, GPS, crossings, collisions, traffic, sidewalk furniture, and parcels use the shared centerlines. Added 12 city traffic vehicles and architectural facade courses and pilasters to office, apartment, commercial, and Art Deco kits. The regional atlas now shows three connected but distinct urban networks.

Street review found that the terrain system still excluded the entire legacy city bounds, including areas outside the actual grass ground plane. That left Neon Mile roads and building lots over the water sheet. Terrain exclusion now matches the rendered legacy ground footprint, so surrounding land is generated and supports those streets. A regression check covers the Neon Mile point at world coordinate (1770, 1800); the matched street captures show the water-through-ground issue before and after the change.

Evidence: `artifacts/playtests/cycle129/manifest.json` includes the 1920×1080 atlas, Downtown, and Neon Mile before/after ground captures with coordinates, seed, settings, and SHA-256 hashes. The atlas no longer shows the old uniform road grid. Its Downtown and Neon Mile networks still read as compact, loop-heavy districts, and the Downtown street-level frame has large empty foreground blocks; building facades also remain visibly low-poly. The high-quality city gate is therefore still unmet, and A05/A06 remain Partial.

`npm test` passes 51 world-grid checks plus the remaining road, control, gameplay, collision, and traffic suites. `npm run build`, `node --check src/main.js`, and `git diff --check` pass. The 1920×1080 medium-quality browser review logged no console errors or warnings; no sustained frame-time result was measured. The spec's art targets remain unchanged; this cycle adds the ground-support regression criterion to prevent the city from regressing to floating or water-covered streets.

Verified checkpoint `c2ba0d1` was pushed successfully to `origin/master` without rewriting remote history.

## Cycle 135 — dimensional windows interrupt the urban facade grid

The regional atlas review shows that Downtown and Neon Mile already use district-specific curved streets, loops and connectors; the road graph is not a single square grid. The closer city view shows why the block still reads as repetitive: suitable mid-rise commercial, office-tower and apartment buildings reuse flat square windows and broad wall surfaces.

Across 400 suitable Downtown and Neon Mile parcels, 6,027 of 30,000 deterministic upper-floor window slots now use projecting bay shells with deeper caps and sills (20.09%). Flush windows remain between bays, and ground-floor shop openings stay flat. Chunk-owned instancing keeps the extra depth details with the streamed building. The high-quality street capture shows the bays among existing balconies, signs and planting. The broader block still has boxy silhouettes and repeated wall stretches, so A05/A06 remain Partial. Evidence and the new 5.1.1 window-depth gate are in `artifacts/playtests/cycle135/manifest.json`.

## Cycle 134 — balcony depth on Neon Mile commercial fronts

Neon Mile's eligible Art Deco and mid-rise commercial parcels now add balconies on 119 of 168 fronts. Each frontage gets one or two deterministic layouts selected from its stable parcel ID; 186 balconies total use chunk-owned instanced decks and rails. Each includes a pair of tinted sliding-door panes and a pale frame aligned behind the railing. The new 5.1.1 gate requires this physical detail on at least 40% of eligible fronts and does not count a rail without its access door.

The high-quality 1920×1080 capture shows the balcony and framed glazing. It also makes the remaining issue clear: the block still has repeated square windows, flat wall stretches and boxy massing. This is one facade-detail family, not a finished city or pass for the visual-quality gate; A05/A06 remain Partial. Tests, build and browser evidence are in `artifacts/playtests/cycle134/manifest.json`.

## Cycle 133 — planted commercial storefront approaches

The 168 Neon Mile Art Deco and mid-rise commercial fronts receive paired low planters beside their entry paths: 336 raised beds, 1,008 shrub clumps and 672 flowers. Four deterministic palettes vary the stone, foliage and flowers. The beds and plantings use instanced meshes with the active building chunk. Each planter also has an oriented collision volume registered in the nearby building bounds; a 1.4 m clear center route and 0.6 m sidewalk approach remain open.

The high-quality street capture shows both the ORCHID CLUB sign and the planted frontage. The view still shows repeated upper-floor windows, basic box massing and a sparse block. This is one public-space detail family, not visual acceptance for a whole district. The new 5.1.1 planting gate sets paired beds on at least 80% of reviewed commercial entrances, with safe route clearances and collidable props. Tests/build/browser evidence is in `artifacts/playtests/cycle133/manifest.json`; A05/A06 remain Partial.

## Cycle 132 — visible shop identities in Neon Mile

Neon Mile's 168 Art Deco and mid-rise commercial parcels now receive deterministic shop signs drawn from 32 original names. A shared canvas atlas keeps sign texture cost bounded; per-chunk geometry and sign backing boxes stream with the corresponding buildings. The reviewed street view makes the `ORCHID CLUB` sign readable above the entrance. Repeated upper-floor window patterns, placeholder box massing, empty grass strips and sparse street furniture are still visible, so the signage pass is one local detail family rather than a finished neighborhood.

The spec now requires at least 90% of eligible Neon Mile commercial fronts in a reviewed slice to show a readable, original sign above the entrance. Cycle 132 passes with 168 of 168 eligible fronts signed and 32 available labels. Test/build/browser evidence is in `artifacts/playtests/cycle132/manifest.json`. A05 remains Partial.

## Cycle 131 — denser Neon Mile frontage and walkable storefront access

Neon Mile street-front parcels now use 36 m frontage intervals instead of 46 m, wider commercial footprints, and road-class-aware placement. Facade distance is measured from the road centerline using the source road width, the 2.15 m sidewalk and actual parcel depth. All 274 generated Neon Mile parcels leave a 3.2 m gap from sidewalk outer edge to facade and receive paving from entrance to sidewalk. Seven candidates without a road-clear entry path were omitted. Rotated rectangle checks prevent buildings overlapping as footprints fill more of each block.

The live sidewalk review also exposed that renderer collision bounds used the rotated parcel's axis-aligned envelope, blocking the player and camera beside diagonal storefront walls. Generated buildings now collide on their visible rotated footprints; pedestrian spawn clearance uses the same shape. An actual W hold moved 1.57 m toward the entrance in 0.6 s after the fix. The regional atlas retains a compact Downtown commercial grid amid mixed urban, coastal, rural and terrain-driven road plans. The storefront view still shows simple massing and limited sidewalk dressing, so A05/A06 remain Partial.

Evidence: `artifacts/playtests/cycle131/neon-mile-storefront-after-1920x1080.png` and `regional-atlas-after-1920x1080.png`; the manifest records seed, viewport, conditions, positions, counts and hashes. The added 5.1.1 frontage gate requires at least 250 deterministic Neon Mile parcels and a facade no more than 6 m behind the sidewalk edge on at least 70% of ordinary frontages, with clear paved entries and intentional public spaces for larger gaps. All 274 current parcels meet the distance limit. `npm test` passes 109 cases, the production build and syntax/diff checks pass, the browser console has 0 errors/warnings and Playwright closes with no tabs. The Vite bundle-size advisory remains. Automatic GitHub push verification is recorded in the Iteration Log after publication.

## Cycle 130 — textured Art Deco frontage

Generated Neon Mile Art Deco parcels now use the existing facade image with UV scale tied to eight-metre facade bays and twelve-metre floor groupings. A dedicated panel is placed on each wall; generic window meshes are skipped on the same faces. The entrance awning is limited to six metres (or 36% of a narrower facade) instead of spanning most of an Art Deco frontage.

The reviewed 1920×1080 high-quality sidewalk capture shows the tiled Art Deco facade, door and awning at local (958, -590), seed 1313034049, sunny/noon. Road and sidewalk meet the ground at this sample. The view still exposes large open turf areas and simple untextured box buildings around the improved frontage. This is a material-detail slice, not a finished city: A05/A06 remain Partial and the high-quality art gate remains open. Sections 5.1.1 and 6.2–6.4 of the existing spec already set this bar, so no requirements were lowered or changed. Verified code/evidence checkpoint `3a6defe510591703b5b93ba2a838938e53378f29` was pushed to `origin/master` and confirmed with `git ls-remote`.
