# Corridor Sandbox — v1.1.0 Core Systems Refinement

## Current checkpoint

- 2026-12-14T19:05:43+09:00 · Codex / GPT-6 · main · clean start at v1.0.0 (`26e6a7a`), clean HEAD before checkpoint `cb06210`
- Authorized scope — Task 13 only, baseline and diagnostics. READY_FOR_REVIEW. No v1.1 tasks accepted.
- Last accepted task — 11. Task 10 audio (ISSUE-002) and Task 12 hardware review remain READY_FOR_REVIEW. User authorized Task 13 with both pending.
- [Milestone contract](SPECIFICATION-v1.1.0.md) supplements [v1.0 contract](SPECIFICATION.md). Follow [AGENTS.md](../AGENTS.md), [decisions](DECISIONS.md) and [asset credits](ASSETS.md).
- [Complete v1.0 checkpoint and history](checkpoints/v1.0.0.md). No source differences from the release at start.
- Run `npm.cmd run dev` at http://127.0.0.1:5173. Next eligible — Task 14 only after explicit authorization. [Baseline and hardware instructions](BASELINE-v1.1.0.md). Final report due at Task 21.

| Task | Dependency | Status | Evidence / commit |
|---|---|---|---|
| 13 Baseline and diagnostics | v1.0.0 | READY_FOR_REVIEW | 8f5702f, 48c98bb, 87bd0cb, cb06210 |
| 14 Entity capabilities and lifecycle | 13 | NOT_STARTED | — |
| 15 Accumulated damage | 14 | NOT_STARTED | — |
| 16 Impact-aware glass fracture | 15 | NOT_STARTED | — |
| 17 Material-aware contacts | 16 | NOT_STARTED | — |
| 18 Audio mixer and routing | 17 | NOT_STARTED | — |
| 19 Audio asset upgrade | 18 | NOT_STARTED | — |
| 20 Persistent surface effects | 19 | NOT_STARTED | — |
| 21 Regression and release candidate | 20 | NOT_STARTED | — |

Statuses: NOT_STARTED / IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / ACCEPTED. User acceptance is explicit; a user-authorized next task may proceed with an outstanding review only if that is recorded. Do not silently mark accepted.

## Latest validation

| Check | Outcome | Evidence |
|---|---|---|
| `npm.cmd run typecheck` | PASS | No diagnostics |
| `npm.cmd test` | PASS | 40/40, 13 files |
| `npm.cmd run build` | PASS | 359 ms, existing large chunk warning |
| `npm.cmd run test:e2e -- baseline.spec.ts --workers=1` | PASS | 1/1 in 1.6 min, headless Chromium, [JSON](checkpoints/task-13-software.json) |
| `npm.cmd run test:e2e -- --workers=1` | PASS | 9/9 in 3.0 min, including original stress test |
| Production preview | PASS | Chromium reached Play, no debug API with ?stress, no console or page errors |
| Hardware | INCOMPLETE | Targeted command with `--headed` closed during sampling at 48c98bb. No report. |
| Visual/audio/manual | PENDING | User hardware and listening reviews remain open |
| `git diff --cached --check` | PASS | Each local commit |

## Open issues / decisions

- Task 12 hardware review remains open. SwiftShader is software rendering. Neither the short captures nor the historical Task 12 run establishes hardware performance.

- ISSUE-002 (DEFERRED by user). Tool effect sounds like a clank and glass shattering is barely audible. User plans to add audio assets later and authorized Task 11 without signing off on sound quality. No sound changes in Task 11.

- `ISSUE-001` (RESOLVED 2026-12-14): Installed Playwright Chromium (`npx playwright install chromium`) and ran `npm run test:e2e` outside sandbox; `e2e/smoke.spec.ts` passed (1/1 in 7.5s).
- Record unresolved compromises, deferred features, accepted deviations, and exact reproduction steps. Do not hide failures.

## Handoff log

### Task 13 — Baseline and diagnostics (2026-12-14T19:05:43+09:00)

- Codex / GPT-6, main. Verified HEAD and peeled tag at 26e6a7a with an empty diff. No user changes. User authorized only Task 13. No push, tag or release.
- ec16834 linked the milestone from AGENTS.md, imported the two supplied docs, archived the entire v1.0 progress file and initialized this checkpoint. Pre-instrumentation validation passed as recorded in the baseline.
- 8f5702f added timed phases in src/main.ts, engine diagnostics, impacts and worldSession, and extracted the shared e2e corridor fixture. 48c98bb added the baseline test. 87bd0cb added pointer-lock checks and early renderer logging after the failed headed capture. cb06210 recorded the report and hardware instructions.
- Short headless run retained all 316 loose items including 24 cans. Seven panes broke. Ten resets restored registry, world and renderer counts. No errors in the completed capture. Reproduce on hardware using the report before performance sign-off. No gameplay, fracture, damage, audio system, asset, dependency or ADR changes.
- Resume only on explicit user approval of Task 14. Read AGENTS.md, this checkpoint, the v1.0 invariants and the v1.1 global contract and Task 14. Start with the existing interaction eligibility and registry lifecycle tests. Keep outstanding reviews visible.
