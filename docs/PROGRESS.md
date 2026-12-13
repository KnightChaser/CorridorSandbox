# Corridor Sandbox — Progress and handoff

> Canonical operational checkpoint. Update at the end of every task or interrupted session. This file records observed implementation status, not aspirations. Initial template; no implementation or tests have been performed.

## Current checkpoint (read first)

- Last updated: 2026-12-14T07:56:00+09:00
- Agent / model: Antigravity
- Branch / HEAD: `main` / `c3ca5d4` (updating with Task 04 commits)
- Working tree: clean after Task 04 commits
- Last accepted task: Task 03 — PBR and lighting
- Current authorized task: Task 04 — Procedural props
- Recommended next task: Task 05 — Grab, drop and throw
- Overall status: READY_FOR_REVIEW
- Run command: `npm ci` then `npm run dev` (`http://127.0.0.1:5173`)
- Blocking issues: `ISSUE-001` (Playwright E2E smoke test blocked in sandbox; requires `npx playwright install chromium` and local browser execution)
- Pending user review: Task 04 visual/prop inspection (`http://127.0.0.1:5173`) and acceptance
- Important decisions / links: `docs/SPECIFICATION.md`; `AGENTS.md`; `docs/DECISIONS.md`; `docs/ASSETS.md`; `README.md`

## Task status

Use NOT_STARTED, IN_PROGRESS, BLOCKED, READY_FOR_REVIEW, ACCEPTED. Only mark ACCEPTED after explicit user acceptance. A passing build does not imply manual visual acceptance. If the user authorizes the next task, note whether this also explicitly accepted the previous one; otherwise keep review status visible.

| ID | Task | Depends on | Status |
|---|---|---|---|
| 00 | Bootstrap | — | ACCEPTED |
| 01 | Corridor and player | 00 | ACCEPTED |
| 02 | Entity and lifecycle foundation | 01 | ACCEPTED |
| 03 | PBR and lighting | 02 | ACCEPTED |
| 04 | Procedural props | 03 | READY_FOR_REVIEW |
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
| `npm run typecheck` | PASS | `tsc --noEmit` exited with code 0 |
| `npm test` | PASS | `vitest run`: 7 files, 10/10 tests passed (`rapier.smoke`, `fixedStep`, `playerController`, `entityRegistry`, `worldSession`, `assetsManifest`, `corridorInventory`) |
| `npm run build` | PASS | `vite build` succeeded (`dist/` built in 675ms) |
| Browser smoke test (`npm run test:e2e`) | BLOCKED | `ISSUE-001`: blocked in sandbox; requires `npx playwright install chromium` and local browser execution |
| GPU / audio / manual walkthrough | NOT_RUN | Pending user visual inspection of Task 04 procedural props in desktop browser |

## Open issues / decisions

- `ISSUE-001`: `npm run test:e2e` failed in 8ms and hung on Playwright `webServer` teardown in the sandbox. Requires `npx playwright install chromium` and running in a local desktop environment with Chromium available.
- Record unresolved compromises, deferred features, accepted deviations, and exact reproduction steps. Do not hide failures.

## Handoff log (append newest first)

### Task 04 — Procedural props (2026-12-14T07:56:00+09:00)

