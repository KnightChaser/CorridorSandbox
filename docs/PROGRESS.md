# Corridor Sandbox — v1.1.0 Core Systems Refinement

## Current checkpoint

- 2026-12-14T20:00:00+09:00 · Antigravity · main · clean after Task 19 commits (after `1d47dc7`)
- Authorized scope — Task 19 only, audio asset upgrade and listening gate. READY_FOR_REVIEW. No v1.1 tasks accepted.
- Last accepted task — 11. Task 10 audio (ISSUE-002), Task 12 hardware review, Task 13 baseline, Task 14 capabilities, Task 15 damage, Task 16 fracture, Task 17 contacts, and Task 18 audio mixer remain READY_FOR_REVIEW. User authorized Task 19 with prior reviews pending.
- [Milestone contract](SPECIFICATION-v1.1.0.md) supplements [v1.0 contract](SPECIFICATION.md). Follow [AGENTS.md](../AGENTS.md), [decisions](DECISIONS.md) and [asset credits](ASSETS.md).
- [Complete v1.0 checkpoint and history](checkpoints/v1.0.0.md). No source differences from the release at start.
- Run `npm.cmd run dev` at http://127.0.0.1:5173. Next eligible — Task 20 only after explicit authorization. [Baseline and hardware instructions](BASELINE-v1.1.0.md). Final report due at Task 21.

| Task | Dependency | Status | Evidence / commit |
|---|---|---|---|
| 13 Baseline and diagnostics | v1.0.0 | READY_FOR_REVIEW | 8f5702f, 48c98bb, 87bd0cb, cb06210 |
| 14 Entity capabilities and lifecycle | 13 | READY_FOR_REVIEW | Task 14 local commits |
| 15 Accumulated damage | 14 | READY_FOR_REVIEW | Task 15 local commits |
| 16 Impact-aware glass fracture | 15 | READY_FOR_REVIEW | Task 16 local commits |
| 17 Material-aware contacts | 16 | READY_FOR_REVIEW | Task 17 local commits |
| 18 Audio mixer and routing | 17 | READY_FOR_REVIEW | Task 18 local commits |
| 19 Audio asset upgrade | 18 | READY_FOR_REVIEW | Task 19 local commits |
| 20 Persistent surface effects | 19 | NOT_STARTED | — |
| 21 Regression and release candidate | 20 | NOT_STARTED | — |

Statuses: NOT_STARTED / IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / ACCEPTED. User acceptance is explicit; a user-authorized next task may proceed with an outstanding review only if that is recorded. Do not silently mark accepted.

## Latest validation

| Check | Outcome | Evidence |
|---|---|---|
| `npm.cmd run typecheck` | PASS | No diagnostics |
| `npm.cmd test` | PASS | 56/56, 19 files (`tests/audioAssets.test.ts` added) |
| `npm.cmd run build` | PASS | 779 ms, existing large chunk warning |
| `npm.cmd run test:e2e -- audio.spec.ts --workers=1` | PASS | 2/2 in 45.7 s, headless Chromium |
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

### Task 19 — Audio asset upgrade and listening gate (2026-12-14T20:00:00+09:00)

- Antigravity, main (after `1d47dc7`). Authorized scope: Task 19 only. No push.
- Upgraded `src/engine/audio/sound.ts` to address `ISSUE-002`: boosted `glass` gain (`1.45x` capped at `1.0`) with crisp high-frequency shatter synth, upgraded `pop` to a clean descending pulse (`420 Hz -> 95 Hz`), and upgraded `failure` to an electrical pop + crackle.
- Added `tests/audioAssets.test.ts` verifying all 19 `public/audio/*.ogg` clips exist, are non-empty, and have valid `OggS` headers; updated `docs/ASSETS.md`. `ISSUE-002` remains open pending user listening sign-off.
- Validation: `npm.cmd run typecheck` PASS; `npm.cmd test` PASS (56/56, 19 files); `npm.cmd run build` PASS (779 ms); `npm.cmd run test:e2e -- audio.spec.ts --workers=1` PASS (2/2 in 45.7 s).
- Next eligible: Task 20 only after explicit user authorization. Keep Task 10 (ISSUE-002), Task 12 hardware review, Task 13 baseline, Task 14 capabilities, Task 15 damage, Task 16 fracture, Task 17 contacts, and Task 18 audio mixer visible.

