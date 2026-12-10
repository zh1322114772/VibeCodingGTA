# Playtest Cycle 312 — 2026-12-10

**Base:** `202da554bd7c8026bbe04aa7f8102a3779957d74` on `master`.

The active-work stop remains **2026-12-15 23:59 America/New_York** in [06-delivery-and-evaluation.md](spec/06-delivery-and-evaluation.md). The specification also requires automatic publishing of worthwhile verified checkpoints.

## Change

- The collision-debug overlay previously queried only a fixed 3×3 collision-grid neighborhood. A large, rotated bound can intersect the displayed radius while its center lies beyond those nine cells, leaving it out of the overlay even though gameplay collision tests it.
- Added `queryCollisionOverlayBounds`, which queries the collision index using the requested overlay radius and filters returned local-space bounds against that radius plus each footprint's circumscribed radius. `setCollisionOverlay` uses this helper. Gameplay collision predicates, movement, building visuals, quality, shadows and LOD are unchanged.
- Added a regression with a 200×200 m bound rotated 45° at `(350, 0)` and a 128 m overlay centered at `(100, 0)`. The old fixed query omits it; the new broadphase includes it.

## Live observations

- Playwright used an isolated context and High quality. At local Neon Mile position `(871, -756)`, the overlay returned 58 bounds at radius 40 m and 445 at radius 128 m. The sample's collision probe at the Northern Range connector point `(-2300, 4250)` found no blocker; this does not reproduce the user's reported route.
- A noon High-quality screenshot at local `(-2300, 4225)` shows a drivable mountain connector segment. The local mini-map still displays frequent sharp bends. I did not simplify the road because sampled terrain grades make naive simplification unsafe; the full road redesign remains open.
- Browser console: 0 errors, 0 warnings. Project-review tab was closed after observation.

## Validation

- `node tests/collision-overlay-query.test.mjs`: 2/2 pass; the test is included in `npm.cmd test`.
- `npm.cmd test`: exit 0, full configured suite.
- `npm.cmd run build`: exit 0, 147 modules transformed. Existing Vite advisory for chunks over 500 kB remains; main JavaScript is about 1.31 MB before gzip.
- `node --check src/main.js` and `git diff --check`: pass.
- No acceptance status advances. The exact player/car barrier route, minimap-to-rendered pixel parity, mountain-route quality, A13's ≤100 m² gap gate, and full moving-drive performance review remain open. Overall/weighted estimates remain 50%/48%.

## Evidence

- [Northern Range connector view](../artifacts/playtests/cycle-312/northern-range-road.png)
- [Cycle 312 manifest](../artifacts/playtests/cycle-312/manifest.json)

## Git

Implementation commit `fbc93fce8d255ef66c8abe1c5d46c0329875b63a` was published to `origin/master` as a fast-forward from `202da554bd7c8026bbe04aa7f8102a3779957d74`. The published tree matches the locally tested checkpoint; the GitHub API assigned a different commit SHA than the local Git commit. The updated remote ref was verified by fetching it directly, and the local `master` now tracks that published checkpoint.
