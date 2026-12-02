# Acceptance requirement traceability

Statuses describe evidence from the current workspace, not source-code intent. The baseline cycle used `master` at `06e94e3` plus uncommitted edits documented in `PROGRESS.md`. `Not run` means no acceptance claim is made.

| ID | Status | Evidence / remaining work |
|---|---|---|
| B01 | Partial | Local Python HTTP server launched the app and critical modules loaded; fresh clone, pinned install, production build and dependency-free runtime not checked. |
| B02 | Partial | Real keyboard movement and atlas toggle observed. Missions, vehicle transitions, aircraft, boat and touch features not replayed in this cycle. |
| W01 | Partial | Manifest and movement clamps span 10 x 10 km; a 100 m point sample reports 85.78 km² land. Cycle 016 clips streamed terrain triangles at water and legacy-core boundaries, addressing gaps caused by dropping an entire 50 m cell; fresh browser loads at three edge sites and real W movement passed. Continuous traversal and the exact legacy-core shoreline transition remain unverified. |
| W02 | Partial | Fourteen named regions and walkable entries are in the model. Five settlement zones sample to 17.98375 km² of land at 25 m resolution; a conservative 4.5 m half-width road allowance is 0.1275 km², leaving 17.85625 km² non-road land. The >=12 km² model area clears the target, but continuous gameplay access across all 14 regions has not been demonstrated. |
| W03 | Pass (world model) | 105 unique connected centerlines measure 214.3 km. Graph reachability covers all 14 regions; 88 generated local roads are sampled on land and meet the shared grid at their region hub. Atlas screenshot and 7/7 model tests document this revision; full driving remains W04. |
| W04 | Not run | West Cape was reached through dev-only setup and real W input; a continuous spawn-to-opposite-side drive remains untested. |
| W05 | Not run | Macro terrain and world bounds are integrated; full-map flight has not been run. |
| W06 | Pass (world model) | Seeded parcels create 4,871 non-overlapping regional building footprints across five hubs, plus 67 retained legacy bounds (4,938 total), with deterministic IDs and tests for parcel/road/water/legacy-core exclusions. Sixty unique named destination points cover all 14 regions, lie on the shared traversable road graph and appear in the atlas. Landmark-scale quality remains W07/A05 rather than a W06 count gate. |
| W07 | Partial | Exactly 25 named, region-spanning landmarks now have unique styles, deterministic land placements, tested road/parcel clearance, chunk streaming and collision bounds. Ten named public interior spaces now have bounded walkable rooms, door entry/exit, persistent visit IDs and distinct signs, rugs, lighting and plants. Playwright setup plus real E/W input entered, walked to the exit and left all 10; representative close-up samples of all 25 landmarks remain. |
| W08 | Partial | Cycle 028 adds an east-edge terrain crossing: real D input moved from x=800 to x=811.41 with ground height rising from 0 to 0.001 m; no fall occurred. Broader bridge, tunnel, interchange, slope and shoreline routes remain unaudited. Evidence: `artifacts/playtests/cycle-028-east-before.png`, `artifacts/playtests/cycle-028-east-after.png`. |
| W09 | Partial | Terrain chunks activate/evict around the player. A real W hold crossed one 250 m row; setup teleports between regions evicted/loaded terrain and repeated cycles stayed around 455–528 renderer geometries. The >=20 seam high-speed/reverse/return stress route is not run. |
| A01 | Pass (placement model) | Seeded dataset contains exactly 35,000 trees, 12 named archetypes and all four variants per archetype. Tests compare repeated generation, check alternate-seed variation, and audit land, roads, parcels, legacy core and 12 m spacing. Visual archetype quality remains A04. |
| A02 | Partial | Seeded data contains 60,000 shrubs and 180,000 flower clusters across eight named shrub and eight flower archetypes. Placement tests check land, roads, parcels and legacy-core exclusions. Cycle 015 staged 20 ground-level sites across all 14 regions plus six contrasting extras; initial review found repetitive oversized shrub spheres, now replaced with a compact five-lobe instanced silhouette. Full density scoring and shrub archetype-specific forms remain. |
| A03 | Partial | Tree, shrub and flower placements exclude water, road corridors, the original city core and building parcels. Dedicated runway, interior and mission-zone masks are not implemented or audited. |
| A04 | Partial | Cycles 007–009 added 12 species-specific silhouettes; Cycle 014 adds full, simplified mid and crossed-billboard far LOD meshes with 100 m transition overlaps. A world-position/time shader bends only vertices above the trunk region. Cycle 015 staged 20 sites and confirmed all three LOD levels active; Cycle 027 adds downward branch tips and hanging leaves to the high-detail Pinewood willow. Fresh Pinewood after-view showed 12 high-detail chunks. The close silhouette remains low-poly; other species, flowers, LOD transitions and grounding still need visual scoring. |
| A05 | Partial | Eight regional kits now generate with distinct height ranges and batched accents: office tower, mid-rise commercial, Art Deco, detached house, apartment, industrial, rural and resort. House/rural roofs use pitched forms; apartment/resort kits add balcony rails; commercial parcels add awnings/sign bands; office/art-deco receive crown/fins; industrial parcels add loading doors/HVAC. Together with 20 facade and 40 facade/roof data variants, all eight kit families staged in Playwright across the hubs. Foundations, richer architectural profiles, full combination art review, landmark close-ups, night window glow and wider street dressing remain. |
| A06 | Partial | Streets and some crossings/signals exist; every-district detail gate not sampled. |
| A07 | Partial | Macro coast/lake/mountain landforms and region color zones render. Cycles 016–019 clip terrain to legacy boundaries and repair west/north transitions; Cycle 028 doubles expanded terrain resolution from 50 m to 25 m, aligns its surface offset to the legacy ground plane, blends terrain color for 240 m near the core, and refines boundary clipping. East-edge walking is stable, but a thin material line remains visible; other boundaries and remote relief need review. Ground-detail texture and coastal color bands exist; daytime detail, shore foam and the transition gallery remain open. Evidence: `artifacts/playtests/cycle-028-east-after.png`. |
| A08 | Partial | Cycles 021–022 stage West Cape with a continuous textured, animated ocean and sand/coastal transition; Cycle 028 renders the coast on a 25 m terrain grid. The shore remains visibly angular, foam and wakes over expanded water were not assessed, and east coast/island/lake margins remain untested. Evidence: `artifacts/playtests/cycle-028-west-coast-25m.png`. |
| A09 | Not run | Day, night, rain and fog gates not sampled. |
| A10 | Not run | No per-region screenshot gallery or scoring pass. |
| A11 | Partial | Existing textures appear project-local; no complete provenance/license manifest existed before this cycle. |
| A12 | Not run | Ambient/surface audio and mute not tested. |
| P01 | Partial | On-foot walk input moved the player; jump, landing and animation gates not tested. |
| P02 | Partial | Cycles 025–026 add terrain clearance and nearby building-bound clipping to the third-person camera arm. On one approximately 27-degree Northern Range slope, the ray retained 0.430 m clearance against a 0.42 m target; at Civic Plaza, a wall-directed orbit shortened the arm from 8.4 m to 6.13 m. Cycle 028 verified the V toggle in both directions. More slopes/wall types/orbit angles and interior/vehicle regressions remain. Evidence: `artifacts/playtests/cycle-025-slope-after.png`, `artifacts/playtests/cycle-026-camera-wall.png`. |
| P03 | Not run | Blur, pause and stuck-key behavior not tested. |
| P04 | Partial | Interior entry and exit points were checked across all 10 rooms; stuck-terrain recovery and water escape remain untested. |
| P05 | Not run | Touch/mobile gate not tested in this cycle. |
| V01 | Fail (baseline) | Snapshot has one player car, one prop plane and one boat system; six road vehicle classes are absent. |
| V02 | Not run | Handling acceptance route not tested. |
| V03 | Not run | Entry/exit and persistence not tested in this cycle. |
| V04 | Not run | Lights, wheels, horn and audio not tested. |
| V05 | Not run | Takeoff/flight/landing not tested in this cycle. |
| V06 | Not run | Boat route/dock acceptance not tested in this cycle. |
| V07 | Not run | All vehicle damage/repair cases not tested. |
| V08 | Not run | Five-minute routes by transport type not run. |
| S01 | Partial | Cycles 023–024 reach 80 vehicles and 180 pedestrians (60 full actors plus 120 instanced walkers). One forward-view screenshot shows two walkers; the 20-site density score is open, density distribution is still limited, and high/medium presets are absent. |
| S02 | Partial | Cycle 023 adds same-lane headway braking and proxy cars reuse signal/yield checks; a 5-second sample recorded one stopped vehicle and 9.53 m minimum same-lane gap. Four-way conflicts, merges, and car-following over longer routes remain unverified. |
| S03 | Partial | Existing 60 named/dialogue actors remain, with 120 animated low-detail sidewalk walkers for the 180 count. Visual distribution, sidewalk graph routing, avoidance, reactions and interaction acceptance remain open. |
| S04 | Not run | Population by region/time not checked. |
| S05 | Partial | Existing named NPCs and scenic characters are present in source; original dialogue/wildlife/events acceptance not replayed. |
| G01 | Not run | Pulse charge, stun and recovery not replayed. |
| G02 | Fail (baseline) | No alert/pursuit system observed. |
| G03 | Partial | Existing seven activities are documented; none were completed in this cycle. |
| G04 | Not run | Checkpoint/retry/idempotency not tested. |
| G05 | Fail (baseline) | Currency, health and shop economy target not present. |
| G06 | Fail (baseline) | 13 scenic spots are below 25; repeatable challenge target not met. |
| U01 | Partial | Existing HUD rendered; state accuracy/context combinations not audited. |
| U02 | Partial | Regional atlas now selects nearby destination markers and draws a route over the connected regional road graph. Pan/zoom, turn-by-turn guidance, full local-road routing and broader navigation acceptance remain absent. |
| U03 | Partial | Scenic discoveries are stored in localStorage per existing log; reload validation was pending at baseline and full save is absent. |
| U04 | Not run | Corrupt-save, pause, new-game and settings gates not tested. |
| T01 | Partial | `npm test` passes 18 checks for grid addresses, world transform, sampled land area, region placement, road connectivity, unique >=180 km centerlines, land-only local grids, elevation, parcel exclusions/non-overlap, 60 road-accessible destinations, routes to every destination, 25 all-region landmark placements/clearances, developed-area sampling, 35k/60k/180k seeded vegetation counts/exclusions, 20 facade/40 roof variants, all eight kits, kit-specific height ranges and camera terrain/building obstruction. Browser vehicle, mission and save tests are absent. The generic `node --test` runner is blocked by worker subprocess `EPERM` in this environment. |
| T02 | Partial | 120-frame Playwright samples include Cycle 014 Pinewood at 12.5 / 13 / 21.2 ms median/p95/p99 with 995 calls and 269,754 triangles; earlier Westbrook, atlas and Pinewood samples are retained in prior cycle logs. Browser/GPU/hardware details, repeatability and a representative long soak are not recorded. |
| T03 | Not run | Five-minute drive and mixed soak not run. |
| T04 | Not run | No streaming eviction/return cycle. |
| T05 | Not run | Quality presets not tested. |
| E01 | Partial | Cycles 000–028 document incremental implementation, tests, live Playwright input and screenshots; several cycles record visual review. Full spec gates and repeated remote gameplay routes remain. |
| E02 | Partial | Cycles 018–028 were pushed and confirmed as `origin/master`; Cycle 028 remote SHA is `1331183c7fc384046077b4dd3650fed05822cb86`. Continue automatic verified milestone publishing and record the final remote SHA. |
