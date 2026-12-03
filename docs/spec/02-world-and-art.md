# World and environmental art

> Source: VibeCodingGTA_SPEC.md, Version 2.0.

## 5. World scale and geography (W-01 through W-09)

All coordinates use meters, Y up, X/Z horizontal. A GTA V–like sense of geography means a journey from urban skyscrapers through suburban streets, coast, farmland, forest, desert and mountains, not a tiny dense grid surrounded by decorative sea. The benchmark deliberately chooses the following original map dimensions; these are design targets, not measurements of GTA V.

| Metric | Mandatory target | Stretch target |
|---|---:|---:|
| World envelope | 10 x 10 km (100 km²) | 12 x 12 km |
| Connected traversable land | at least 60 km² | 80 km² |
| Dense urban/suburban area | at least 12 km² | 18 km² |
| Routable road centerline length | 180 km | 280 km |
| Distinct districts/biomes | 14 | 20 |
| Actual building footprints | 3,000 | 6,000 |
| Named destinations | 60 | 100 |
| Unique designed landmarks | 25 | 45 |
| Walkable public interiors | 10 | 25 |
| Trees | 35,000 | 100,000 |
| Shrubs | 60,000 | 150,000 |
| Flower/grass clusters | 180,000 | 500,000 |

Counts describe unique persistent world placements, not simultaneous rendered meshes. Ground coverage must be measured from terrain sampling at a documented grid resolution, exclude ocean and inaccessible scenery, and distinguish land from routable roads. Road length sums unique centerline segments, not both directions or decorative lanes. Build all regions as real navigable terrain; no map-size inflation using empty borders, ocean, or unreachable mountain meshes. The world envelope is x,z in [-5000,5000] by default; choose origin transformation that preserves existing Neon Coast coordinates and document it. Let sea level be zero. Elevation from beach to peak roughly 850 m; mountains should have winding accessible roads and trails. A typical cross-map road journey should take roughly 8–15 minutes at normal gameplay driving speeds; measure actual distance and time. Highways should have believable grades, connections and clear merge lanes. Place multiple approaches to major regions, not one fragile choke point.

### 5.1 Regional blueprint

Treat the coordinates below as approximate region centers, not hard rectangular biome boundaries. Blend terrain and land use. Existing city is the southeastern coastal core, retaining its recognizable landmarks and connectivity. Design roads, elevations and waterways first, then parcel buildings and dress spaces. Positive X east, positive Z south.

| Region | Approx. center (km) | Identity and destinations |
|---|---|---|
| Downtown | (1.0, 1.3) | towers, plaza, offices, station, garages, skyline |
| Neon Mile | (2.0, 2.0) | original pastel Art Deco, cinemas, storefronts, streetcar shelter |
| Ocean Drive / Pier Lights | (3.1, 2.7) | boardwalk, beach, wheel, pier, restaurants, palms |
| Port Azure | (0.0, 3.3) | working port, cranes, ship silhouettes, warehouses |
| Palm Heights | (1.3, 0.2) | hillside homes, terraces, lawns and overlooks |
| Starfish Key | (4.0, 3.8) | resort, lighthouse, cabins, boat dock, causeway |
| San Amaro Airfield | (2.4, -0.9) | runway, hangars, access road, flight school |
| Westbrook suburbs | (-1.6, 1.0) | cul-de-sacs, schools, parks, shopping strip |
| Golden Valley farmland | (-3.0, -0.4) | fields, orchards, barns, irrigation, farm roads |
| Redstone desert | (-3.4, -2.6) | scrub, rock arches, gas stop, dry riverbeds |
| Northern Range | (0.1, -3.4) | peaks, switchbacks, timber lookout, trailheads |
| Pinewood forest | (2.0, -2.8) | mixed canopy, campgrounds, creek, logging roads |
| Silver Lake | (-1.4, -2.0) | freshwater lake, marina, dam, picnic areas |
| West Cape | (-3.3, 2.8) | cliffs, coastal road, fishing village, sea caves |

Create a large ring highway linking suburban, agricultural, desert, mountain and urban regions; coastal scenic route; downtown grid and port truck route; mountain scenic circuit; local lanes and trail network. Provide at least 4 grade-separated interchanges, 8 bridges/causeways of varying scale, 2 tunnels where terrain supports them, 30 trailheads or viewpoints and multiple safe vehicle recovery spots. No disconnected road graph except explicitly tagged decorative/private road. One usable airfield is mandatory, a second airstrip is preferred. At least four docks with boarding and safe disembarkation. Place destination markers using real accessible coordinates and update map, GPS, collision and mission data from a common world model.

### 5.1.1 City layout quality requirement

