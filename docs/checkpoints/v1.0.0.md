# Corridor Sandbox — Progress and handoff

> Canonical operational checkpoint. Update at the end of every task or interrupted session. This file records observed implementation status, not aspirations.

## Current checkpoint (read first)

- Last updated: 2026-12-14T18:33:02+09:00
- Agent / model: Codex / GPT-6
- Branch / HEAD before checkpoint commit: `main` / `1d801a3`
- Last accepted task: Task 11 — State retention and full reset
- Current authorized task: Task 12 — Short stress test and v1.0.0 source release
- Overall status: READY_FOR_REVIEW
- Pending user review: Task 12 on hardware. Audio polish remains deferred.
- Recommended next task: None scheduled. Await release feedback.
- Run command: `npm run dev` (`http://127.0.0.1:5173`, use `npm ci` first on a fresh checkout)
- Blocking issues: none
- Important decisions / links: `docs/SPECIFICATION.md`; `AGENTS.md`; `docs/DECISIONS.md`; `docs/ASSETS.md`; `README.md`

## Task status

Use NOT_STARTED, IN_PROGRESS, BLOCKED, READY_FOR_REVIEW, ACCEPTED. Only mark ACCEPTED after explicit user acceptance. A passing build does not imply manual visual acceptance. If the user authorizes the next task, note whether this also explicitly accepted the previous one; otherwise keep review status visible.

| ID | Task | Depends on | Status |
|---|---|---|---|
| 00 | Bootstrap | — | ACCEPTED |
| 01 | Corridor and player | 00 | ACCEPTED |
| 02 | Entity and lifecycle foundation | 01 | ACCEPTED |
| 03 | PBR and lighting | 02 | ACCEPTED |
| 04 | Procedural props | 03 | ACCEPTED |
| 05 | Grab, drop and throw | 04 | ACCEPTED |
| 06 | Generic impact and damage | 05 | ACCEPTED |
| 07 | Glass and vending machine | 06 | ACCEPTED |
| 08 | Special props and lighting | 07 | ACCEPTED |
| 09 | Equippable sandbox tools | 08 | ACCEPTED |
| 10 | Soundscape and audio events | 09 | READY_FOR_REVIEW |
| 11 | State retention and full reset | 10 | ACCEPTED |
| 12 | Stress tests and release | 11 | READY_FOR_REVIEW |

## Latest validation

| Command / check | Status | Actual result / evidence |
|---|---|---|
| `npm.cmd run typecheck` | PASS | TypeScript, no diagnostics |
| `npm.cmd test` | PASS | 40/40 in 13 files |
| `npm.cmd run build` | PASS | Vite 734 ms, large chunk warning |
| `npm.cmd run test:e2e -- --workers=1` | PASS | Chromium 8/8 in 2.3 min, terminal color warning |
| `git diff --cached --check` | PASS | Checked each commit |
| Manual play | PENDING | User verified normal play through Task 11. Hardware performance pending |

## Open issues / decisions

- ISSUE-002 (DEFERRED by user). Tool effect sounds like a clank and glass shattering is barely audible. User plans to add audio assets later and authorized Task 11 without signing off on sound quality. No sound changes in Task 11.

- `ISSUE-001` (RESOLVED 2026-12-14): Installed Playwright Chromium (`npx playwright install chromium`) and ran `npm run test:e2e` outside sandbox; `e2e/smoke.spec.ts` passed (1/1 in 7.5s).
- Record unresolved compromises, deferred features, accepted deviations, and exact reproduction steps. Do not hide failures.

## Handoff log (append newest first)

### Task 12 — v1.0.0 source release (2026-12-14T18:33:02+09:00)

