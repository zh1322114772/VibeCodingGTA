# City redesign: atlas and street-level audit

## Current evidence

The December 3, 2026 atlas comparison confirms the generated square street patches are gone from Palm Heights, Golden Valley, Redstone, San Amaro Airfield and Starfish Key. Those regions now have different contour, field-lane, wash-loop, airport-circulation and shoreline-drive plans. Pinewood, Silver Lake, West Cape and Northern Range also have named local routes. The legacy downtown grid remains intentionally distinct.

The shared road graph now has 128 centerlines totaling 180.2 km. Ten regional hubs generate 3,087 deterministic parcels from street frontage. Regional sidewalks follow the same sampled centerlines in Palm Heights, Redstone, Starfish Key and West Cape; route planning, atlas display and road collision continue to use the shared roads; simulated traffic remains on the Westbrook road graph. This is a structural layout improvement, not evidence of a finished city.

Before/after atlas and ground views are in `artifacts/playtests/cycle-118-city-atlas-before.png`, `cycle-118-city-after-atlas.png`, `cycle-118-city-spawn-before.png`, `cycle-118-city-after-spawn.png`, `cycle-118-golden-valley-walk.png` and `cycle-118-redstone-sidewalks-after.png`. The close views still show boxy buildings and sparse street frontage. The user-requested high-quality GTA-like visual target has not been met.

Cycle 118 also corrected the on-foot lateral basis: at camera yaw 0, a live A hold moved x by -0.0396 m and D moved x by +0.0396 m over 0.9 seconds. Three movement-direction regression tests pass. The Playwright preview produced about 1.28 frames/second in a 1.56 second sample, so movement speed and sustained performance remain open; that automation sample is not a hardware performance result.

The existing `docs/spec/02-world-and-art.md` already requires varied road patterns, detailed human-scale massing, region-specific architecture, grounded roads and street-level visual review. Its acceptance target does not need to be lowered or rewritten.

Cycle 119 adds foundations on level lots, supported commercial awnings, stepped Art Deco/office crowns, and roof silhouette clearance; gabled roofs use a thinner inset deck. Automated tests and the production build pass, but this renderer pass has not been visually reviewed in a browser. Building bodies are still mostly box-massed and the A05 gate remains open.

Cycle 120 classifies paved ribbon widths and reduces the road-to-ground offset. The Golden Valley four-way hub and a point 25 m south were reviewed at 1920×1080, seed 1313034049, medium quality, sunny/noon. The ribbons meet without an obvious visible gap at the sample site, while the four-way pavement union still dominates the center-camera view and road shoulders are abrupt. Evidence: `artifacts/playtests/cycle-120-golden-valley-junction-1920x1080.png`, `cycle-120-golden-valley-road-width-approach-1920x1080.png` and `cycle-120-manifest.json`. No all-region grounding result is claimed.


Cycle 121 added sidewalk streetlights at 48 m spacing with land, junction, road and obstruction filters. Cycle 122 replaced Golden Valley’s straight agricultural lanes with irregular loops and connectors. It also made regional building, landmark and vegetation positions sample the blended terrain height used by player grounding and camera collision.

Cycle 123 replaces Palm Heights’ seven nested contour rings with 24 varied hillside routes. Its atlas now shows a connected network of curved estate roads and short branches rather than a repeated oval pattern. To retain the minimum footprint target while reducing oversized homes, Palm Heights now has 629 parcels with 13–20 m wide and 14–20 m deep footprints; 65.7% are detached houses. The shared graph has 147 road edges and 182.9 km, with 3,080 generated regional parcels.

Day/night and atlas evidence: `artifacts/playtests/cycle-123-palm-heights-atlas-1920x1080.png`, `cycle-123-palm-heights-house-front-day-1920x1080.png`, `cycle-123-palm-heights-house-night-1920x1080.png`, plus Cycle 121/122 evidence in `cycle-123-manifest.json`. The close view verifies street-front windows, a bay window, porch canopy and posts. The atlas is less regular but its center remains visually busy. The house still has simple box-based massing/materials and the entry walk is plain; this pass is not high-quality-art acceptance.

The art specification already calls for varied region-specific roads, detailed massing/facades, grounded landscaping and 1920×1080 day/night review. No target change is needed; A05/A06 remain Partial.

Cycle 124 adds textured regional plaster and roof shingles, raised entry-bed edging, larger shrubs, house trim and gable vents to the Palm Heights frontage. Two day/night screenshots were reviewed at the spec-sized 1920x1080 viewport and committed with a hash manifest. This increases surface and entry detail, but the close view still looks low-poly, the surrounding lawn is mostly empty and the night view has no clear local lamp spill. The visual acceptance target remains unmet; the art spec already names these exact gaps, so its requirement level was not changed.

## Next quality slice

1. Continue the Palm Heights slice by replacing broad box massing with profiled house shells, recessed doors/windows, roof intersections and textured facade materials; verify collision and grade transitions.
2. Finish the street edge with textured/paver paths, curb and driveway transitions, crossings, street trees, signs and furniture while preserving walking and vehicle clearance.
3. Review multiple streets from pedestrian and vehicle height in daylight and at night. Fix visible ground contact, roof/house intersections, repeated facades, empty lots and road-edge gaps before applying the kit elsewhere.
4. Recheck controls and collision with normal keyboard input, and measure sustained frame time in a foreground local browser. Keep A05 Partial until those views meet the visual target.

Do not claim a high-quality city from map counts, a successful build, or one screenshot.