The regional atlas and the playable streets must read as a connected, geographically plausible city and countryside. Rectangular grids may appear in selected downtown blocks, but repeated square road patches, hard rectangular settlement boundaries and uniform building lattices across regions fail this requirement. Design distinct neighborhood patterns around coastlines, terrain, existing routes and land uses: irregular blocks, curved residential streets, junctions, parks, waterfronts and transitions into lower-density areas. Farms, desert settlements and industrial districts need their own road and parcel patterns. Routes must remain connected and traversable, with intersections and road geometry shared by the atlas, GPS, collision and traffic systems.

Keep the downtown grid local to its commercial core. Connect it to mixed-grain urban neighborhoods with diagonal avenues, angled or curved local streets, varied block sizes, civic spaces and transitions toward the coast and suburbs. The full atlas must show the metropolis as a connected set of distinct neighborhoods; a small grid surrounded by open land or one rectangular patch does not meet the city-layout target. The playable street network and parcel frontage must match the atlas.

Metropolitan acceptance covers Downtown, Neon Mile and Port Azure as one reachable urban system. Downtown mixes a compact commercial core with irregular market, civic and waterfront blocks; Neon Mile has a denser entertainment and Art Deco district; Port Azure uses service roads and working terminal loops. Together they need at least 500 deterministic road-front parcels across commercial, apartment, tower and industrial kits. The regional atlas, local radar, GPS, crossings, collision, traffic, sidewalk furniture and building parcels must derive from the same road centerlines. Do not draw a separate hard-coded street grid in a map view or scene layer.

Neon Mile compact frontage gate: generate at least 250 deterministic street-front parcels. On at least 70% of ordinary non-park frontages, the facade must sit no more than 6 m behind the sidewalk outer edge, measured from the shared road centerline using its road-class width and the parcel's actual depth. Storefront entries need a clear paved connection to the sidewalk. Larger gaps must be intentional cinema forecourts, plazas, courtyards or parks; vacant featureless turf does not count as a public space. Preserve safe road, sidewalk and entrance clearance while meeting the density target.

Neon Mile storefront identity gate: at least 90% of Art Deco and mid-rise commercial street fronts in a reviewed slice need an original, deterministic shop sign aligned with the entrance. Use at least 16 legible sign variants. Check the sign and entrance together in a 1920×1080 high-quality street-level view; signage must fit its frontage and keep doors and wayfinding clear.

Neon Mile storefront planting gate: at least 80% of reviewed commercial entrances need paired low planted beds that frame, rather than block, the entry path. Keep a 1.4 m clear center path and 0.6 m of clear space before the sidewalk; use varied stone, foliage and bloom colors. Plant beds must collide with the player while leaving the entry and sidewalk routes clear. Use instanced, chunk-owned planting detail so the storefront dressing streams with its parcel.

Neon Mile commercial facade depth gate: on at least 40% of eligible Art Deco and mid-rise commercial fronts in a reviewed slice, add a physically modeled upper-floor balcony with a railing and a matching glazed access door. Keep the balcony within its parcel, above the public route and aligned to the facade; stream its instanced parts with the owning building chunk. Review the balcony, door and adjacent windows together in a 1920×1080 high-quality street-level view. Do not count a rail without an integrated door as a complete balcony.

Urban upper-floor window-depth gate: on at least 17% of suitable mid-rise commercial, office-tower and apartment upper-floor window openings in a reviewed Downtown/Neon Mile slice, use a projecting bay with a deep sill and cap or equivalent physical window treatment. Keep ground-floor shop windows and doors clear, vary the selection deterministically by parcel and opening, and instance the detail with its building chunk. The purpose is to interrupt the repeated flat window grid; texture-only frames do not count.

Downtown and Neon Mile rooftop-profile gate: in each district, at least 60% of Art Deco and office-tower parcels at least 10 m tall must receive a deterministic stepped rooftop form. Show at least four distinct tier-width profiles per district, including variation within both kits. Keep every tier inside the roof silhouette/collision allowance and stream the instanced detail with its owning building chunk. Verify the skyline at normal play scale; aggregate counts alone do not satisfy the broader visual-quality gate.

Rebuild in reviewable regional slices. Before changing a slice, capture atlas and street-level views and identify its road topology, land use, public spaces and access points. Generate or author parcels from those streets, rather than populating an unrelated global lattice; preserve stable identities or provide explicit save migration. Validate real-input travel, intersections, collisions and entrances before expanding the approach. Counts and aggregate coverage do not satisfy this gate if the result still resembles repeated placeholder grids.

### 5.2 Generation pipeline and streaming

