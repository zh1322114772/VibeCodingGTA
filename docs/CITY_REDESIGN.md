# City redesign: atlas and street-level audit

## Current evidence

On December 2, 2026, the regional atlas shows six isolated rectangular street grids. Westbrook, Golden Valley, Redstone, Palm Heights and the airfield use the same 2 km square pattern, while Starfish Key uses a smaller square. At street level Westbrook consists largely of evenly spaced boxes surrounded by empty lawns. These are placeholders and do not satisfy the visual direction in `spec/02-world-and-art.md`.

The pattern is structural: `src/world/manifest.mjs` generates long parallel local road edges from a common square grid, and `src/world/buildings.mjs` places parcels on an independent 50 m lattice. Rendering more props or changing the atlas alone will not make the road network or neighborhood layout plausible. The current developed-area metric measures zoned land rather than a detailed, coherent neighborhood and must not be used as evidence of visual quality.

## First regional slice: Westbrook

1. Survey the existing arterials, land, slope, landmarks, destinations and save-sensitive locations; capture reproducible atlas and ground-level before views.
2. Replace the uniform local grid with a connected set of irregular blocks, collector streets, curved residential streets, a shopping corridor and public open spaces that transition into the surrounding landscape. Keep the existing arterial connections and use a single road model for rendering, navigation, traffic and collision.
3. Generate road-facing parcels with varied setbacks, dimensions and orientation, excluding intersections, paths, water and landmark entrances. Preserve stable IDs where possible and document any migration needed for saved vehicles, destinations or other state.
4. Build recognizable house, apartment and shop massing with entrances, roofs, windows, storefronts and street-facing detail. Add sidewalks, crosswalks, driveways, planted verges and street furniture without blocking movement.
5. Compare atlas and multiple street-level before/after views; drive and walk the connections using normal controls. Check road contact, collision, navigation, landmarks, frame time and save/reload. Fix visible gaps and repeated patterns before using the approach in other districts.

This is the first slice of the full specification, not a replacement for the other regions or acceptance gates. Do not claim a high-quality city based on counts or a single screenshot.
