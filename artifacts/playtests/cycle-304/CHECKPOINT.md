# Cycle 304 evidence

- Base commit: `8ee3e0b572d7149ce0d80542c2e7a15c42f6a183` on `master` / `origin/master`.
- Capture mode: High quality, 1536×682 CSS pixels, DPR 1.25.
- World/local transform used: `localX = worldX - 1000`; `localZ = 1300 - worldZ`.
- Runtime locations: Downtown world `[1500,1430]` then a five-second W walk ending near `[1516.6,1441.4]`; Westbrook `[-1110,1050]`; Neon Mile boundary `[1915,1866]`; Golden Valley rural road `[-2780,-360]`.
- At the Downtown walk endpoint, the player is 0.57 m from the authored `downtown-neon-mile` main-street centerline (14.4 m paved width). The nearby road chunk reports 200 road quads, 38 yellow markings, and a built road tile stage. The screenshot nevertheless shows a long beige surface with the yellow centerline continuing over it and black asphalt beginning farther ahead. This is an unresolved rendering mismatch. The urban public-block face extraction found no face containing the sample point; other overlay/material causes have not been ruled out.
- Streaming at the final High view: 8 active full-detail chunks; 0 pending terrain chunks, LOD transitions, or incremental builds. Browser errors/warnings: 0/0.
- A13 1 m residual-gap audit, largest component per face in m², before → after: `7e7b1c8b` 825→825; `b24cb0db` 998→998; `b3987242` 734→726; `ec33d09d` 2100→2074; `04fcbdb0` 253→247; `0d0eec0c` 2871→2288; `233f6db3` 1939→1564; `b2d25adf` 864→854. Worst residual improves by 583 m², but remains 2,288 m² versus the 100 m² acceptance cap.
- `npm.cmd test`: pass. `npm.cmd run build`: pass (145 modules; 1,292.45 kB JS / 378.98 kB gzip; existing >500 kB advisory).
- Temporary Playwright tab had save writes blocked and its two localStorage entries exactly matched the pre-test snapshot. The temporary tab was closed; the user's tab is the only project tab left open.

## Screenshots

- `downtown-intersection.png`
- `downtown-walk-along-road.png`
- `westbrook-angled-street.png`
- `neon-mile-region-boundary.png`
- `golden-valley-rural-road.png`
- Crops: `downtown-intersection-minimap.png`, `downtown-minimap.png`, `westbrook-angled-street-minimap.png`, `neon-mile-region-boundary-minimap.png`, `golden-valley-rural-road-minimap.png`.
