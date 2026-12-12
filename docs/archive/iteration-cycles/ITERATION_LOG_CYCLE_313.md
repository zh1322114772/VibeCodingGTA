# Iteration Log — Cycle 313

**Base:** `6be1bb3950fbad6bc4c6b5901bd16358afc41834` on `master`.

## Change

- V8 profiling showed repeated point-on-segment boundary checks were a hot path in urban furnishing placement. The polygon index already stores each edge's bounds, so its point containment query now checks those bounds before invoking the exact segment test. The existing boundary tolerance and placement rules are unchanged.
- No building geometry, facade detail, materials, shadows, LOD, draw distance, or High visual settings changed.

## Measured result

- A paired CPU-profiled 1 m A13 audit completed in 20.214 s before and 18.172 s after this change (10.1% lower in this single pair). The reported furnishing planner portion fell from 3,001.7 ms to 2,485.5 ms (17.2%). V8 profile samples in `pointOnSegment` fell from 788 to 308; samples in the indexed `contains` query fell from 784 to 424. These are one-run profile measurements, not a controlled multi-run benchmark.
- All non-timing audit output matched exactly after the change. The eight largest open components remain `[883, 1836, 1586, 2876, 272, 3637, 2059, 881]` m². A13 still fails its 100 m² gate; this performance change does not improve map coverage or advance acceptance.
- The fresh vector replaces Cycle 312's stale reference to the Cycle 307 measurements. A13 planning remains open, especially the 3,637 m² Neon Mile component.

## Live input spot-check

- Using actual keyboard input in one isolated High-quality Neon Mile session, A moved toward camera-left and D toward camera-right at all four cardinal camera headings. The projected lateral displacement was about 1.6 m per 450 ms press. No control mapping change was needed for this sample.
- In a collision-probed 30 m clear corridor, measured walk/run/sprint speeds were 3.97/6.42/8.76 m/s against 4/6.5/9 m/s targets. This is one local sample and does not establish the full P06 gate or resolve movement reports at other locations.
- A stationary 2.5 s browser sample measured 124.6 requestAnimationFrame callbacks per second with a 1,928×963 canvas and about 221 MB JS heap. It is not a moving-drive or chunk-seam performance pass. The temporary project tab was closed; only the blank tab remains.

## Validation

- `npm.cmd test`: exit 0; 95 test files, 632 tests, 0 failures.
- `npm.cmd run build`: exit 0. The existing Vite advisory remains; the main JavaScript bundle is 1,311.13 kB before gzip.
- Focused furnishing tests pass 13/13. `git diff --check` passes.
- A13 acceptance status and progress estimates remain unchanged at 50% overall / 48% weighted. Other map, barrier, minimap parity, road grounding, and moving-drive performance gaps remain open.

Evidence: `artifacts/playtests/cycle-313/` (ignored local audit/profile/build output).

## Publish

Checkpoint SHA: `6b8b08acefe12e6904f27eec98df388a175352e5` (fast-forwarded to `master` from `6be1bb3950fbad6bc4c6b5901bd16358afc41834`; GitHub verified the commit contains the source prefilter and deadline update). This publication record is in the follow-up docs commit.
