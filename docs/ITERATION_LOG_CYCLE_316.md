# Iteration 316 — A13 audit rasterization

The A13 coverage audit now rasterizes polygon rows with scanline crossings instead of running a point-in-polygon test for every cell in each polygon's bounding box. This changes only audit-time computation; it does not change world generation, building geometry, materials, LOD, collision, or High-quality rendering.

A differential regression compares the resulting cell masks and blocker labels against the prior cell-center point-in-polygon classifier for concave and rotated polygons at 0.5 m, 1 m, 2.5 m, and 3.2 m cell sizes. The results match exactly. The focused audit-mask suite passes (7/7), and the residual-garden and divider suites pass (14/14 and 11/11). The full `npm.cmd test` suite and `npm.cmd run build` pass; syntax and CRLF-aware whitespace checks pass.

The one-meter A13 audit still fails its 100 m² open-gap requirement. The eight largest residuals remain `[883, 1836, 1586, 2876, 272, 3637, 2059, 881]` m²; the largest is the Neon Mile forecourt. Doubling residual connector-route iterations did not reduce that face's largest gap, so the experiment was reverted. This optimization improves only audit generation time, not the game frame rate or loading time: two post-change runs took 16.447 s and 16.583 s versus a prior approximately 18.0 s run (about 8% faster, subject to normal timing variation).

No acceptance status advances. Overall implementation remains 50%; weighted requirement traceability remains 48%. The active-work cutoff remains December 15, 2026 at 23:59 America/New_York. High-quality visual fidelity is unchanged.