- Agent/model, branch, HEAD (actual), working tree: Antigravity, `main`, `c3ca5d4` (followed by Task 04 local commits), clean
- Authorization and scope: Task 04 — Procedural props only (user accepted Task 03 and authorized Task 04)
- Status: READY_FOR_REVIEW
- Implemented behavior: Reusable prop factories and `CanvasTexture` labels (clock face, TV screen, 3 frame prints, vending marquee); 3 chairs (dynamic compound colliders), 2 trash bins (dynamic), 1 extinguisher, 3 picture frames + independent glass, 1 wall clock, 1 TV, 3 window assemblies (frame + independent glass pane, replacing temporary barriers) with sealed exterior lightwell, 1 vending machine (housing + independent front glass + 24 visible bottles/cans), 1 far-end door, and 5 registered light fixtures.
- Changed files (paths + reason): `src/entities/canvasLabels.ts`, `src/entities/props.ts`, `src/worlds/corridor/layout.ts`, `src/worlds/corridor/descriptors.ts`, `src/engine/state/worldSession.ts`, `tests/playerController.test.ts`, `tests/worldSession.test.ts`, `tests/corridorInventory.test.ts`, `docs/PROGRESS.md`.
- Tests: `npm run typecheck` -> PASS; `npm test` -> PASS (7 files, 10/10 tests); `npm run build` -> PASS; `npm run test:e2e` -> BLOCKED (`ISSUE-001`).
- Manual walkthrough: Pending user inspection at `http://127.0.0.1:5173`.
- Evidence: Terminal outputs recorded above.
- Asset/license/dependency changes: None (all labels/faces are procedural `CanvasTexture`).
- Decisions, deviations, known bugs and blockers: `ISSUE-001` (Playwright E2E blocked in sandbox).
- Next eligible task and prerequisites: Task 05 — Grab, drop and throw (awaiting user acceptance/authorization).
- User review / acceptance (quote or summarize actual instruction): Pending.

### Task 03 — PBR and lighting (2026-12-14T07:52:00+09:00)

- Agent/model, branch, HEAD (actual), working tree: Antigravity, `main`, `4408d4f` (followed by Task 03 local commits), clean
- Authorization and scope: Task 03 — PBR and lighting only (user accepted Task 02 and authorized Task 03)
- Status: READY_FOR_REVIEW
- Implemented behavior: Procedural PBR `CanvasTexture` sets (sRGB albedo, linear roughness/bump) with world-scale UV repeats for floor tiles, wall panels, ceiling grid, and brushed metal trim; `QualityPreset` (`low`/`medium`/`high`, default `medium`); `PCFSoftShadowMap` enabled; 5 spaced overhead fluorescent light zones + alcove fixture with restrained `HemisphereLight` (`0.2`); architectural skirting/baseboard and window frame trim; static collision unchanged.
- Changed files (paths + reason): `src/assets/manifest.ts`, `src/engine/rendering/quality.ts`, `src/engine/rendering/proceduralTextures.ts`, `src/engine/rendering/lighting.ts`, `src/engine/rendering/renderer.ts`, `src/worlds/corridor/buildCorridor.ts`, `src/engine/state/worldSession.ts`, `tests/assetsManifest.test.ts`, `docs/ASSETS.md`, `docs/PROGRESS.md`.
- Tests: `npm run typecheck` -> PASS; `npm test` -> PASS (6 files, 9/9 tests); `npm run build` -> PASS; `npm run test:e2e` -> BLOCKED (`ISSUE-001`).
- Manual walkthrough: Pending user visual walkthrough at `http://127.0.0.1:5173`.
- Evidence: Terminal outputs recorded above.
- Asset/license/dependency changes: Procedural CC0-1.0 textures documented in `docs/ASSETS.md`; no new npm dependencies.
- Decisions, deviations, known bugs and blockers: `ISSUE-001` (Playwright E2E blocked in sandbox).
- Next eligible task and prerequisites: Task 04 — Procedural props (awaiting user acceptance/authorization).
- User review / acceptance (quote or summarize actual instruction): Pending.

### Task 02 — Entity and lifecycle foundation (2026-12-13T22:42:00+09:00)

