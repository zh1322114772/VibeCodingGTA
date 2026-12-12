# VibeCodingGTA

A small Three.js third-person city sandbox. It uses original, low-poly city assets and mechanics inspired by open-world driving games.

## Run

Install the exact dependencies recorded in `package-lock.json`, start the local Vite server and open `http://127.0.0.1:4177`:

```powershell
npm ci
npm run dev
```

The browser runtime uses the pinned local Three.js package. Build and preview the production bundle with:

```powershell
npm run build
npm run preview
```

Node.js 20.19+ or 22.12+ is required by the pinned Vite release. Run the deterministic world checks with `npm test`.

## Controls

On foot, press **Space** to jump and **V** to switch between third-person and first-person camera views. The same Space action brakes cars and boats or lifts the aircraft, depending on the active vehicle.

- **WASD / arrow keys:** walk or drive
- **Shift:** run on foot
- **E:** enter or exit a nearby car, plane, or motorboat
- **F:** talk to a nearby pedestrian; press again to advance
- **Q / R:** fire and recharge the non-lethal pulse tool on foot
- **Space:** brake while driving; lift/brake while flying
- **X:** descend in the plane
- **M:** open or close the full city atlas
- **Mouse drag:** orbit the camera

On narrow screens, use the on-screen direction pad and context-specific action buttons. Vehicle entry changes Space to brake, and flight adds lift and descent controls. Drag across the scene to look around; the atlas and dialogue panels have tap-to-close controls. In flight, **Space** climbs after takeoff speed and **X** descends. Releasing the throttle makes the plane lose speed and glide down; hold **W** to maintain powered cruise. The flight HUD shows altitude and a live compass heading. Low-altitude water contact damages the plane and returns it to its last safe landing point. A saved recovery point requires a walkable buffer around the aircraft, so a narrow shoreline cannot become the recovery runway; maintain altitude to cross the bay.

The prototype includes a two-island coastal city, six urban districts, a northern airfield and mountain range with a signed foothill trail and timber ridge lookout, textured streets and gently flowing water, signalized intersections with zebra crossings, red-light stops, and pedestrian-yielding traffic, a Starfish Key lighthouse, a planked Ocean Drive pier with side rails and seven circling gulls, 59 uniquely named pedestrians with district-specific conversations and building-aware idle movement, 14 moving cars, a drivable car with a synthesized horn, a flyable prop plane with a glazed cockpit, seated pilot, and speed-linked animated propeller, and a controllable motorboat with a tapered hull, floating waterline, throttle-driven propeller, speed-linked V wake, and boarding spur beside the causeway. It also has a temporary non-lethal pulse stun, local and full maps, a changing day/night cycle with an evening rain shower, eleven scenic discoveries including the airfield, mountain foothills, and East Channel Buoy, seven destination activities with waypoint distance and bearing guidance, and a floating 3D beacon for active objectives.

The starter car’s headlights cast warm beams after sunset. A verge-side streetlamp on the Palm Heights northern approach adds a local warm light that follows the day/night cycle. The airfield runway has dashed centerline paint, edge guidance, threshold bars, six night-dimming floodlight masts, and a subtle night-only surface glow. Distance haze now carries the Northern Range into view at the horizon, with a longer fog fade during daylight and a shorter one at night. The on-foot camera can switch between third-person and first-person, and the player can jump with Space. Cars, aircraft, and boats stop at the city’s outer bounds. Low-flying aircraft also stop on contact with recorded building footprints; higher flight clears rooftops.

Victoria Ríos can start an old-streetcar-stop errand that leads to a new shelter and rail detail on Neon Mile. Starfish Key resident Mónica Cabrera can send the player to the lighthouse beacon.

Vehicles use quiet, original procedural engine tones that fade in while driving, flying, or boating and fade out on foot. Press **H** or tap **HORN** while driving for a short twin-tone car horn; nearby pedestrians briefly flinch and step away when it sounds. Building, traffic, and shallow-water impacts lower vehicle condition; a badly worn car or plane emits smoke while moving, and a vehicle at 0% condition stalls its forward throttle. Exit near a damaged vehicle and press **G**, or tap **SERVICE**, to restore it.

## Source layout

- `src/main.js` builds the Three.js city and runs movement, vehicles, and the update loop.
- `src/systems/dialogue.js` manages nearby pedestrian conversation.
- `src/systems/pulse.js` manages pulse charges, assisted aiming, projectile collisions, and temporary stuns.
- `src/systems/mission.js` manages the coast survey, streetcar stop, lighthouse visit, mountain outlook, Port Azure harbor delivery, East Channel boat run, and Coastal Air Mail activities.
- `assets/textures/` contains the original asphalt, water, and Art Deco facade textures.
- `docs/` contains the specifications, map plans, current progress and playtest summaries, and archived cycle logs.
- `docs/spec/INDEX.md` is the entry point for the project specification, split into linked topic files.

See [docs/CITY_PLAN.md](docs/CITY_PLAN.md) for the district layout and roadmap, and [docs/ITERATION_LOG.md](docs/ITERATION_LOG.md) for Playwright observations and fixes.