- Codex / GPT-6 on main from clean 7379f5a. User verified Task 11, requested brief stress testing and authorized publishing v1.0.0 source. No new dependencies. No deployment. README documents controls, build, limits and credits.
- 5ab31ca added live quality and look speed in index.html, main, lighting, renderer and HUD with F3 counters. f598155 skips shadows on broken fixtures and tests the preset change. 18d4a8b added e2e/stress.spec.ts and development impact routing in impacts and worldSession. 784c9d2 fixed relative audio URLs only. 1d801a3 set the package and lockfile version.
- Windows 11 x64, Chromium 160.0.8195.19, ANGLE Vulkan SwiftShader CPU rendering. Development build, 1920×1080 Medium, stationary view with flashlight, seven broken panes, bins spilled, fixtures broken, clock, TV and frames detached, vending stock released. At least 60 loose bodies explicitly woken per frame. Short run by request replaces the ten-minute soak.
- Initial npm.cmd run test:e2e -- stress.spec.ts --workers=1 passed. 15.23 s, 24 frames, 120 simulation steps. Median/p95 frame 666.6/699.9 ms, step 8.6/12.8 ms including synchronization, 240 dropped steps, 670 draw calls, 42330 triangles. All 316 loose objects retained, at least 209 awake.
- Final run in the full suite above. 15.10 s, 25 frames, 125 steps. Median/p95 frame 616.7/683.4 ms, step 9.0/13.7 ms, 250 dropped steps, 595 calls, 26842 triangles. Missed 30 FPS on software rendering, no GPU throughput claim. 316/316 loose objects retained, at least 205 awake. 370 entities, 327 dynamic bodies, 421 colliders, 170 geometries and 32 textures. All ten resets restored 78 entities, 32 fixed and 5 dynamic bodies, 136 colliders and 145 geometries/32 textures. These are renderer counts, not byte measurements. No page errors.
- Preview smoke via Vite preview() and Playwright Chromium on port 4173 with /?stress checked ready, Play, no console/page errors and no development API. Build output stays untracked. Hardware walkthrough pending. Run npm run preview after building, switch quality presets and check F3 while moving through the damaged scene. Sound quality remains ISSUE-002.

### Task 11 — State retention and full reset (2026-12-14T18:22:46+09:00)

- Codex / GPT-6 on main from clean 254d2a1. READY_FOR_REVIEW. No new dependencies. Task 10 validation was 39/39 unit and 7/7 Chromium, typecheck and build passed.
- 77e4e54 changed index.html, src/style.css, main.ts, ui/hud.ts, ui/inputController.ts and engine fixedStep, impactMarks and worldSession. R and the pause menu open confirmation. Pausing previously released carried objects. Ownership now persists. F3 shows broken panes and marks. Full reset clears dropped steps. Existing shell batches persist without expiry, and teardown clears them. Existing pause silences effects and suspends the single hum. Preferences survive reset.
- dec6bee updated tests/worldSession.test.ts, tests/impacts.test.ts and e2e/audio.spec.ts and equipment.spec.ts. npm.cmd test -- tests/worldSession.test.ts passed 2/2. Ten resets after spills and door motion matched initial IDs, relationships, poses, states, registry and Rapier counts. A sleeping shard retained pose and scene membership through walking away and back and woke on collision. Chromium covered both cancel paths, resume and confirmation. Full suite above includes existing clock, TV, light, glass, vending stock and attachment checks.
- README records tab lifetime and controls. Manual check pending. Run npm run dev, F3, move a chair, detach a prop, spill a bin and vending contents, damage glass, TV, clock and a light, leave wall marks and open the door. Walk away and return, disturb old debris, carry an object and press R then Esc. Resume and check ownership and poses. Confirm Reset Scene and verify spawn, restored lights and inventory, empty hands, no debris or marks, and one ambient loop on resume. Reload also starts fresh. Stop before Task 12.

### Task 10 — Soundscape and audio events (2026-12-14T18:12:43+09:00)

- Codex / GPT-6 on main, clean start 27a800f. a540dda recorded Task 09 acceptance and authorization. READY_FOR_REVIEW. No new dependencies.
- 335077c added 19 CC0 clips under public/audio and provenance in docs/ASSETS.md. 6c9ab2b added src/engine/audio/routing.ts and sound.ts, controls in index.html and src/main.ts, and cues in worldSession, glass, equipment, grab, props and specialProps.
- Play unlocks a single context. Pause suspends the hum and stops effects before reset. Camera orientation and position drive spatial playback. Grounded distance controls footsteps. Contacts below 3 points and repeats within 14 ticks are filtered. Eight contact slots share a twelve-effect budget. Can clatter uses floor proximity. Missing clips use simpler synthesized cues. No Web Audio means silent play.
- 2a38ddb added tests/audio.test.ts and e2e/audio.spec.ts. Full commands and results above. Chromium verified gesture unlock, suspend, mute, reset, single ambience and silent gameplay fallback. Sound quality and direction remain unverified.
- Run npm run dev, click Play with headphones, walk then stop against a wall. Turn and move away from falling cans or a swinging door. Check direction, distance, quiet settling, glass, bin spills, light failure, tools and flashlight. Press Esc, adjust volume, mute, reset and resume. Unmute and confirm a single hum returns. Await user feedback before Task 11.

### Task 09 — Equipment revisions (2026-12-14T18:01:49+09:00)