Use deterministic seed, versioned world manifest and stable entity IDs derived from region/chunk/local index. A recommended hierarchy is macro heightfield/biome/land use -> authored landmark graph -> arterial network -> local streets -> parcels -> structures -> props and vegetation -> spawn points -> navigation and collision indexes. Do not generate roads independently per chunk: shared boundary nodes and sampled road profiles must align exactly. Use global coordinates for terrain noise and UVs so seams do not occur. Roads flatten or blend local ground; enforce plausible slopes and shoulders, bridge deck clearance, and no z-fighting. Perform offline or worker generation where suitable and cap main-thread activation cost. Generate only needed detail, not 100 km² of individual Mesh objects.

Use 250 m logical chunks (40 x 40 across the envelope), with separate terrain LOD hierarchy and spatial index for roads, props and colliders. Suggested initial rings: full detail <= 300 m, simplified geometry <= 800 m, coarse terrain/structures <= 2 km, skyline and terrain silhouettes out to visible horizon. Increase aircraft view ring selectively; no full-detail forest when airborne. Prefetch based on velocity and predicted 2–4 s motion, with hysteresis and bounded activation jobs. Neighbor collision chunks must be loaded before player can enter; coarse terrain remains visible continuously. Maintain deterministic regeneration and sparse mutable deltas for discovered locations, player-owned objects and mission state. Separate scene ownership from simulation state. Use object pools, typed arrays, per-chunk instancing and pooled geometry/materials, dispose evicted resources with shared reference counting. Never dispose an asset still referenced by another chunk. Use hierarchical road graph and local pedestrian graph; route from abstract highways to local paths rather than searching every object globally. Test seam crossing at full speed, fast flight, return to prior chunks, rapid turns and save/reload.

Every authored road, sidewalk and building parcel needs supported ground under it. Terrain exclusion masks must follow the footprint of existing rendered ground, not a larger legacy coordinate box; validate city streets near chunk and coastline transitions for visible water-through-ground, floating pavement and floating buildings.

## 6. Environmental art and natural detail (A-01 through A-12)

Visual direction: grounded, sunny coastal metropolis with lush neighborhoods, believable scale and a coherent stylized-realistic material palette. Favor detailed silhouettes and high-quality lighting over an unoptimized collection of boxes. Establish a visual reference gallery using original screenshots and color/material boards; no copied game assets. Use original procedural or permissively licensed assets, keep attribution and license records for every third-party model, texture and sound. Do not make all buildings rectangular with randomly colored faces. Establish a distinct architectural style per region. Use reusable modular kits with varied combinations rather than thousands of unique downloads.

The user's target is a detailed, convincing open-world city with the geographic richness and visual density associated with large contemporary urban games. Existing low-poly placeholder geometry, repeated box silhouettes, empty lawns and unbroken uniform surfaces are interim work, not final quality. Prioritize human-scale streets, believable building massing and entrances, varied facades and roofs, grounded vegetation, street furniture and coherent materials in a complete neighborhood before replicating the approach. Use original designs and assets; retain performance budgets and verify quality at street level as well as from the atlas.

### 6.1 Trees, shrubs, flowers, grass

Implement at least 12 distinguishable tree archetypes: tall palms, fan palms, ornamental palms, broadleaf shade trees, flowering trees, cypress, pine, fir, oak-like trees, willow-like lakeside trees, orchard trees, desert Joshua-tree-like silhouettes. Provide at least 4 seeded variants per archetype through branch structure, canopy radius, crown height, trunk lean and coloration. Trees should have trunks, branches and layered canopies; no universal sphere-on-cylinder model at close range. Use tapered trunk meshes, branch hierarchy, clustered leaf geometry or alpha-cutout cards, coherent bark and leaf material. Use high/mid/billboard LOD; retain recognizable canopy silhouette and shadow. Use instanced meshes per species/LOD/material/chunk, wind shader with world-position phase and height-weighted bending. Keep trunks stable and wind subtle. Collision for large trunks, not every leaf. Far trees can be impostors but must not vanish when approached.

Add hedges, flowering shrubs, ornamental grasses, reeds, ferns, cactus/succulents, vines and ground cover. At least 8 flower/groundcover archetypes (daisies, red blooms, purple clusters, yellow wildflowers, pink ornamental flowers, white blossoms, desert blooms, mixed meadow). Close LOD uses visible petals and stems, medium uses grouped cards, far uses terrain color/detail mask. Use instanced groups; count clumps, not each blade or petal. Plant species according to biome, elevation, slope, moisture, distance to streets, parcels and deliberate garden layouts. Use Poisson-disk or jittered grid plus masks; avoid uniform random distribution and visible grid patterns. Example density targets: dense forest 1 tree per 40–100 m², manicured parks 1 per 100–300 m², desert 1 woody plant per 300–1000 m², urban street trees 12–25 m spacing, shrubs/flowers grouped in beds of 3–20 clusters. Adjust to meet totals without absurd clutter. Exclude roads, sidewalks, water, indoor footprints, runway, bridge decks and mission interaction zones unless intentionally landscaped. Keep sightlines at intersections clear. Use color palettes linked to species and seasonal consistency.

