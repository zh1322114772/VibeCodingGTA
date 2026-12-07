# Architecture notes

## Current baseline

- `index.html` owns the HUD, controls, map canvas and local CSS-driven panels.
- `src/main.js` owns Three.js scene construction, world placement, collision bounds, input, player and vehicle state, traffic/pedestrian updates, rendering and the main loop.
- `src/main.js` advances fixed-step movement/animation and renders every animation frame. `src/world/ai-scheduling.mjs` assigns wandering-pedestrian obstacle checks at 20 Hz within 120 m, 10 Hz within 500 m, and 5 Hz farther away; visible motion remains fixed-step.
- `src/systems/` contains separate dialogue, pulse, mission and vehicle-audio modules.
- `src/world/manifest.mjs` now owns the target envelope, legacy coordinate transform, sampled land mask, elevation, 14 region entries and shared arterial/local road polylines. Five inland street grids add land-checked local centerlines; the graph currently measures 214.3 km across 105 unique edges. `roads.mjs` measures centerlines/connectivity; `atlas.mjs` draws the regional atlas and terrain thumbnail.
- `src/world/destinations.mjs` defines 60 road-snapped named places; `routing.mjs` plans a shortest route over the connected regional graph. `landmarks.mjs` deterministically places 25 distinct structure records at named destinations, checking land, road clearance, parcel overlap and chunk identity. `src/main.js` streams landmark instances by chunk and adds their footprint bounds to collision and atlas drawing.
- `src/main.js` streams 250 m terrain/content chunks around the active player or vehicle, disposes evicted terrain geometry, and selects full/simplified/coarse world tiers with distance hysteresis while retaining the High-quality nearby appearance. The shared elevation/land model remains the basis for collision. Regional road ribbons are still global static geometry, and high-speed seam/performance acceptance remains incomplete. Rural settlement and vegetation are seeded and streamed but still need the continuous, dense, region-specific composition required by the art gates.
- `window.__VIBE_DEBUG__.snapshot()` is a development-only read-only state view. A separate development-only teleport helper supports sampling remote regions; normal game startup and controls do not depend on either helper.

## First extraction target

Move stable world facts and deterministic generation into `src/world/`: the initial manifest, coordinate transform, terrain/elevation mask and shared road graph now live there. Keep rendering and entity ownership in the game while connecting them incrementally to that data. The existing local Neon Coast coordinates map into the larger envelope without changing their values.

`src/world/grid.mjs` defines deterministic 250 m chunk addressing for the target 10 x 10 km envelope; gameplay uses those addresses for terrain activation/eviction. `npm test` covers the pure grid, transform, sampled land, graph and elevation contracts; browser evidence is documented in the playtest log.