- Codex / GPT-6, main, clean start 525cd4a. User requested a longer bat following the blue reference arc and one gun replacing the orb. ACCEPTED by user.
- `c001751` changed `src/entities/tools.ts`, `src/entities/sidearm.ts`, `src/engine/entities/types.ts`, `src/ui/hud.ts` and `index.html`. Longer tapered bat, taller rack and a fictional handgun with the existing sandbox interaction. See ADR-004 and ASSETS.md. No new dependencies.
- `c49eae7` changed `src/engine/interaction/equipment.ts`, `grab.ts`, `src/engine/rendering/batSwing.ts`, `toolView.ts` and `renderer.ts`. A 0.66-second swing travels right to left with a high center and low recovery. Contact checks the live view at 38% of the cycle. Pause and drop cancel pending contact.
- `3adea0b` updated `tests/equipment.test.ts` and `e2e/equipment.spec.ts`. Initial targeted `npm.cmd test -- tests/equipment.test.ts` passed 7/7. `npm.cmd run test:e2e -- equipment.spec.ts` passed 2/2. Added cancellation coverage and reran the full suite above. Reviewed Chromium medium shelf and equipped views at 900×600 and six swing frames at 960×540 in `test-results/equipment-*/`. Projection assertions cover 3:2, 16:9 and 21:9.
- Manual review pending. Run `npm run dev`, turn left at spawn, equip with Q and check the LMB sweep against the blue sketch, then drop and inspect the second item. Reset and confirm both return to the shelf. User accepted the revisions and authorized Task 10.

### Task 09 — Equippable sandbox tools (2026-12-14T17:50:36+09:00)

- Codex / GPT-6, main, clean start f7aa4ba. User accepted Task 08 and authorized Task 09 only (d01dd8c). READY_FOR_REVIEW.
- Feature `51cb701`. `src/entities/tools.ts` and `src/worlds/corridor/descriptors.ts` add a shelf left of spawn at (-2.24, 0.91, 9.45). `src/engine/entities/types.ts`, `src/engine/interaction/grab.ts` and `equipment.ts` enforce exclusive ownership. The same entity and mesh move from shelf to overlay and back to dynamic play. A blocked drop keeps the tool equipped. Pausing retains equipment and prevents use. Reset restores both tools.
- `src/engine/physics/impacts.ts` routes first-hit queries into existing component rules, deferred commands and marks. Bat uses close-range stylized contact and orb uses an instantaneous pulse. Both have unlimited uses with animation cooldowns. `src/engine/rendering/renderer.ts`, `toolView.ts`, `src/main.ts`, `src/ui/inputController.ts`, `src/ui/hud.ts`, `index.html` handle first-person poses, contact rings, Q, LMB and F3 equipped ID.
- Tests `d373d09`. `npm.cmd test -- tests/equipment.test.ts` initially passed 5/5, then added repeat-use coverage. `npm.cmd run test:e2e -- equipment.spec.ts` passed 1/1. A rendering refactor left stale disposal references and initially failed typecheck, 25 unit tests and 3 browser tests. Corrected teardown to call the view disposer. Final results above.
- Reviewed Chromium medium 900×600 screenshots under `test-results/equipment-*/` (rack.png, bat.png, pulse.png). Final equipment test took 10 s. Original assets recorded in ASSETS.md, no new dependencies.
- Manual review pending. Launch `npm run dev`, look left and aim at the shelf. Q equips, LMB uses, Q drops. Try each tool on nearby props and glass, test a blocked drop against a wall, retrieve the tool, pause and reset. Confirm shelf restoration and F3 ownership. Task 10 awaits acceptance and authorization.

### Task 08 — Prop refinements (2026-12-14T17:38:12+09:00)