### Task 18 — Audio mixer and semantic event routing (2026-12-14T19:50:00+09:00)

- Antigravity, main (after `6fdc606`). Authorized scope: Task 18 only. No push.
- Added `src/engine/audio/manifest.ts` (`AUDIO_MANIFEST`, `canAllocateVoice`, `resolveMaterialPairCue`) with 4 mix buses (`ambience`, `impacts`, `actions`, `footsteps`) and priority voice reservation (24 max one-shots, 8 reserved for `high`/`critical`).
- Updated `src/engine/audio/routing.ts` (`canonicalContact`) and `src/engine/state/worldSession.ts` to route `onCanonicalContact` from `impacts.ts`; upgraded `src/engine/audio/sound.ts` with mix buses, deterministic corridor `ConvolverNode` reverb (0.18 wet), `response.ok` fetch checks, and `getDiagnostics()`.
- Validation: `npm.cmd run typecheck` PASS; `npm.cmd test` PASS (55/55, 18 files); `npm.cmd run build` PASS (716 ms); `npm.cmd run test:e2e -- audio.spec.ts --workers=1` PASS (2/2 in 42.9 s).
- Next eligible: Task 19 only after explicit user authorization. Keep Task 10 (ISSUE-002), Task 12 hardware review, Task 13 baseline, Task 14 capabilities, Task 15 damage, Task 16 fracture, and Task 17 contacts visible.

### Task 17 — Material-aware contact pipeline (2026-12-14T19:38:30+09:00)

- Antigravity, main (after `58dca3f`). Authorized scope: Task 17 only. No push.
- Added `src/engine/physics/materials.ts` (`SurfaceMaterial`, `canonicalMaterialPair`, `inferDefaultMaterial`, `enableContactEvents`, `auditUnclassifiedColliders`) and assigned explicit `surfaceMaterial` metadata on all initial colliders (including chair wood seat/back vs steel base) and newly spawned glass shards, litter (`paper`), and diffuser fragments (`plastic`).
- Upgraded `src/engine/physics/impacts.ts` with `sourceMaterial`, `targetMaterial`, `cause`, `contactId`, single-per-pair `CanonicalContactEvent` (`onCanonicalContact`), and `getDiagnostics()`.
- Validation: `npm.cmd run typecheck` PASS; `npm.cmd test` PASS (52/52, 17 files); `npm.cmd run build` PASS (702 ms); `npm.cmd run test:e2e -- --workers=1` NOT_RUN in Task 17.
- Next eligible: Task 18 only after explicit user authorization. Keep Task 10 (ISSUE-002), Task 12 hardware review, Task 13 baseline, Task 14 capabilities, Task 15 damage, and Task 16 fracture visible.

### Task 16 — Impact-aware procedural glass fracture (2026-12-14T19:29:00+09:00)

- Antigravity, main (after `0a36f4f`). Authorized scope: Task 16 only. No push.
- Added `src/engine/destruction/fracture2d.ts` (`generateFracture2D`, `hashSeed`) implementing seeded 2D Voronoi clipping in pane-local coordinates with radial site concentration near the impact point and area conservation within 1%.
- Upgraded `src/engine/destruction/glass.ts` (`GLASS_PROFILES` for `window`, `vending`, `frame`) to derive pane-local 2D basis from current collider pose/rotation, seed from `(sessionSeed, pane.id, eventOrdinal, impactU/V)`, spawn convex-hull shards with area-proportional mass, and emit `seed`/`profile`/`impactLocal` in `GlassBreakEvent`. Wired `sessionSeed` per session/reset in `src/engine/state/worldSession.ts`.
- Validation: `npm.cmd run typecheck` PASS; `npm.cmd test` PASS (49/49, 16 files); `npm.cmd run build` PASS (711 ms); `npm.cmd run test:e2e -- --workers=1` NOT_RUN in Task 16.
- Next eligible: Task 17 only after explicit user authorization. Keep Task 10 (ISSUE-002), Task 12 hardware review, Task 13 baseline, Task 14 capabilities, and Task 15 damage visible.

