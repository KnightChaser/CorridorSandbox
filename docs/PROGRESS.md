# Corridor Sandbox — Progress and handoff

> Canonical operational checkpoint. Update at the end of every task or interrupted session. This file records observed implementation status, not aspirations. Initial template; no implementation or tests have been performed.

## Current checkpoint (read first)

- Last updated: 2026-12-13T22:32:00+09:00
- Agent / model: Antigravity
- Branch / HEAD: `main` / `774daeb`
- Working tree: uncommitted Task 00 bootstrap files
- Last accepted task: Task 00 — Bootstrap
- Current authorized task: none
- Recommended next task: Task 01 — Corridor and player
- Overall status: ACCEPTED
- Run command: `npm ci` then `npm run dev` (`http://127.0.0.1:5173`)
- Blocking issues: `ISSUE-001` (Playwright E2E smoke test blocked in sandbox; requires `npx playwright install chromium` and local browser execution)
- Pending user review: none
- Important decisions / links: `docs/SPECIFICATION.md`; `AGENTS.md`; `docs/DECISIONS.md`; `docs/ASSETS.md`; `README.md`

## Task status

Use NOT_STARTED, IN_PROGRESS, BLOCKED, READY_FOR_REVIEW, ACCEPTED. Only mark ACCEPTED after explicit user acceptance. A passing build does not imply manual visual acceptance. If the user authorizes the next task, note whether this also explicitly accepted the previous one; otherwise keep review status visible.

| ID | Task | Depends on | Status |
|---|---|---|---|
| 00 | Bootstrap | — | ACCEPTED |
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
| `npm ci` | PASS | Added 52 packages cleanly from `package-lock.json` |
| `npm run typecheck` | PASS | `tsc --noEmit` exited with code 0 |
| `npm test` | PASS | `vitest run`: 1/1 passed (`tests/rapier.smoke.test.ts`, 138ms) |
| `npm run build` | PASS | `vite build` succeeded (`dist/` built in 1.02s) |
| Browser smoke test (`npm run test:e2e`) | BLOCKED | `ISSUE-001`: failed in 8ms and hung on `webServer` teardown in sandbox; requires `npx playwright install chromium` and local browser execution |
| GPU / audio / manual walkthrough | PASS | User verified `npm run dev` at `localhost:5173` in WebGL 2 desktop browser |

## Open issues / decisions

- `ISSUE-001`: `npm run test:e2e` failed in 8ms and hung on Playwright `webServer` teardown in the sandbox. Requires `npx playwright install chromium` and running in a local desktop environment with Chromium available.
- Record unresolved compromises, deferred features, accepted deviations, and exact reproduction steps. Do not hide failures.

## Handoff log (append newest first)

### Task 00 — Bootstrap (2026-12-13T22:30:00+09:00)

- Agent/model, branch, HEAD (actual), working tree: Antigravity, `main`, `774daeb`, uncommitted Task 00 bootstrap files
- Authorization and scope: Task 00 — Bootstrap only
- Status: ACCEPTED
- Implemented behavior: Pinned TypeScript/Vite/Three.js/Rapier3D/Vitest/Playwright starter; centralized `CORRIDOR_CONFIG` & `SIMULATION_CONFIG`; Rapier WASM initialization; WebGL 2 blank scene renderer with resize loop & cleanup; startup/error status overlay UI; unit smoke test & E2E smoke test; `README.md`, `docs/ASSETS.md`, `docs/DECISIONS.md`.
- Changed files (paths + reason): `.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `index.html`, `src/style.css`, `src/main.ts`, `src/worlds/corridor/config.ts`, `src/engine/physics/rapier.ts`, `src/engine/rendering/renderer.ts`, `src/ui/statusOverlay.ts`, `tests/rapier.smoke.test.ts`, `e2e/smoke.spec.ts`, `README.md`, `docs/ASSETS.md`, `docs/DECISIONS.md`, `docs/PROGRESS.md`.
- Tests: `npm ci` -> PASS; `npm run typecheck` -> PASS; `npm test` -> PASS (1/1); `npm run build` -> PASS; `npm run test:e2e` -> BLOCKED (`ISSUE-001`).
- Manual walkthrough: PASS (user verified `npm run dev` at `localhost:5173` in WebGL 2 desktop browser).
- Evidence: Terminal outputs recorded in `docs/PROGRESS.md`.
- Asset/license/dependency changes: Added runtime `three@0.187.0`, `@dimforge/rapier3d-compat@0.21.0`; dev `typescript@7.0.2`, `vite@8.4.2`, `vitest@5.1.2`, `@types/three@0.187.0`, `@types/node@26.6.12`, `@playwright/test@1.66.0`. No external assets.
- Decisions, deviations, known bugs and blockers: `ADR-001`, `ADR-002` in `docs/DECISIONS.md`; `ISSUE-001` (Playwright E2E blocked in sandbox).
- Next eligible task and prerequisites: Task 01 — Corridor and player (awaiting user authorization).
- User review / acceptance (quote or summarize actual instruction): User verified `localhost:5173` in WebGL2-capable desktop browser and authorized committing Task 00 progress.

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
