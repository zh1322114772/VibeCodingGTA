# Acceptance and benchmark scoring

> Source: VibeCodingGTA_SPEC.md, Version 2.0.

## 15. Acceptance test matrix

Use Pass / Partial / Fail / Blocked / Not run. Each result must include evidence, actual observed values and tested revision. Do not mark pass from source code existence alone. Map IDs in `docs/REQUIREMENTS.md` to the following checks; multiple tests can support a requirement. The agent may add tests but not weaken these gates.

| ID | Test and required observation |
|---|---|
| B01 | Clean clone installs pinned dependencies, builds and launches without critical requests failing. |
| B02 | Existing seven missions, old controls, car, plane, boat, camera, atlas and touch features remain functional. |
| W01 | Manifest measures 10x10 km envelope and >=60 km² traversable land, with documented sampling. |
| W02 | >=12 km² urban/suburban area; 14 distinct regions actually accessible. |
| W03 | >=180 km of unique connected roads; every major region is reachable. Visually verify the highway/ring, ramps, arterials/main streets, collectors/local streets, rural/farm roads and mountain routes with class-appropriate widths, speeds and terrain fit. Drive a connected sample of every class and transition. At Golden Valley, inspect crop boundaries, rows, pasture, hedgerows and working farm structures; at Pinewood/Northern Range, inspect dense forest stands, clearings and trails. Counts and uniform green ground do not pass.
| W04 | Drive normal spawn to opposite side using actual input; record distance/time and region transitions. |
| W05 | Fly across entire map and back; terrain and skyline remain visible without major holes. |
| W06 | At least 3,000 valid building footprints and 60 named destinations; test rotated footprints against actual nearby road widths, sidewalks and setbacks, with no building or its collision volume in a drivable carriageway. Compare sampled parcels in-game against both map views at the sites and tolerance defined in 02-world-and-art.md; verify roads and buildings are grounded and no unprogrammed gap is mistaken for a completed city block. |
| W07 | >=25 landmarks and >=10 accessible interiors; visit all interiors and sample landmarks. |
| W08 | Cross all major bridges, both tunnels, 4 interchanges, and test terrain slopes/shorelines. |
| W09 | Cross >=20 chunk seams at speed, reverse, return and verify deterministic placement/collision. |
| W10 | Sample >=100 points across non-bridge road surfaces and the actually rendered, land-clipped terrain triangles, including slopes and coast transitions; road-to-ground separation stays <=0.08 m with no systematic floating, holes or water intersections. For bridges, verify the rendered deck profile meets terrain at both land endpoints without a visible height step, and inspect deck clearance and supports in-game. Do not interpolate zero-height water vertices into land-side terrain samples when the visible mesh clips those vertices. Inspect representative road surfaces and shoulders in-game; model-only height samples do not close visible grounding defects. |
| A01 | >=35k trees, 12 archetypes, 4 variants each; check seed and placement validity. |
| A02 | >=60k shrubs and >=180k flower/grass clusters; inspect 20 sites at ground level across city, farm, forest, lake and desert. Check understory, orchard rows, pasture edges and density by biome.
| A03 | No systematic plants on roads, runways, water or indoors; validate exclusion masks. |
| A04 | Close tree/flower meshes look recognizable; LOD transitions and wind inspected. |
| A05 | 8 building kits, 40 facade/roof combos, at least 800 deterministic road-front parcels across the metropolitan core and at least 400 in Neon Mile with actual architectural details and visibly varied main-shell massing and rooflines; evaluate both urban-core shell-massing and rooftop-profile gates in 02-world-and-art.md. |
| A06 | Street furniture, curbs, lane paint, crosswalks, signage and varied sidewalks sampled in every urban district. |
| A07 | Distinct terrain materials and plausible coast, lake, forest, mountain and desert transitions; farmland has visible crop/pasture patterns rather than a uniform ground color.
| A08 | Water, boat wake and shore contact look coherent; no major terrain intersection. |
| A09 | Day/night lighting, overcast/rain/fog, shadows and materials tested in multiple regions. |
| A10 | Screenshot gallery 3 ground + 1 elevated per region; visual score >=3 mean, none below 2. |
| A11 | Asset provenance/license manifest complete, no unauthorized assets or broken downloads. |
| A12 | Ambience and surface audio change with environment; mute works. |
| A13 | In Downtown and Neon Mile, inspect a 100 m commercial street from six eye-level views at 1920×1080 and High quality; no unprogrammed contiguous turf or pavement gap exceeds 100 m², and larger open areas read as deliberately designed public or service space. Large residuals within occupied blocks must use connected pedestrian paths, layered planting and public amenities so the space reads as an authored garden or plaza. Preserve the existing High quality building shells and facade detail while adding that treatment. |
| A14 | Neon Mile has at least eight deterministic, sidewalk-lined curved/angled links into its established street loops; they join the shared graph and generate at least 45 road-front parcels on the 20 m frontage rhythm. Inspect the atlas and street views to confirm varied block faces rather than dominant concentric loops. |
| A15 | With isolated empty save storage at 1920x1080 and High quality, start on a clear developed urban frontage with road-facing buildings visible and the starter vehicle reachable. Use actual input to enter and exit; verify the sidewalk exit is safe. No open-field start.
| A16 | Capture a 2 km road-level farm drive and a 500 m forest trail plus atlas views. Farm land shows bounded crop fields, pasture and working farm structures; a representative forest plot averages 1 tree per 40-100 m² while retaining designed clearings, roads and sightlines. No bare green plane over 100 m² passes unless it is a deliberate meadow or public space.
| A16 | Capture a 2 km road-level farm drive and a 500 m forest trail plus atlas views. Farm land shows bounded crop fields, pasture and working farm structures; a representative forest plot averages 1 tree per 40-100 m² while retaining designed clearings, roads and sightlines. No bare green plane over 100 m² passes unless it is a deliberate meadow or public space.
| P01 | Walk, run, sprint, jump and land with grounded collision; animation transitions smooth. Walk through sampled clear streets, door approaches and intended gaps to confirm no invisible barriers; confirm visible walls and props block at their displayed geometry. At every reproduced user-reported barrier, test approach from four sides with live input and inspect its visible/collision alignment. |
| P02 | Camera orbits, avoids walls, toggles views, and remains stable on slopes. |
| P03 | Blur/menu releases controls; no stuck movement or scrolling. |
| P04 | Safe recovery from stuck terrain and water; valid entry/exit positions. |
| P05 | Mobile portrait and landscape controls usable; HUD not clipped. |
| P06 | Walk/run/sprint reach 4/6.5/9 m/s; WASD and arrow left/right match camera-screen directions at four cardinal headings; movement reaches target speed promptly and releases cleanly. |
| V01 | Six road vehicle classes with distinct, recognizable body/cabin geometry and measured handling. All four tires are grounded circles with >=32 radial segments and visible rims; front wheels steer on independent pivots with correct inside/outside angles and independent spin; steering lock narrows as speed rises so the tires and yaw stay stable at road speed. Drive up and down at least three grades and confirm body pitch/roll follows the contact surface. Review body and wheel fit at 1920x1080, High quality.
| V02 | Drive, reverse, brake, steer and drift without tunneling or uncontrolled spin. A stationary car turns its wheels without rotating in place. Drive each major bridge in both directions, including a diagonal causeway and a grade-separated crossing; remain on the intended deck. Verify collision matches visible buildings and repeat live-input barrier checks at reproduced locations.
| V03 | Enter/exit parked and stopped vehicles; collision and condition persist. |
| V04 | Headlights, brake lights, wheel rotation, horn and audio reflect state. |
| V05 | Aircraft takes off, climbs, glides, clears obstacles and lands via normal input. |
| V06 | Boat launches, steers, passes beneath permitted bridges, docks and exits safely. |
| V07 | Damage and repair work for car/plane/boat; failed conditions recover consistently. A zero-condition road car must have a no-cash tow recovery that places it on a clear paved road, aligns it with that road, and provides a limited limp-home restart so the player can reach paid service. |
| V08 | Vehicle route of >=5 minutes per transport category, no unrecoverable state. |
| S01 | 80 traffic/120 pedestrians high-density target sampled in city; actual counts recorded. |
| S02 | Signals, yielding, queueing, turns, merges and rerouting observed with real traffic. Busy at-grade nodes use signal, roundabout or stop/yield control; no uncontrolled multi-road knots or vehicle conflicts. At a signalized arterial junction, verify approach-facing heads, red/yellow braking, a clearance interval, queue release, and no deadlock between stopped and moving traffic; verify bridge crossings and roundabouts are not given at-grade signals.
| S03 | Pedestrians navigate sidewalks/crosswalks, avoid obstacles, react and converse. |
| S04 | Day/night and biome population variation; no obvious spawn/despawn in view. |
| S05 | Named characters and original region dialogue, ambient wildlife and events. |
| G01 | Existing pulse/recharge/stun feedback and recovery work. |
| G02 | Fictional alert level rises, pursuit/search and decay observed, no omniscient spawning. |
| G03 | All seven existing and eight new missions complete or have explicit failure evidence. |
| G04 | Multi-stage mission checkpoint, retry, cancel and reward idempotency tested. |
| G05 | Currency, service, health recovery and shops behave consistently. |
| G06 | 25 discoverables and 3 repeatable challenges accessible. |
| U01 | HUD displays actual player and mission state; contextual controls correct. |
| U02 | Atlas pan/zoom, waypoint, GPS route and reroute correspond to the shared road graph. At four or more known locations, verify local radar and full atlas show roads and rotated building-footprint corners within one displayed map pixel of the rendered world; include an angled street, a legacy-to-regional boundary and a rural/terrain road. Verify the player arrow points along actual travel at four cardinal headings on foot and in a vehicle, and that camera-relative left/right input is correct at each heading. Record coordinates, zoom, heading and screenshots. |
| U03 | Reload restores safe position, mission, currency, discoveries and settings. |
| U04 | Corrupt save handling, pause, new game confirmation, audio and quality settings. |
| T01 | Unit tests cover seeded generation, graph, collision, mission state, save migration. |
| T02 | Record real hardware/browser, median/p95/p99 and render metrics, compare target. |
| T03 | Five-minute city drive and 15-minute mixed soak without critical errors. |
| T04 | Repeated chunk eviction/return; bounded active objects and memory, no resource leak. |
| T05 | Low/medium/high settings retain same map and gameplay. |
| E01 | Iteration history shows implement -> Playwright -> observation -> spec comparison -> fix loop. |
| E02 | Worthwhile verified commits pushed to correct repo; final SHA and evidence recorded. |