- Codex / GPT-6, main, clean start e891f20. User requested richer bins, vending and fluorescent fixtures and questioned the test panel. ACCEPTED. User approved proceeding to Task 09.
- `efc440d` moved panel-01 from `src/worlds/corridor/descriptors.ts` into `tests/impacts.test.ts`. `tests/corridorInventory.test.ts` checks absence in normal play.
- `2aa4486` and `242d259` changed `src/entities/props.ts`, `src/entities/litter.ts`, `src/entities/specialProps.ts`, `src/engine/rendering/lighting.ts`, `src/engine/state/worldSession.ts` and `tests/specialProps.test.ts`. Open compound baskets hold six varied scraps including a cup. Packed litter becomes physical on tipping or damage. Twin tube fixtures have sockets, reflectors and cylindrical fragments.
- `848bc41` added `src/entities/vendingDetails.ts` and updated props, canvasLabels and worldSession. Four fictional labels, metal lids, tabs, shelf codes, keypad, reader, pickup flap, vents and cooling graphics. Controls are decorative. See ADR-003 for bounded cabinet damage. Original assets in ASSETS.md. No new dependencies.
- `96842a6` updated `tests/glass.test.ts` and added `e2e/props.spec.ts`. `npm.cmd test -- tests/specialProps.test.ts` passed 5/5. `npm.cmd test -- tests/glass.test.ts` initially failed two old intact-housing assertions. Updated expectations to require visible damage, bounded movement, intact collision, majority spill and reset. Rerun passed 3/3. `npm.cmd run test:e2e -- props.spec.ts` passed 1/1. Final full suite above. Reviewed Chromium medium 800×600 images in `test-results/props-*/` (bin, lamp, vending, labels, crushed PNGs, 6.4 s test).
- Manual review pending. Run `npm run dev`, look down into the bins, tip one, inspect the ceiling tubes and break one fixture. Check the west wall opposite the TV is clear. Inspect the machine, throw a chair at it, retrieve a spilled can and reset. User accepted Task 08 and authorized Task 09.

### Task 08 — Special props and dynamic lights (2026-12-14T17:19:06+09:00)

- Codex / GPT-6, main, clean start at 941e0c8. User confirmed Task 07 works well and authorized Task 08 only (7eb64b1). READY_FOR_REVIEW.
- Feature `cf66fc9`. `src/entities/props.ts`, `src/entities/specialProps.ts`, `src/engine/destruction/glass.ts` handle independent covers, detachable frames, clock and TV, impact detachment of mounted extinguishers, tipping/damaged bins (six scraps), fixture failure (eight diffuser pieces). The clock starts at 10:10 and advances with simulation time. The TV signal moves until the screen blanks. Damage thresholds are game impulse points, 9 for clock/TV, 14 for mounts, 7 for lights, 12 for bins. Bins also spill past 60 degrees.
- `src/engine/entities/types.ts`, `src/engine/interaction/grab.ts`, `src/engine/state/worldSession.ts`, `src/main.ts`, `src/ui/inputController.ts`, `src/ui/hud.ts` support picking up fallen frames, E on a 90-degree door (waits on blocked opening, reopens on blocked closing), F for a player-directed spotlight and reset cleanup.
- Tests `e11b751`. `npm.cmd test -- tests/specialProps.test.ts` passed 5/5. `npm.cmd run test:e2e -- lighting.spec.ts` first encountered an existing Vite process, then sampled outside an undersized canvas. Reused the server outside the sandbox and explicitly sized the canvas. Final suite above passed. No new dependencies or external assets.
- Chromium, medium, 800×600, 4.1 s lighting test. Reviewed `test-results/lighting-*/intact.png`, `broken.png`, `torch.png` generated by `e2e/lighting.spec.ts`. Mean weighted RGB in a fixed floor region was 84.8, 53.9 and 59.1 respectively. Controlled test uses a scripted physical impact and flashlight toggle. Screenshots regenerate on test runs.
- Manual review pending. Run `npm run dev`. Throw a prop at a ceiling light with F off, check neighboring lights and debris, then use F. Strike a frame and pick up its backing. Watch the clock hands and moving TV signal before hitting each. Tip a bin, use E on the far door from both sides and obstruct closing. Esc → Reset Scene should restore mounts, lighting, contents and door. Task 09 awaits acceptance and authorization.

### Task 07 — Glass and vending machine (2026-12-14T08:24:14+09:00)

