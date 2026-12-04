# Mission and workflow

> Source: VibeCodingGTA_SPEC.md, Version 2.0.

## 1. Mission and non-negotiable rules

Evolve the existing browser game into a large, beautiful, living, original open-world action and driving sandbox inspired by the scale, environmental variety, freedom and polish of GTA V. The project name, browser title and README title must be **VibeCodingGTA**. Neon Coast may remain the fictional in-game region name. Do not copy Rockstar maps, logos, characters, sounds, dialogue or proprietary assets. This is an ambitious browser-scale interpretation, not a claim to AAA production equivalence.

The primary Codex agent owns the goal and is responsible for design, implementation integration, review, playtesting and final reporting. It may launch bounded subagents for independent, parallelizable audits or implementation slices. Subagents must use **GPT-6 Luna**; do not use another model for delegated work. Keep concurrency within the platform limit, assign non-overlapping files or clearly separated tasks, and have the primary agent inspect and integrate every change. Do not delegate final acceptance decisions or claim a requirement passed from an agent report alone. Parallel Playwright work must use separate pages/tabs with clear ownership; each worker closes every page/tab it opened when its task ends. Ordinary tools, terminal commands, browser automation, workers used by the game, and deterministic asset generators are allowed. Use Codex Goal mode to keep progressing across iterations; do not treat one completed feature, one successful build, or a written plan as completion. Use the available Goal-mode interface rather than inventing commands or assuming a particular client version. The user's requested workflow is mandatory throughout the run.

Priority order: (1) functional and stable game, (2) genuinely huge connected world, (3) rich environmental detail and natural composition, (4) responsive exploration and vehicles, (5) believable city simulation and gameplay depth, (6) polish and optimization. All mandatory goals remain in scope. Do not hide unmet targets by rewriting this document, shrinking the map, turning off gameplay, or using fake metrics. No real-money purchases, external paid services, backend requirements, or borrowed copyrighted game assets. Keep the arcade action fictional and stylized.

## 2. Existing repository and migration policy

Repository inspection (December 1, 2026): public repository, default branch `master`; root contains `index.html`, `styles.css`, `src/`, `assets/`, `docs/`, `.gitignore`, and `README.md`. Existing README describes a Three.js game called Neon Coast, served with `python -m http.server 4173`, using jsDelivr Three.js. `src/main.js` is about 122 KB; `src/systems/dialogue.js`, `pulse.js`, and `mission.js` are present according to README. `docs/CITY_PLAN.md` describes a roughly 1.2 x 1.6 km footprint. `docs/ITERATION_LOG.md` is an existing long playtest history. Baseline claims in the README include 59 named pedestrians, 14 moving cars, car/aircraft/motorboat control, eleven scenic discoveries, seven destination activities, atlas, touch controls, first/third-person camera, day/night, rain, vehicle damage and repair. These are documented claims, not independently executed tests. Revalidate them before changes.

Source references: https://github.com/zh1322114772/VibeCodingGTA/blob/master/README.md ; https://github.com/zh1322114772/VibeCodingGTA/blob/master/docs/CITY_PLAN.md

First iteration: inspect `git status`, `git remote -v`, branch, recent commits, repo instructions including any AGENTS.md, README, city plan, recent iteration log entries, source tree and asset inventory. Record baseline SHA and existing dirty files without overwriting them. Start the current game and actually play it using Playwright. Capture baseline screenshots at spawn, downtown, shore, aircraft, boat and atlas. Record errors and performance. Preserve the seven existing missions, controls and named places unless a verified equivalent migration is necessary. Preserve existing log history. Do not delete or regenerate working systems wholesale. Prefer incremental extraction of world, renderer, movement, vehicles, AI, mission, UI and persistence modules from main.js. Add TypeScript only if migration is clearly worthwhile; JavaScript ES modules with JSDoc are acceptable. Retain a documented launch path; add pinned local Three.js dependency, package lock, Vite build and tests progressively, with no surprise external CDN reliance at runtime. Maintain old launch instructions only if they remain valid.

## 3. Mandatory autonomous execution loop

```mermaid
flowchart TD
    A[Read specification and current evidence] --> B[Select highest-impact unfinished task]
    B --> C[Implement a coherent increment]
    C --> D[Build and run tests]
    D --> E[Play the actual game using Playwright]
    E --> F[Inspect screenshots, behavior, logs and metrics]
    F --> G[Compare observations against specification]
    G --> H[Record defects and prioritize changes]
    H --> I{Verified worthwhile checkpoint?}
    I -->|Yes| J[Git commit and push]
    I -->|No| K[Retain working changes]
    J --> L{All required goals verified?}
    K --> L
    L -->|No| B
    L -->|Yes| M[Independent final replay and report]
```

