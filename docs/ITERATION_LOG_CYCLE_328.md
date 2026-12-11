# Cycle 328 — 2026-12-10

## Work retained

- Continue widens relocation clearance around buildings, trees, and parked vehicles when a saved position is blocked.
- Vehicle surface pose composes grade and camber correctly.
- Facade relief varies spacing and dimensions by kit/district while retaining the existing visual detail.
- Regressions cover saved spawn clearance, alley clearance, compound slope/camber, and facade rhythm.

## Validation and live observations

- Full `npm.cmd test` and `npm.cmd run build` pass.
- Local High-quality session: first frame 5,119.7 ms; urban planning 11,357.1 ms; worker response 15,773.6 ms; install 388.5 ms; ready at about 16.16 s versus a 15 s target; 9 active chunks.
- Browser console errors/warnings: 0/0. Live counters: 60 unique NPCs, zero NPC/building overlaps, 105 traffic vehicles, 3,354 buildings, one active spot.
- The original save remains 755 characters, timestamp `1796931671629`, High quality, and saved position `(-337,106)`. Continue relocated the live player to clear ground near `(-333.94,98.61)`.
- Two diagnostic screenshots are 1572×742. The Neon Mile screenshot uses the correct legacy-converted game position `(915,-566)`; it is not part of the 1920×1080 six-view A13 acceptance set.

## Reverted experiment and remaining gates

A straighter Neon Mile route experiment removed the required 6,945.68 m² Marquee Square and altered deterministic road/layout baselines, so that route and its temporary snapshots were reverted. The current road design still needs review. No acceptance rows advance: 50% overall, 48% evidence-weighted (8 Pass, 45 Partial, 9 Not run, 1 Fail). A13 six-view visuals, four-site live map parity, barrier repro, bridge/slope driving, runtime traffic signals, a five-minute drive, and soak remain open. High-quality geometry, materials, shadows, LOD, and view distance were preserved.

See `artifacts/playtests/cycle328/manifest.json` for the evidence inventory and measurement limits.
