# Neon Coast / City Plan

## Direction

Build an original, playable open city inspired by the energy of 1980s coastal crime sandboxes: pastel hotels, neon storefronts, long palm streets, a dense downtown, a working port, and a drivable boulevard. The city uses its own name, layout, materials, and landmarks.

## Map and districts

The playable footprint now spans roughly 1.2 km east to west and 1.6 km from the northern airfield to Starfish Key. A second resort island is joined to the Ocean Drive pier by a causeway. A full atlas is available with **M** and closes with **M** or **Esc**.

Walking and driving stay on the mainland, pier, causeway, and Starfish Key shoreline; open water blocks both modes. Aircraft can cross the bay.

- **Ocean Drive:** beach, boardwalk, palms, umbrellas, low-rise hotels, and a plank-lined pier approach with low timber rails.
- **Pier Lights:** a timber observation pier and wheel with a circling gull flock and boats offshore.
- **Neon Mile:** pastel art-deco buildings and illuminated storefront signs.
- **Downtown:** a regular street grid, high-rise blocks, parks, and a long east-west avenue.
- **Port Azure:** warehouses, freight containers, and gantry cranes.
- **Palm Heights:** smaller homes and residential streets, with a warm streetlamp on the northern approach beside the Marina District avenue.
- **San Amaro Airfield:** a north-south runway with dashed center paint, edge guidance, threshold bars, night-dimming floodlights, a hangar, windsock, flyable single-engine prop plane with a glazed cockpit, seated pilot, and speed-linked animated propeller, plus four named pilots/ground staff with flight-specific dialogue.
- **Northern Range:** a layered, low-poly mountain skyline with a walkable, signed foothill trail beyond the north edge of the city.
- **Starfish Key:** a palm-ringed resort island with a causeway, beach cabins, a small motel pool, and a rotating-beacon lighthouse on the eastern shore. A timber boarding spur sits on the causeway's east side, clear of the traffic lane, with a tapered, wake-making motorboat ready to launch.
- The city clock drives a dusk/night lighting cycle with lit windows and signal lamps at major intersections; those intersections now have painted zebra crossings and vertical-lane traffic stops for red. Traffic also yields to nearby pedestrians. A brief evening rain shower adds moving rain streaks and updates the weather display. The tiled bay texture drifts slowly to keep the water visually active.
- Seven gulls now circle the Ocean Drive observation wheel in a looser orbit, with staggered heights and wing beats to make the existing pier flock read clearly from the boardwalk approach.

The local circular map follows the player. The city atlas shows the whole island, roads, buildings, districts, player, car, plane, and undiscovered scenic spots. Active destination activities display a live distance and compass bearing alongside their floating 3D beacon.

## Play loop

Explore on foot, drive, or fly; use building and shoreline boundaries to navigate the blocks, bay crossings, and island; and visit eleven scenic viewpoints. Discoveries now include San Amaro Airfield and the Northern Range foothills alongside the rotating Starfish Light beacon. The starter car now waits on the Palm Avenue crossing beside the starting point. The city has roaming pedestrians and traffic on the boulevard and cross streets. Talk with locals using **F**. Pilot Harper Mills offers a coast survey that leads to the Palm Heights lookout, and Asha Cole offers an aircraft-only air-mail delivery from the airfield to Ocean Drive. The pulse tool uses **Q** and **R** and briefly stuns pedestrians. **WASD** moves, **Shift** runs, **E** enters or exits a nearby vehicle, **Space** brakes or lifts the plane, **X** descends, **M** opens the atlas, and a mouse drag adjusts the camera. Narrow screens now have a touch movement pad and action buttons for walking, driving, dialogue, pulse, flight, and the map; the map and dialogue also have tap-to-close controls.

## Current structure

Coarse-pointer screens up to 1000 CSS pixels wide use the touch control deck, including phone landscape. Below 500 px tall, the local minimap hides, the action buttons shift left of the flight instruments, and the mission card centers above the movement pad; **MAP** still opens the full atlas.

The causeway motorboat launches from a timber spur into the bay. It supports throttle, reverse, steering, and braking. Exiting is allowed at the dock or another walkable shoreline, so the player cannot strand themself offshore. The mobile controls include boating actions.

Motorboat travel follows the mapped water: the mainland waterfront, pier, and Starfish Key block passage. The boat can travel beneath the south causeway bridge and stops at the shallow shoreline edge.

Cars, aircraft, and boats stop at their map edges and ask the player to turn back. The flight HUD reports altitude and a live compass heading. Low aircraft impacts recorded city building footprints and the lighthouse, stops, and asks the pilot to climb or bank away. A Playwright pass at 59 m cleared the recorded 39 m building at `(350,170)`; repeat after later flight-physics changes. Aircraft and boats still need more route coverage near the remaining corners.

Vehicle audio is synthesized locally with a soft, speed-responsive engine layer for each vehicle type. It stays silent while walking. The car also has a short locally synthesized twin-tone horn on **H**, with a matching contextual touch action; nearby pedestrians briefly flinch and step away when they hear it.

Victoria Ríos offers a city errand to the old streetcar stop in Neon Mile, marked by a small shelter, bench, route sign, and short rail segment. Mónica Cabrera on Starfish Key offers a lighthouse visit that leads to the rotating beacon. At the airfield, Mark Bell offers a mountain walk to the signed Northern Range foothill trail. All four destination activities display a live straight-line waypoint distance and use the local and full maps to mark the destination.

On foot, Space makes the player jump; the touch action changes to **JUMP**. In a car or boat it becomes **BRAKE**, and in the plane it becomes **LIFT**.

Press **V** (or the touch **CAM** action) to switch between third-person and first-person views while on foot. The on-foot view returns automatically when leaving a vehicle if it was active before boarding.

- `index.html` contains the HUD and loads the separated stylesheet and Three.js entry point.
- `src/main.js` builds the city and runs the simulation.
- `src/systems/` contains the dialogue and pulse systems.
- `src/systems/mission.js` tracks the coast survey, streetcar stop, lighthouse visit, mountain outlook, Port Azure delivery, East Channel boat run, and Coastal Air Mail activities.
- `assets/textures/` contains the original generated road, water, and facade maps.
- `docs/ITERATION_LOG.md` records observations from Playwright play sessions and the fixes made from them.
- `README.md` documents local launch steps and controls.

## Next useful passes

1. Continue checking road and building clearance at the remaining intersections; the eastward turn toward the airport needs to start after the first cross streets.
2. Test long foot routes through every district, including Port Azure, the pier, Starfish Key, and outer bounds.
3. Revisit the lighthouse, island shoreline, boat waterline, wake, and aircraft propeller in daylight; inspect the full beacon rotation from several distances; and repeat the aircraft rooftop-clearance approach at a known building.
4. Validate vehicle collision response, traffic lights, and pedestrian yielding in more driving situations.
5. Replay the Port Azure delivery in a car and plane as alternate routes; check mission gating and waypoint readability at dusk/night.
6. Replay Coastal Air Mail with unassisted keyboard steering, inspect waypoint readability at dusk, and check the new power-off glide on a longer approach; the tested low-altitude route stalled against the skyline, while the guided high-altitude route delivered safely.