Each cycle must include actual browser interaction, not merely static code inspection or automated unit tests. For an implementation-only failure that prevents launching, record the blocker, repair it, and resume browser validation before claiming a checkpoint. Start every cycle by reading the relevant requirement IDs, prior observations, backlog and Git status. Choose 1–3 related changes. Implement, start or reload the local server, run targeted unit tests, build, then drive the live game with keyboard/mouse input. Exercise the changed behavior plus one neighboring regression scenario. Wait for meaningful game state, not arbitrary sleep alone. Inspect actual screenshots at eye level; a successful screenshot API response is not visual validation. Watch for broken animation, poor composition, clipping, floating objects, empty landscapes, unnatural colors, missing shadows, repetitive facades, abrupt pop-in, collision bugs, unreadable HUD, misleading navigation, and poor game feel. Record the expected outcome, observed outcome, evidence path, severity, requirement ID, and exact next change. Iterate until corrected. If Playwright is temporarily unavailable, try local Playwright via npm, document the failure, and continue work that can be verified; do not mark browser gates complete.

Maintain `docs/ITERATION_LOG.md` (append concise dated entries), `docs/PROGRESS.md` (compact durable state), `docs/REQUIREMENTS.md` (traceability status), `docs/PLAYTEST_REPORT.md` (scenario results), `docs/ARCHITECTURE.md` and `docs/ASSET_LICENSES.md`. Avoid reading the entire growing iteration log on every cycle; read recent entries and compact progress. Each entry contains cycle ID, start SHA, goal, files touched, commands, browser route, screenshots, observations, fixes proposed, tests, remaining issues, and commit/push status. Store evidence under `artifacts/playtests/<cycle>/` locally or a documented bounded evidence directory; commit representative compressed screenshots and text summaries, not gigabytes of traces. On context compaction, reload this specification and progress before choosing the next action. Keep the goal active while mandatory requirements remain or fixable blockers exist. If platform limits stop execution, leave a truthful resume point, not a completion claim. Never schedule imaginary background work.

## 4. Git checkpoint protocol

Work in the existing checkout and verify `origin` points to the specified repo. Use the current intended branch (default `master` if a clean baseline on master; otherwise preserve the assigned branch). Do not create a new repository. Respect protected branches; if required, use an explicitly named development branch and push that branch rather than bypass protection. Never force push, reset destructive user changes, rewrite published history, commit secrets, credentials, node_modules, browser caches or massive generated output. Review `git diff --check`, status and staged diff before committing. Use `git add` on intended paths, not indiscriminately on unrelated changes. A worthwhile checkpoint is a verified feature, substantial visual upgrade, regression fix, measured optimization, or coherent milestone. Do not commit each tiny edit or knowingly broken feature. Include evidence in the log and use descriptive messages such as `feat(world): stream northern forest and highway tiles` or `fix(vehicle): preserve safe exit on shoreline`. After a worthwhile commit, push normally to the verified remote and branch; check success and record SHA. If rejected, fetch and inspect divergence; never overwrite concurrent user work. If authentication/network blocks pushing, keep local commits and record pending SHAs, then retry when feasible. No artificial commits purely to inflate activity. Final report distinguishes local and remote verified revisions.

### Automatic GitHub publishing

For each worthwhile, verified checkpoint, automatically stage only the reviewed project changes, commit them, and push the commit to the configured GitHub remote and intended branch. Do this as part of the implementation cycle without waiting for a separate reminder or approval; the user's instruction authorizes this recurring publishing. Keep incomplete, failing, or not-yet-reviewed work local, and never include unrelated user changes, secrets, generated caches, or large test traces. Verify the push result and record the commit SHA and remote status in the iteration log and progress notes. If GitHub is unreachable, authentication fails, or branch protection rejects the push, preserve the local commit, record the exact blocker, and retry after the external condition changes. Never force-push or overwrite remote work.

Publish at regular milestones during long implementation runs, not only at final delivery. Aim to push each coherent feature, visual upgrade, optimization, or regression fix as soon as it has passed its relevant validation. If a work session produces verified progress but no single feature is complete, push a small coherent checkpoint at the end of that session. Do not push work that is still failing or has not received its required review.
