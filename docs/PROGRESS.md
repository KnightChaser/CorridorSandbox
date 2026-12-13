# Corridor Sandbox — Progress and handoff

> Canonical operational checkpoint. Update at the end of every task or interrupted session. This file records observed implementation status, not aspirations. Initial template; no implementation or tests have been performed.

## Current checkpoint (read first)

- Last updated: not yet started (use ISO 8601 timestamp with timezone)
- Agent / model: not recorded
- Branch / HEAD: not yet recorded
- Working tree: not inspected
- Last accepted task: none
- Current authorized task: none
- Recommended next task: Task 00 — Bootstrap
- Overall status: NOT_STARTED
- Run command: `npm ci` then `npm run dev` (planned; not yet available)
- Blocking issues: none known; local environment unverified
- Pending user review: none
- Important decisions / links: `docs/SPECIFICATION.md`; `AGENTS.md`

## Task status

Use NOT_STARTED, IN_PROGRESS, BLOCKED, READY_FOR_REVIEW, ACCEPTED. Only mark ACCEPTED after explicit user acceptance. A passing build does not imply manual visual acceptance. If the user authorizes the next task, note whether this also explicitly accepted the previous one; otherwise keep review status visible.

| ID | Task | Depends on | Status |
|---|---|---|---|
| 00 | Bootstrap | — | NOT_STARTED |
| 01 | Corridor and player | 00 | NOT_STARTED |
| 02 | Entity and lifecycle foundation | 01 | NOT_STARTED |
| 03 | PBR and lighting | 02 | NOT_STARTED |
| 04 | Procedural props | 03 | NOT_STARTED |
| 05 | Grab, drop and throw | 04 | NOT_STARTED |
| 06 | Generic impact and damage | 05 | NOT_STARTED |
| 07 | Glass and vending machine | 06 | NOT_STARTED |
| 08 | Special props and lighting | 07 | NOT_STARTED |
| 09 | Equippable sandbox tools | 08 | NOT_STARTED |
| 10 | Soundscape and audio events | 09 | NOT_STARTED |
| 11 | State retention and full reset | 10 | NOT_STARTED |
| 12 | Stress tests and release | 11 | NOT_STARTED |

## Latest validation

| Command / check | Status | Actual result / evidence |
|---|---|---|
| `npm run typecheck` | NOT_RUN | — |
| `npm test` | NOT_RUN | — |
| `npm run build` | NOT_RUN | — |
| Browser smoke test | NOT_RUN | — |
| GPU / audio / manual walkthrough | NOT_RUN | — |

## Open issues / decisions

- None recorded yet. Use IDs (e.g. ISSUE-001, ADR-001) and link to evidence.
- Record unresolved compromises, deferred features, accepted deviations, and exact reproduction steps. Do not hide failures.

## Handoff log (append newest first)

Copy this template for each checkpoint. Keep the latest summary concise enough to fit a small model context; move older long logs to `docs/checkpoints/` with links.

### Task NN — title (YYYY-MM-DDTHH:mm:ss±HH:mm)

- Agent/model, branch, HEAD (actual), working tree:
- Authorization and scope:
- Status: IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / ACCEPTED
- Implemented behavior:
- Changed files (paths + reason):
- Tests: command → actual outcome, including failures/not run:
- Manual walkthrough: exact steps + observed or pending results:
- Evidence: screenshot/profile/log paths, if actually produced:
- Asset/license/dependency changes:
- Decisions, deviations, known bugs and blockers:
- Next eligible task and prerequisites:
- User review / acceptance (quote or summarize actual instruction):
