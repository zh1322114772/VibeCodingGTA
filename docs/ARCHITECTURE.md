# Architecture notes

## Current baseline

- `index.html` owns the HUD, controls, map canvas and local CSS-driven panels.
- `src/main.js` owns Three.js scene construction, world placement, collision bounds, input, player and vehicle state, traffic/pedestrian updates, rendering and the main loop.
- `src/systems/` contains separate dialogue, pulse, mission and vehicle-audio modules.
- `src/world/manifest.mjs` now owns the target envelope, legacy coordinate transform, sampled land mask, elevation, 14 region entries and shared arterial/local road polylines. Five inland street grids add land-checked local centerlines; the graph currently measures 214.3 km across 105 unique edges. `roads.mjs` measures centerlines/connectivity; `atlas.mjs` draws the regional atlas and terrain thumbnail.
- `src/world/destinations.mjs` defines 60 road-snapped named places; `routing.mjs` plans a shortest route over the connected regional graph. `landmarks.mjs` deterministically places 25 distinct structure records at named destinations, checking land, road clearance, parcel overlap and chunk identity. `src/main.js` streams landmark instances by chunk and adds their footprint bounds to collision and atlas drawing.
- `src/main.js` streams macro terrain meshes in a square window around the active player/vehicle using the 250 m grid, disposing evicted geometries. The elevation/land mask remains shared for collision. Regional road ribbons are still global static geometry; streamed props/entities, LOD and high-speed seam validation are not implemented. Remote regions do not yet have dense settlement/vegetation assets.
- `window.__VIBE_DEBUG__.snapshot()` is a development-only read-only state view. A separate development-only teleport helper supports sampling remote regions; normal game startup and controls do not depend on either helper.

## First extraction target

Move stable world facts and deterministic generation into `src/world/`: the initial manifest, coordinate transform, terrain/elevation mask and shared road graph now live there. Keep rendering and entity ownership in the game while connecting them incrementally to that data. The existing local Neon Coast coordinates map into the larger envelope without changing their values.

`src/world/grid.mjs` defines deterministic 250 m chunk addressing for the target 10 x 10 km envelope; gameplay uses those addresses for terrain activation/eviction. `npm test` covers the pure grid, transform, sampled land, graph and elevation contracts; browser evidence is documented in the playtest log.
