# Playtest Cycle 309 — 2026-12-09

**Base:** `41e479288fea48d7258256fa83136b7973631f42` on `master`.

The delivery specification already records the user-directed stop at `2026-12-15 23:59 America/New_York`; work continues through that date. No deadline edit was needed in this cycle.

## Changes

- Added clamped 1×–6× pan/zoom to the regional atlas. Wheel zoom anchors at the pointer; pointer dragging pans with mouse or touch.
- Kept one shared projection for rendered map features and click-to-world conversion. Transformed destination clicks still select a named waypoint and route through the shared road graph.
- Preserved the default whole-map framing and visual assets. No building, road, vehicle, terrain or vegetation quality settings changed.

## Playwright review

- Loaded the existing save without clearing it at 1920×1080 CSS viewport; the saved graphics setting was High. Player location was Neon Mile `(871, -756)`.
- Verified actual wheel zoom changed the map, a mouse drag changed its pan, and a click on the transformed Palm Heights marker set `Palm Heights Overlook` with a 2.4 km route.
- Screenshot review confirmed the whole-map view remains legible and the zoomed view clips content to the map inset. The route follows the rendered local road network in the urban view.
- Browser console reported zero errors and zero warnings. The Playwright browser was closed after capture; no review tabs remain open. No existing save data was cleared.
- U02 remains **Partial**: this cycle verifies pan/zoom and a transformed waypoint click, but does not complete the four-location live road/building parity, four-heading live arrow checks, or camera-relative movement checks required by the specification.

## Validation and next work

- Focused map projection/parity tests passed: 37/37; both changed JavaScript modules passed `node --check`.
- Full `npm.cmd test` passed. `npm.cmd run build` passed (146 modules); the existing Vite large-chunk advisory remains.
- Screenshots: [`atlas-before.jpg`](../artifacts/playtests/cycle-309/atlas-before.jpg) and [`atlas-zoom-pan-route.jpg`](../artifacts/playtests/cycle-309/atlas-zoom-pan-route.jpg).
- A separate A13 divider search experiment was rejected after its 1 m audit worsened the gap score; that unverified code and its temporary audit files were discarded. Cycle 308 remains the current A13 measurement; A13 is still Partial.
- Continue with live U02 checks at the required locations and headings, then return to A13 turf reduction and collision/bridge acceptance. Preserve the High-quality world assets.

## Git

Implementation/evidence commit `b62815a8aa91cc8c5ac87ca3aefe15300bff3731` was fast-forwarded to `origin/master` through the GitHub API with expected base `41e479288fea48d7258256fa83136b7973631f42`; the remote ref was verified afterward.
