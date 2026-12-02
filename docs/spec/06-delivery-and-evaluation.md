# Delivery, stopping conditions, and evaluation

> Source: VibeCodingGTA_SPEC.md, Version 2.0.

## 17. Final delivery and stopping conditions

Goal is complete only when all mandatory tests pass, no critical/high-priority gameplay defects remain, visual gate and map targets verified, fresh checkout runs, and worthwhile final checkpoint pushed (or external push blocker explicitly reported). If execution budget expires, report partial completion and leave Goal resume instructions. Do not loop indefinitely on a genuinely external blocker: document exact error, attempted alternatives, affected IDs, and continue independent work before reporting blocked. Final report includes baseline/final SHA, branch, run commands, measured map area/land/road length/region counts, asset counts, actual performance environment, feature checklist, tests, screenshot gallery, before/after comparison, known defects, compromises, score breakdown, and next prioritized tasks. No invented results. Preserve all work in repo and keep README accurate.
### User-directed time stop

The user set a hard stop at **2026-12-03 23:59 America/New_York**. Stop active implementation and refinement at that time, even if mandatory requirements remain. Leave a truthful status and resume point; report the work as partial unless all required gates have actually been verified. This date-based stop takes precedence over instructions elsewhere in this specification to continue indefinitely.

## 18. Exact goal to give the single Codex agent

> Read `VibeCodingGTA_SPEC.md` fully. Work in the existing `zh1322114772/VibeCodingGTA` checkout, not a new project. You are the sole implementing and reviewing agent; do not create subagents. Activate/continue the available Codex Goal workflow toward the entire specification. Start by auditing and playing the existing game. Iteratively implement a coherent improvement, run tests, play the real game using Playwright, inspect screenshots and behavior, record observations, compare against the specification, propose specific fixes, and implement again. Prioritize a huge, connected, richly detailed original world with trees, flowers, grass, realistic streets, buildings, varied terrain and excellent exploration. Preserve working features. Commit and push worthwhile verified checkpoints to the existing repo, maintaining durable progress and evidence. Do not stop after a prototype, plan, single successful screenshot or individual milestone. Continue until mandatory gates are verified or a genuine execution/platform limit prevents progress; in that case leave an honest resume point. Begin now.
> **Time limit:** Stop active work by 2026-12-07 23:59 America/New_York. If requirements remain unverified, leave a truthful partial status and resume point rather than claiming completion.

## 19. Evaluator protocol (human)

For a fair model benchmark, record model name as displayed, reasoning setting, goal budget/time limits, available tools, starting commit, hardware, dependencies and any human interventions. Use identical baseline commits and spec for other models, separate branches to avoid interference. Do not provide manual fixes during the first run unless necessary for safety or access; log all interventions. Compare not only final score but time to first playable expansion, time to first full-world route, verified requirements over time, regression rate, useful commits, tokens/tool usage if exposed, visual before/after, and recovery after context compaction. Review actual game yourself from final SHA. The specification is intentionally demanding; a browser agent may not reach all targets in one run, and that gap is part of the benchmark.