- Agent/model, branch, HEAD (actual), working tree: Antigravity, `main`, `b5b32ac` (followed by Task 02 local commits), clean
- Authorization and scope: Task 02 — Entity and lifecycle foundation only (user accepted Task 01 playability and authorized Task 02)
- Status: READY_FOR_REVIEW
- Implemented behavior: 16-bit collision group bitmasks (`CollisionGroup`, `packCollisionGroups`); deferred `MutationQueue`; typed `EntityRegistry` with stable IDs, `colliderHandle -> entity` mapping, parent/child cascade cleanup, independent `damageState` & `mobilityState`, and stats; immutable `CORRIDOR_WORLD_DESCRIPTOR` with 4 dynamic test fixtures (2 boxes, 2 cylinders); resettable `WorldSession` (supports headless mode for tests) with `syncRender()`, `reset()`, and `dispose()`; `Reset Scene` button in pause overlay and entity/body/collider counts in `F3` debug HUD.
- Changed files (paths + reason): `src/engine/physics/collisionGroups.ts`, `src/engine/physics/mutationQueue.ts`, `src/engine/entities/types.ts`, `src/engine/entities/registry.ts`, `src/worlds/corridor/descriptors.ts`, `src/engine/state/worldSession.ts`, `index.html`, `src/style.css`, `src/ui/hud.ts`, `src/main.ts`, `tests/entityRegistry.test.ts`, `tests/worldSession.test.ts`, `docs/PROGRESS.md`.
- Tests: `npm run typecheck` -> PASS; `npm test` -> PASS (5 files, 7/7 tests); `npm run build` -> PASS; `npm run test:e2e` -> BLOCKED (`ISSUE-001`).
- Manual walkthrough: Pending user walkthrough at `http://127.0.0.1:5173` (verify dynamic test boxes/cylinders drop and settle, check `F3` entity/body/collider counts, click `Reset Scene` in pause menu).
- Evidence: Terminal outputs recorded above.
- Asset/license/dependency changes: None.
- Decisions, deviations, known bugs and blockers: `ISSUE-001` (Playwright E2E blocked in sandbox).
- Next eligible task and prerequisites: Task 03 — PBR and lighting (awaiting user acceptance/authorization).
- User review / acceptance (quote or summarize actual instruction): Pending.

### Task 01 — Corridor and player (2026-12-13T22:36:30+09:00)

- Agent/model, branch, HEAD (actual), working tree: Antigravity, `main`, `0427eb1` (followed by Task 01 local commits), clean
- Authorization and scope: Task 01 — Corridor and player only
- Status: READY_FOR_REVIEW
- Implemented behavior: Graybox 25m × 5m × 3.5m corridor with 3 west window apertures (translucent temporary barriers), far-end door aperture leading to a bounded alcove, static collision crate, and low crouch-clearance overhang; fixed 1/60s step runner (max 5 substeps, dropped-step counter, pause accumulator reset); Rapier capsule FPS controller (`WASD` normalized diagonal, `Shift` sprint, `Space` jump, `Ctrl` crouch with ceiling clearance check, clamped mouse pitch); pointer lock & blur pause; `F3` debug HUD and `F4` collider wireframe toggle.
- Changed files (paths + reason): `src/worlds/corridor/layout.ts`, `src/worlds/corridor/buildCorridor.ts`, `src/engine/physics/fixedStep.ts`, `src/engine/physics/playerController.ts`, `src/engine/rendering/debugColliders.ts`, `src/ui/inputController.ts`, `src/ui/hud.ts`, `index.html`, `src/style.css`, `src/main.ts`, `tests/fixedStep.test.ts`, `tests/playerController.test.ts`, `docs/PROGRESS.md`.
- Tests: `npm run typecheck` -> PASS; `npm test` -> PASS (3 files, 4/4 tests); `npm run build` -> PASS; `npm run test:e2e` -> BLOCKED (`ISSUE-001`).
- Manual walkthrough: Pending user walkthrough at `http://127.0.0.1:5173` (click to play, `WASD`, `Shift`, `Space`, `Ctrl` under overhang, `F3`, `F4`, `Esc`).
- Evidence: Terminal outputs recorded above.
- Asset/license/dependency changes: None.
- Decisions, deviations, known bugs and blockers: `ISSUE-001` (Playwright E2E blocked in sandbox).
- Next eligible task and prerequisites: Task 02 — Entity and lifecycle foundation (awaiting user acceptance/authorization).
- User review / acceptance (quote or summarize actual instruction): Pending.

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