Landscape design requirements: residential lawns with hedges and flowerbeds at entrances; downtown tree pits and planter boxes; median islands with low shrubs; beach palms and dune grasses; forest understory and fallen logs; lake reeds and riparian plants; desert rocks and sparse flowering cacti; farmland hedgerows and aligned crop rows. Include paved garden paths, benches, trash bins and fences where appropriate. Check vegetation from a player's 1.7 m eye height and from vehicles, not just an aerial view. Prevent flowers from floating above slopes or penetrating sidewalks. Audit at least 20 sampled blocks/trails for placement quality. Use subtle leaf movement and grounded shadows without destroying frame rate.

### 6.2 Buildings and streets

Build at least 8 building kits (office tower, mid-rise commercial, Art Deco, detached house, apartment, industrial, rural, resort) and 40 distinct facade/roof combinations. Include foundation, entrance, windows with frames or recesses, trim, roof edges, parapets, vents/HVAC, fire escapes where suitable, storefront signs, awnings, balcony rails and window lighting. Use different massing, setbacks, heights and local material families. Keep entrance/door scale consistent with player height. Provide coherent sidewalk widths 2–5 m, road lanes 3–3.7 m, curbs 0.1–0.18 m, crosswalk markings, traffic lights, street names and wayfinding. Include lane markings that follow curves, drains, utility poles, streetlights, bollards, hydrants, mailboxes, parking spaces, bus shelters, bike racks, road signs, litter bins, benches, fences, retaining walls, loading bays, crates and pavement variation. Add logical service alleys and parking lots, not roads ending in walls. Props must not obstruct routes unless deliberately collidable. At night windows and lamps glow with localized spill; use emissive materials for most lamps and bounded nearby real lights. No global wash of neon bloom.

### 6.3 Terrain, coast, water and atmosphere

Terrain should show layered elevations, hills, cuts, gullies, sand dunes, river banks, rocky outcrops and smooth transitions between grass/dirt/rock/sand. Use material blending by elevation, slope, biome and authored masks, detail texture at ground level and macro variation at distance. Water has animated normals, reflection approximation, shoreline foam and subtle waves, boat wakes and distinct shallow/deep color. Avoid flat opaque blue rectangles and infinite water clipping through terrain. Rivers and lakes need sensible banks and crossings. Use sky gradient or procedural atmosphere, moving clouds, sunlight color/angle change, fog/haze matched to visibility, stars/moon at night and weather transitions. Include sunny, overcast, rain and fog states; rain near camera with wet road response and reduced traction, not massive particles across the world. Shadows should have coherent direction, contact and softness. Tone map consistently; avoid oversaturation, blown whites, crushed shadows or excessive bloom. Use ambient audio by biome (waves, birds, wind, city ambience), engine and tire audio, footsteps by surface. Keep volumes adjustable and provide mute.

### 6.4 Visual quality gate

For every region capture at least 3 ground-level views and 1 elevated view; include day and night across all regions and repeat 5 scenes in rain. Use a standardized 1920x1080 viewport and screenshot manifest with camera coordinates, heading, time/weather, seed, quality settings and SHA. Inspect visible density, silhouette diversity, street legibility, color balance, grounding, obvious repeated patterns, horizon, texture scale, clipping and UI. Rate each criterion 0–4 (0 broken, 1 placeholder, 2 acceptable, 3 polished, 4 exceptional); target mean >=3 and no criterion below 2. Self-review is not independent; retain screenshots for human scoring. Do not count buildings or trees as success if they look like repeated placeholder cubes or identical balls. Fix the worst observed scene before repeating a pass. Include before/after images for significant art changes.

Residential block review is performed at player eye height while walking a 100 m street segment. Inspect at least six views spaced across the segment. In planned urban and suburban neighborhoods, at least 70% of roadside residential lots should show a deliberate frontage layer beyond the building and road, such as a hedge, planted bed, driveway, fence, porch, mailbox, or street furniture. Front yards should read as maintained, varied properties with a clear route from sidewalk to entrance; do not leave a 30 m or longer stretch of featureless turf at the street edge unless it is intentionally designed as a park or open space. Keep the curb, sidewalk, entry path and vehicle access clear. Evaluate rural and desert streets using their intended planting density and regional character rather than the suburban percentage target.
