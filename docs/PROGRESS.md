# VibeCodingGTA progress

Last updated: 2026-12-01

## Current state

- Goal is active; acceptance is partial. The user's spec sets a hard stop at 2026-12-03 23:59 America/New_York.
- Baseline checkout: `master`, `06e94e3` (`Initial commit: Neon Coast game prototype`), tracking `origin/master` at the same SHA.
- Pre-existing workspace changes when work began: README's spec link and untracked `docs/spec/`. Preserve both; the README title was updated to the project name while retaining its pre-existing link.
- The game serves at `http://127.0.0.1:4176` in the current workspace. This Python server explicitly serves `.mjs` as JavaScript; the generic server on 4175 gives the wrong MIME type. Runtime still loads Three.js from jsDelivr.
- Cycle 002 added a versioned 10 x 10 km world manifest, coordinate transform preserving the legacy city, broad land/water mask, 14 named regional entries, elevation and a regional atlas. Cycle 003 added 250 m terrain chunk activation/eviction. Cycle 004 added land-checked local road grids; the current graph is 214.3 km across 105 distinct centerlines and joins all 14 regions. See `PLAYTEST_REPORT.md` and `ITERATION_LOG.md`.
- Cycle 005 added 4,871 seeded building parcels across Westbrook, Palm Heights, Golden Valley, Redstone and San Amaro Airfield. Parcel centers/footprints avoid water, roads, other parcels and the legacy city core; roofs and bodies render as instanced meshes inside 250 m terrain groups, and gameplay collision queries include nearby streamed parcels. The world atlas now also marks the parcel layout. 8/8 pure world tests pass.
- Cycle 006 added 60 uniquely named destinations across all 14 regions, snapped to valid shared-road centerline samples and rendered as distinct atlas markers. W06 now passes at world-model level (footprints + destination data); landmark/interior construction and urban land-area measurement remain open.
- The five developed hub envelopes sample to 17.98375 km² land at 25 m; subtracting a conservative 4.5 m half-width road area (0.1275 km²) leaves 17.85625 km² non-road land. W02's area sub-gate clears in the model; continuous cross-region gameplay access remains unverified. Diagnostics expose this sample.
- Cycle 007 adds 35,000 trees (12 archetypes × 4 variants), 60,000 shrubs (8 archetypes) and 180,000 flower clusters (8 archetypes). Placements are seeded, chunk-addressed, on land and excluded from macro roads, building lots and the original city core. Trees render as per-species instanced geometry; shrubs/flowers use per-chunk instances. Their trunk bounds join foot, vehicle and plane collision checks.
- Cycle 008 adds clickable destination selection in the regional atlas and a highlighted shortest-distance route over the connected regional road graph. Tests route from Downtown to all 60 destinations; a Playwright click selected Sunset Cinema and reported a 2.4 km route with one graph edge. Exact local-road paths and turn guidance remain open.
- Cycle 009 gives the 12 tree archetypes distinct palm, conifer, willow, orchard, Joshua-tree and broadleaf silhouettes, with vertex-color variation. Pinewood sample: 420 active chunks, 11,041 active trees, 239,842 triangles and 9.1 / 9.9 / 10.3 ms median/p95/p99 over 120 frames; silhouettes outside Pinewood still need review.
- Cycle 010 added 25 named, collidable landmark structures across all 14 regions. Cycle 011 added ten named walkable public rooms with bounded movement, E-key entry/exit, persistent visits and distinct signs, rugs, lights and potted plants. Playwright used debug setup plus real E/W input to enter, walk to the doorway and exit each room; all ten passed. Checkpoint `4f64d379d0371a40578624d94023eb0ad510e9af` is on `origin/master`. W07 remains partial until representative close-up samples of all landmarks are reviewed.
- The development-only `window.__VIBE_DEBUG__.snapshot()` now reports world dimensions, region/road counts, measured land area, active terrain chunk IDs, player/camera/mode, mission/weather, entity counts and Three.js render/memory counters. A development-only teleport helper supports setup; gameplay checks after setup use real input.
- `src/world/grid.mjs` defines the 40 x 40 grid of 250 m cells; gameplay builds terrain meshes for nearby cells and disposes them as the player changes region. Runtime smoke measured 295–417 active land chunks at sampled remote locations; three back-and-forth region setup cycles stayed around 455–528 renderer geometries. This is bounded behavior in a short local check, not a soak or seam acceptance pass.
- Sixteen Node tests cover address stability, transform, sampled land area, region placement, graph reachability, >=180 km unique centerline length, land-only local grids, traversability, elevation, parcel exclusions/non-overlap, 60 road-accessible destinations, routes to every destination, 25 all-region landmark placements/clearances, developed-area sampling and seeded vegetation counts/variants/exclusions. Gameplay streaming is only partially verified in the browser; high-speed seam travel, long-term memory and full-world flight remain untested.
- `npm test` passes all 16 checks. The generic `node --test` runner previously could not spawn its worker in this environment (`EPERM`), so the script invokes the test module directly.

## Measured baseline

At spawn `(4, 0, 120)` in local coordinates, the game reports 67 building bounds, 60 pedestrians, 14 traffic cars and 13 scenic spots. The current world model measures a 10,000 x 10,000 m envelope, 85.78 km² sampled land at 100 m spacing, 14 regions and 214.3 km of distinct connected centerlines (105 edges). With streamed terrain enabled, a sampled city frame reported 1,370 draw calls, 177,666 triangles, 188 geometries and 12 textures. A 119-frame sample with the regional atlas open measured median 8.4 ms, p95 12.6 ms and p99 12.7 ms. These are Playwright browser observations, not hardware benchmarks.

The original city has been retained inside the larger map. The road graph and 3,000-footprint target now pass at the model level, and five hubs have seeded low-detail buildings. Remote land remains plain outside those hubs; the buildings use simple box massing, destinations are not all individually named, and streaming remains a broad terrain window without LOD. Vegetation, traffic, mission, economy and persistence targets remain unmet or unverified. A fresh Westbrook browser run reported no console errors/warnings; 1.2 seconds of real W input moved 6.32 m, the exact-footprint probe found its parcel, and a 120-frame sample measured 9 ms median / 10.3 ms p95 / 12.1 ms p99 with 417 active chunks and 2,406 active regional parcels. With the atlas open, another 120-frame sample measured 11.6 / 14.6 / 17.5 ms (median/p95/p99). These are short Playwright browser observations, not hardware benchmarks or a soak.

## Next work

1. Improve tree and ground-cover silhouettes/materials, add vegetation LOD/wind, and review density across 20 ground sites.
2. Design visible landmark structures/interiors at the destination graph and verify full-map traversal through settlement zones.
3. Add LOD for buildings, then validate collisions, seams and resource bounds under vehicle speed and longer soak.
4. Raise traffic populations with placement exclusion tests, smoke-test legacy missions/transports, then do real cross-map driving and flight routes.

## Resume

Read `docs/spec/INDEX.md`, this file, the final entries of `docs/ITERATION_LOG.md`, then check `git status` before work. Continue on `master` without overwriting the pre-existing README/spec changes. Current test server: port 4176, with `.mjs` MIME support.