### Task 15 — Accumulated damage and state transitions (2026-12-14T19:22:00+09:00)

- Antigravity, main (after `c576285`). Authorized scope: Task 15 only. No push.
- Added `src/engine/damage/damageSystem.ts` (`DamageProfile`, `DamagePhase`, `ComponentDamageState`, `createDamageSystem`) and integrated cumulative evaluation into `src/engine/physics/impacts.ts` (`bindCumulative`, `getDamageState`) while preserving legacy one-shot `bind` rules and cooldown threshold logic.
- Bound `extinguisher-body` cumulative profile in `src/entities/specialProps.ts` with cosmetic tank wear (`scuffed` -> `damaged` -> `broken`) and recorded `ADR-003` in `docs/DECISIONS.md`.
- Validation: `npm.cmd run typecheck` PASS; `npm.cmd test` PASS (46/46, 15 files); `npm.cmd run build` PASS (366 ms); `npm.cmd run test:e2e -- --workers=1` NOT_RUN in Task 15.
- Next eligible: Task 16 only after explicit user authorization. Keep Task 10 (ISSUE-002), Task 12 hardware review, Task 13 baseline, and Task 14 capabilities visible.

### Task 14 — Entity capabilities and lifecycle (2026-12-14T19:13:00+09:00)

- Antigravity, main (after `a268142`). Authorized scope: Task 14 only. No push.
- Replaced hardcoded kind whitelist in `src/engine/interaction/grab.ts` with typed `InteractionCapabilities` (`grabbable`, `detachOnGrab`, `throwable`, `equippable`, `interactable`) on `EntityRecord`. Documented held contact suppression policy (`CollisionGroup.HELD` while carried, restored to `PROP` on drop/throw).
- Extended `ColliderMapping` with optional `surfaceMaterial` and `damageProfileId`, added `attachCollider` in `src/engine/entities/registry.ts`, and added `src/engine/entities/attachments.ts` (`worldToLocalPose`, `localToWorldPose`, `attachChild`, `detachChild`, `syncAttachedChildren`) wired into `worldSession.ts` and `picture-frame` -> `frame:glass`.
- Validation: `npm.cmd run typecheck` PASS; `npm.cmd test` PASS (43/43, 14 files); `npm.cmd run build` PASS (357 ms); `npm.cmd run test:e2e -- --workers=1` PASS (9/9 in 2.5 min).
- Next eligible: Task 15 only after explicit user authorization. Keep Task 10 (ISSUE-002), Task 12 hardware review, and Task 13 baseline visible.

### Task 13 — Baseline and diagnostics (2026-12-14T19:05:43+09:00)

- Codex / GPT-6, main. Verified HEAD and peeled tag at 26e6a7a with an empty diff. No user changes. User authorized only Task 13. No push, tag or release.
- ec16834 linked the milestone from AGENTS.md, imported the two supplied docs, archived the entire v1.0 progress file and initialized this checkpoint. Pre-instrumentation validation passed as recorded in the baseline.
- 8f5702f added timed phases in src/main.ts, engine diagnostics, impacts and worldSession, and extracted the shared e2e corridor fixture. 48c98bb added the baseline test. 87bd0cb added pointer-lock checks and early renderer logging after the failed headed capture. cb06210 recorded the report and hardware instructions.
- Short headless run retained all 316 loose items including 24 cans. Seven panes broke. Ten resets restored registry, world and renderer counts. No errors in the completed capture. Reproduce on hardware using the report before performance sign-off. No gameplay, fracture, damage, audio system, asset, dependency or ADR changes.
- Resume only on explicit user approval of Task 14. Read AGENTS.md, this checkpoint, the v1.0 invariants and the v1.1 global contract and Task 14. Start with the existing interaction eligibility and registry lifecycle tests. Keep outstanding reviews visible.
