# Corridor Sandbox — v1.1.0 Core Systems Refinement

## Current checkpoint

- 2026-12-14T18:56:44+09:00 · Codex / GPT-6 · main · clean start at v1.0.0 (`26e6a7a`)
- Authorized scope — Task 13 only, baseline and diagnostics. IN_PROGRESS. No v1.1 tasks accepted.
- Last accepted task — 11. Task 10 audio (ISSUE-002) and Task 12 hardware review remain READY_FOR_REVIEW. User authorized Task 13 with both pending.
- [Milestone contract](SPECIFICATION-v1.1.0.md) supplements [v1.0 contract](SPECIFICATION.md). Follow [AGENTS.md](../AGENTS.md), [decisions](DECISIONS.md) and [asset credits](ASSETS.md).
- [Complete v1.0 checkpoint and history](checkpoints/v1.0.0.md). No source differences from the release at start.
- Run `npm.cmd run dev` at http://127.0.0.1:5173. Next action — measure the existing workload. No blockers identified.

| Task | Dependency | Status | Evidence / commit |
|---|---|---|---|
| 13 Baseline and diagnostics | v1.0.0 | IN_PROGRESS | — |
| 14 Entity capabilities and lifecycle | 13 | NOT_STARTED | — |
| 15 Accumulated damage | 14 | NOT_STARTED | — |
| 16 Impact-aware glass fracture | 15 | NOT_STARTED | — |
| 17 Material-aware contacts | 16 | NOT_STARTED | — |
| 18 Audio mixer and routing | 17 | NOT_STARTED | — |
| 19 Audio asset upgrade | 18 | NOT_STARTED | — |
| 20 Persistent surface effects | 19 | NOT_STARTED | — |
| 21 Regression and release candidate | 20 | NOT_STARTED | — |

Statuses: NOT_STARTED / IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / ACCEPTED. User acceptance is explicit; a user-authorized next task may proceed with an outstanding review only if that is recorded. Do not silently mark accepted.

## Open issues / decisions

- ISSUE-002 (DEFERRED by user). Tool effect sounds like a clank and glass shattering is barely audible. User plans to add audio assets later and authorized Task 11 without signing off on sound quality. No sound changes in Task 11.

- `ISSUE-001` (RESOLVED 2026-12-14): Installed Playwright Chromium (`npx playwright install chromium`) and ran `npm run test:e2e` outside sandbox; `e2e/smoke.spec.ts` passed (1/1 in 7.5s).
- Record unresolved compromises, deferred features, accepted deviations, and exact reproduction steps. Do not hide failures.

## Handoff log