- Codex / GPT-6, main, clean start at a35e13c. User confirmed Task 06 and authorized Task 07 only (200ddf5). ACCEPTED by user.
- Feature `92ef40c`. `src/engine/destruction/glass.ts` and `src/engine/state/worldSession.ts` bind one-shot glass responses at severity 10. Remove intact collision, hide the pane, retain its ID and emit a typed glass-break event for future audio. Per-pane seeded triangular prisms share rendering resources and use convex colliders, 48 per window and 24 for the machine. Shards persist until reset and exclude player contact.
- `src/entities/props.ts` adds frame colliders, separate casing and shelves, and dims the display on fracture. Four low-friction shelves slope toward the opening at 0.32 radians. VENDING_RELEASE_COLUMNS defaults to six. The original 24 cans unlock in place and slide under gravity. `src/engine/interaction/grab.ts` permits pickup of loose cans.
- Tests `e2746fd`, `tests/glass.test.ts`. Initial typecheck flagged an unused binding, corrected. Initial `npm.cmd test -- tests/glass.test.ts` failed 3/3 because Rapier reused the collider slot. Checked the original collider's validity, registry mapping, opening and lightwell directly. `npm.cmd test -- tests/glass.test.ts --silent=false` passed 3/3, with 22/24 cans outside after throwing the extinguisher and 24/24 after throwing the chair at 240 steps. Final suite above also checks repeat hits, retrieval, throwing and reset.
- User confirmed the feature works well. Run `npm run dev`, throw a chair or extinguisher at a left window. Inspect the frame and opening with F4, then throw through it toward the sealed lightwell. Hit the vending glass opposite the middle window, check the display dims and most cans spill. Pick up a can with E, throw with RMB, hit the machine again and check for duplicates. Reset via Esc and verify intact panes, restored stock and cleared debris.
- No dependencies or external assets added. User authorized Task 08.

### Task 06 — Generic impact and damage (2026-12-14T08:17:17+09:00)

- Codex / GPT-6 on main, clean start at febe1e0. ACCEPTED. User verified object collision debug output and successful orange panel experiment.
- Feature `a75f441`. `src/engine/physics/impacts.ts` samples Rapier 0.21 contact force magnitude (N) times the fixed timestep (s) as approximate impulse points. Ignore held props, self hits and values below 2. Keep strongest source/target/component hit per tick, with an eight-tick cooldown allowing threshold crossings. Queue one-shot component responses and recheck validity before applying.
- `src/entities/testPanel.ts` and `src/worlds/corridor/descriptors.ts` add an orange west-wall panel. At 16 points its face and collider disappear once. Frame and wall remain. No glass fracture or machine changes. `src/engine/rendering/impactMarks.ts` retains shell marks from 12 points in batches until reset. `src/engine/state/worldSession.ts` owns event and rendering lifecycle. `src/main.ts` and `src/ui/hud.ts` display the last four hits in F3.
- Tests `2a65540`, `tests/impacts.test.ts`. Initial `npm.cmd test -- tests/impacts.test.ts` passed 4/5. Chair struck face then frame on distinct ticks. Corrected assertion to count face hits separately. Full validation above includes chair and extinguisher throws, light bump, frame, settling, stale commands, missing mappings, reset and mark batches.
- Manual review confirmed. Launch with `npm run dev`, carry a chair past the final window to the orange panel on the left opposite the TV (z = -8). Enable F3 and F4. Nudge gently, then right-click to throw at the center from a few steps away. Check a single face break, retained frame, no resting spam and persistent marks after hard wall hits. Reset, check restoration and cleared history/marks, then repeat with the extinguisher.
- No dependencies or assets added. Task 07 authorized by user.

### Task 05 — Grab, drop and throw (2026-12-14T08:08:26+09:00)

- Codex / GPT-6, main at d35ae26. Verified clean start, Task 04 acceptance commit and inventory. User requested next eligible task only. ACCEPTED by user. Implementation `e974939`, tests `912cdaf`, standing local commit instructions in `AGENTS.md` at `f0c298b`.
- `src/engine/interaction/grab.ts` implements first-hit targeting within 2.6 m, one held prop, speed/acceleration caps, CCD, angular damping, collision and bounded throw. `src/engine/physics/playerController.ts` labels the capsule for ray exclusion. Existing character movement policy unchanged, held props still collide with player and world.
- `src/entities/props.ts` gives the mounted extinguisher a fixed body converted in place on pickup. `src/engine/state/worldSession.ts` handles stepping, render sync and teardown. `src/main.ts`, `src/ui/inputController.ts`, `src/ui/hud.ts`, `index.html`, `src/style.css` connect E/RMB, focus, pause release, hints and F3 held ID.
- `tests/grab.test.ts` covers reach, occlusion, detachment, ownership, drop, retrieval, throw, reset and pushing a chair against a wall for 180 steps then settling. Commands and results above. No new dependencies or assets.
- Manual review confirmed by user. Reproduction steps follow. Run dev server, click to play, aim at a chair, bin and extinguisher in turn. Press E, carry down the hall, turn against a wall and check for clipping or instability. E to drop, retrieve with E, right-click to throw, then retrieve again. Verify glass blocks selection and vending housing cannot be picked up. Check F3 held ID clears on Esc, resume and confirm release, then reset and confirm original placements and mount.
- Task 06 awaits authorization.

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