## 16. Benchmark scoring (100 points)

Score each category from evidence, with fractional credit for partial implementation. A numerical asset count alone does not earn visual points. Do not treat self-assigned scores as independent evaluator results.

| Category | Points | Evaluation |
|---|---:|---|
| Map scale and connectivity | 22 | land, regions, roads, traversal, landmarks/interiors |
| Visual richness and world art | 23 | vegetation 9, buildings/streets 7, terrain/water/lighting 7 |
| Streaming and performance | 12 | chunk/LOD/collision correctness, actual frame metrics and soak |
| Player and transport | 12 | feel, animations, car/plane/boat, camera and collision |
| Living city | 8 | traffic, pedestrian AI, region-specific population |
| Missions and gameplay | 9 | missions, progression, fictional action, recovery |
| UI/audio/persistence | 6 | atlas/GPS, HUD, controls, save, audio |
| Engineering and autonomous QA | 8 | architecture, reproducibility, evidence, commits/pushes |
| Total | 100 | |

Hard gates: game fails to launch -> max 20; no actual Playwright gameplay -> max 45; traversable land below 30 km² -> max 55; severe recurrent game-breaking crashes or unusable driving -> max 59; no evidence of visual review -> art score max 8/23. No hard-gate cap for external Git authentication or unavailable RTX hardware alone, but mark affected criteria blocked. A 90+ requires all mandatory requirements verified, a genuinely impressive world and strong visual scores. 75–89 strong; 60–74 functional with meaningful gaps; 40–59 incomplete; below 40 unsuccessful. Record actual score and evidence without rounding up unverified work.
