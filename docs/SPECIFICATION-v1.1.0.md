# Corridor Sandbox v1.1.0 — Core Systems Refinement

Status: proposed implementation specification (not implemented)
Baseline: KnightChaser/CorridorSandbox, tag `v1.0.0`
Baseline tree/commit returned by GitHub: `26e6a7a7c4e4eb48f21cc7636b79fc4f51d58919` (verify locally before starting; do not assume current HEAD matches).
Reference: https://github.com/KnightChaser/CorridorSandbox/tree/v1.0.0

## 0. Mission

Turn the existing functioning physics testbed into a more convincing, maintainable and measurable simulation. Improve the *quality of existing interactions* rather than add more environments or a new engine. The same pane should react differently to different hits; repeated impacts should produce meaningful cumulative consequences; a glass break should be acoustically distinct from a metal impact; displaced and damaged objects must retain their state until explicit reset.

This is an incremental specification. Keep `docs/SPECIFICATION.md` as the v1.0 contract; this document supersedes only the specific requirements explicitly refined below. Preserve existing controls, initial inventory, stable authored entity IDs, layout, equipment behavior, and accepted features. No gameplay changes outside the authorized task without approval. Work against the actual current repository, not an invented clean implementation. If the working tree differs from the tag, inspect and preserve user changes; record deviations.

### Scope boundary

In scope: profiling, capability-based entities, contact metadata, accumulated damage, impact-aware glass fracture, audio routing/mixing and local licensed sounds, persistent surface damage, performance/cleanup and regression testing. Minimal materials and geometry changes required to demonstrate damage and improve broken glass appearance are allowed.

Out of scope: Asset Studio, new asset package format, ECS framework dependency, engine migration, large GLB/PBR asset overhaul, photorealistic lighting overhaul, new level, NPCs, zombies, multiplayer, disk saves, realistic weapon or pressure-vessel simulation, full fluid simulation, general mesh fracture for every object, arbitrary structural destruction. No new weapons or changes to existing equipment mechanics except bug fixes required for regression. A future extinguisher effect or complex detachable parts may reuse this foundation but is not a v1.1 deliverable. Do not pre-build a generic game engine.

## 1. Verified baseline and audit map

Source observations from the v1.0.0 tag; the reviewer has not executed the game or listened to its audio. Recheck actual code before editing.

| Area | Baseline observation | Reference |
|---|---|---|
| Architecture | Three.js 0.187.0, Rapier compat 0.21.0, TS/Vite; typed registry, fixed steps, deferred mutation | `package.json`, `src/engine/entities/`, `src/engine/physics/` |
| Interaction | `grab.ts` checks an explicit list of five object kinds; equipment separate | `src/engine/interaction/grab.ts:17–27`, `equipment.ts` |
| Damage | One threshold and callback; matching rule deleted before callback; no general accumulator | `src/engine/physics/impacts.ts:24–58` |
| Contact | severity = summed force magnitude × timestep; directed pairs; cooldown; first solver contact; held contacts excluded | `impacts.ts:61–124` |
| Glass | rectangular 4-row grid, 3/6 columns, two same-size triangular prisms per cell; ID-only seed; impact data not passed to fracture; constant thickness/mass and CCD | `src/engine/destruction/glass.ts:25–112` |
| Props | 788-line factory file; per-kind special logic in switch; 24 cans, selected stock released, anchored cabinet leans on strong hit | `src/entities/props.ts`, `specialProps.ts`, `vendingDetails.ts` |
| Attachments | frame glass independently registered in world coordinates; currently shatters on mount detachment; ownership alone does not bind transforms | `props.ts:250–329`, `specialProps.ts:94–103` |
| Audio | 19 local Kenney OGGs; basic spatial panner, global synthesized hum, generic cues, kind-based routing, max 12 voices with 4 reserved slots, silent fetch fallback | `src/engine/audio/{routing,sound}.ts`, `docs/ASSETS.md` |
| Debris events | initial colliders with bodies enabled for contact force events in world build; dynamically created shards/litter do not explicitly enable those events | `worldSession.ts:190–196`, `glass.ts`, `specialProps.ts` |
| Surface marks | instanced small dark polygons, shell only, world coordinates | `src/engine/rendering/impactMarks.ts` |
| Sync | all registered entities visited each physics step; nonfixed bodies copied even if asleep; HUD stats computed each frame | `worldSession.ts:261–319`, `src/main.ts:148–192` |
| Release tests | recorded 40/40 unit/integration, 8/8 Chromium; audio quality ISSUE-002 deferred; GPU review pending | `docs/PROGRESS.md:39–66`, `README.md` |

Reported v1.0 stress: 1080p Medium, SwiftShader CPU rendering, 15.10 s, 25 frames, median/p95 frame 616.7/683.4 ms; median/p95 session step 9.0/13.7 ms; 595 draw calls, 26,842 triangles, 316/316 loose objects retained, 370 entities, 327 dynamic bodies, 421 colliders. Ten resets restored 78 entities, 32 fixed and 5 dynamic bodies, 136 colliders. These are historical measurements in repository documentation, not a GPU baseline or guaranteed counts after fracture improvements. The old `step` includes synchronization and other systems. Never compare software and GPU performance as if equivalent.

## 2. Global engineering contract

### 2.1 Preserve invariants

- Stable IDs for authored objects; unique deterministic child IDs within a session. Runtime Rapier handles are never persistent identifiers. Preserve registry ownership, safe deferred mutations and full reset. Distinguish ownership from physical attachment.
- World coordinates: meters, Y up, existing fixed 1/60 s physics step. Preserve current control mapping, pause/pointer lock and session-only retention. No physics catch-up while paused. Keep current pinned versions unless a concrete incompatibility and approval require changes.
- No object-specific special cases in generic physics/audio code merely to make one demo work. Use typed profiles and explicit capabilities. No speculative general-purpose abstraction; extract only shared behavior demonstrated by existing objects.
- No old physical debris or surface marks silently removed to improve performance. Temporary particles may expire but persistent fragments, stock, displacements and marks may not. Budget expensive new effects at creation; document any new action refusal/degraded-detail policy. Finite capacity is not infinite physical storage.
- Every behavior change must have a test or a reproducible manual scenario. No weakening old assertions without explaining replaced invariants. Do not change tests merely to pass. Maintain a usable build at each checkpoint. No blanket migration or major dependency upgrade.
- No paid assets, runtime hotlinks or unverified redistribution. Asset credits include exact original URL, creator, license/version, files, modifications, retrieval date; prefer CC0 or CC BY with proper attribution. Preserve existing notices. Repository has no application-code license; do not assign one without user direction.

### 2.2 Architecture evolution

Keep current paths/exports where callers/tests rely on them. Proposed modules (names adaptable with ADR):

```
src/engine/
  entities/       # registry, types, capabilities, attachment metadata
  physics/        # contact extraction, event normalization, fixed step
  damage/         # profiles, accumulation, transition dispatch
  destruction/    # pane frame, fracture geometry, shard spawn
  audio/          # manifest, material resolver, mixer, emitters, routing
  rendering/      # persistent marks, visual damage, renderer
  diagnostics/    # timings and reproducible development scenarios
src/entities/     # existing factories, selectively split complex props
```

Do not invent an ECS, event bus framework, DSL, custom asset format or generic editor. Keep `props.ts` public factory exports if useful; extract only coherent groups (vending, glass, movable props) while touched. Avoid mass file moves. Existing `GlassContext` can be narrowed/renamed incrementally; damage logic must not depend on Web Audio or DOM. Core geometry/damage tests should run without WebGL. Keep no-scene/headless code paths functional. No destructive debug API in production.

### 2.3 Explicit contracts (illustrative, refine against actual APIs)

- `InteractionCapabilities`: grabbable, throwable, equippable, interactable; eligibility also depends on mobility, ownership and target occlusion. Not every dynamic shard is grabbable.
- `ColliderMetadata`: entityId, componentId, surfaceMaterial, optional damageProfileId. Registry is source of truth; updates must follow collider lifecycle. Distinguish part vs entity IDs.
- `ImpactEvent`: preserve existing point, normal, severity, source/target and tick; add source component/material, target material, cause and unique contact/episode identity as needed; optional incoming direction from pre-step relative contact motion or existing game tool direction, explicit fallback. Normal is target outward; normal alone is not incoming velocity. No SI material-strength claim. One canonical contact identity for audio, directed target events for damage.
- `DamageProfile`: minimum event severity, accumulation response, transition thresholds, optional immediate-break threshold; no general real-world fracture strength claim. Runtime state per component (integrity or damage, phase, optional marks); `damageState` aggregate remains compatible with callers. Damage state is independent of mobility and functionality.
- Semantic events emitted only after committed state transition (e.g. `fracture`, `detached`, `deviceDisabled`, `contentsReleased`); audio may consume them but must not drive physics. Avoid duplicates when a single impact triggers both generic contact and semantic events.
- `GlassProfile`: bounded piece count, pane local frame, visual/physical thickness, fracture style, shared material, minimum area, optional cracked phase. Never assume every pane faces world X. A seeded 2D fracture generator must be testable independently of Three/Rapier objects.
- `SurfaceMark`: owner/part or static surface identity, local point and normal, size, variant, event ID; persistent until reset. The mark moves with its owner and is transferred/removed only under explicit structural changes (e.g. broken pane), not arbitrarily lost.

### 2.4 Agent loop and gates

Read `AGENTS.md`, top of `docs/PROGRESS.md`, this document's global invariants, task section, relevant source/tests and decision IDs. Use `git status --short`, `git log -5 --oneline`, `git rev-parse HEAD`, `git rev-parse v1.0.0` and inspect differences. Do not checkout/reset over user changes. Confirm only one task is authorized. At start record scope and status IN_PROGRESS. At completion run `npm run typecheck`, `npm test`, `npm run build`, targeted E2E plus full E2E where feasible. On Windows use `npm.cmd` if policy requires it. Record exact commands and outcomes; not-run and failures are explicit. Full E2E is mandatory at Task 21 unless explicitly waived by user. Do not treat screenshots, audio tests or synthetic stress as actual user acceptance.

Use existing standing authorization in v1.0.0 `AGENTS.md` for local coherent Conventional Commits; no push, release/tag publication, unrelated changes or destructive Git commands without authorization. Stage relevant files only; inspect diff; record actual hashes and remaining changes. If interrupted, record partial progress and the smallest safe resume action before context exhaustion if possible. Stop after one task; next task only on user authorization. `READY_FOR_REVIEW` is distinct from `ACCEPTED`. User may explicitly authorize proceeding with unresolved manual checks; retain those checks in release gates.

## 3. Development roadmap

| ID | Task | Depends on | Main outcome |
|---|---|---|---|
| 13 | Baseline and diagnostics | v1.0.0 | Comparable measurements and reproduction cases |
| 14 | Entity capabilities and lifecycle | 13 | Replace hardcoded interaction list; safe attachments/metadata |
| 15 | Accumulated damage | 14 | Repeated hits, independent part state, idempotent transitions |
| 16 | Impact-aware glass fracture | 15 | Variable, local-space, bounded fracture |
| 17 | Material-aware contact events | 16 | Typed contact material pair; new debris event coverage |
| 18 | Audio mixer and semantic routing | 17 | Prioritized sound, spatial emitters, reverb |
| 19 | Audio asset upgrade | 18 | Real sound library, audition and listening gate |
| 20 | Persistent surface effects | 19 | Local-space marks on moving and fixed props |
| 21 | Regression, profiling and v1.1.0 candidate | 20 | Verified release candidate; no publication without approval |

The order intentionally leaves material-aware audio after fracture so the sound system can consume the final break events. Basic contact metadata required by Tasks 15–16 may be added earlier, but full material routing belongs to Task 17. Scope estimates are not promises of model success.

## Task 13 — Baseline and diagnostics

Inspect the tag and current branch, record environment and test baseline. Do not redesign physics/graphics/audio. Create `docs/BASELINE-v1.1.0.md` with exact revision, installed versions, GPU renderer if available (privacy-friendly local report), browser/version, viewport, quality, scenarios, observed results and outstanding blockers. Archive historical v1.0 task log if necessary without losing it; add v1.1 statuses to top of PROGRESS. Preserve ISSUE-002.

Add a reproducible dev-only benchmark scenario and report format using existing stress harness (`e2e/stress.spec.ts`, `src/main.ts`, `worldSession.ts`, HUD). Distinguish render frame time, render submission CPU time (not GPU time), physics world step, contact routing, mutation, render synchronization and HUD overhead where practical. Measure with instrumentation enabled consistently; avoid console log per step. Existing software fallback may establish automated behavioral baseline only. Never claim GPU timers unless supported and actually measured.

Scenarios: intact stationary view, intact walkthrough, damaged corridor with all existing panes and stock released, a repeatable burst with 250+ loose physical objects (dev fixture if necessary), at least 50 concurrently awake bodies where feasible, ten reset cycles. Separate natural resting scenario from forced-awake stress. Warm up 5 s; capture >=30 s for hardware cases, short automated scenario as explicitly labeled. Record median/p95 frame/step, samples/duration, draw calls, triangles, body counts, dropped steps, renderer resource counts, audio event/voice counts when available. A short software run is allowed if slow, labeled. Provide command + manual steps for Kal's hardware; no GPU gate fabrication.

Acceptance: tests/build record actual outcomes; one repeatable baseline report; same workload reproducible by next agent; diagnostics do not alter production behavior; unresolved performance is recorded, not treated as measured GPU failure. If local GPU unavailable, proceed only with user acknowledgment or explicit authorization of next task; final hardware gate remains pending.

## Task 14 — Entity capabilities and lifecycle

Relevant: `entities/{types,registry}.ts`, `interaction/{grab,equipment}.ts`, `entities/{props,specialProps}.ts`, `worldSession.ts`. Replace grab's kind whitelist with typed capability lookup. Preserve existing pick range, occlusion, ownership, held collision policy and tool exclusivity. Assign current five grabbable kinds equivalent capabilities; avoid enabling arbitrary fragments/TV/clock unless user approved. Separate fixed, mounted, dynamic, held, equipped from damage. Add test fixture of a new kind with capabilities that works without grab-controller changes. Use registry helper for explicit per-collider metadata and registration lifecycle, including dynamically spawned bodies. Keep backward compatible defaults for old test fixtures or migrate them explicitly.

Audit attachments: parentId is ownership, not transform attachment. Ensure intact child parts follow movable parent when actually attached, and detached parts preserve world pose and stable identity. In particular do not let an intact frame glass remain floating at old position if new paths allow frame movement before fracture. Keep current frame-break behavior unchanged by default. Provide helper for world/local conversion and safe detach, not general-purpose joint system. Verify held contact suppression is deliberate; document policy for carry vs throw vs equipped use, do not silently change it. Split the vending or glass-related factories only if needed for coherent boundaries; no wholesale rewrite.

Acceptance: old controls and tests preserved; unknown kind with explicit grabbable flag can be picked up; fixed object with same visual cannot; raycast cannot pick through walls; attachments remain aligned after supported movement; detach/ownership/cleanup correctly update mapping; duplicate IDs rejected; reset still restores baseline; add tests for capabilities, registry metadata and attachment transforms. Manual: pick/drop/throw existing objects, equip/drop tools, open door, break and retrieve frame.

## Task 15 — Accumulated damage and state transitions

Relevant: `impacts.ts`, `mutationQueue.ts`, entity types, `specialProps.ts`, `props.ts`, `testPanel.ts`. Separate event extraction from damage resolution. Current one-shot threshold rules are insufficient: preserve compatibility for explicit one-shot rules but do not delete persistent damage handlers after first hit. Introduce per-component runtime damage with explicit state machine and normalized game units. Low noise/resting/support contacts do not accumulate. Separate contact episodes or cooldown/hysteresis: sustained resting contacts must not simulate repeated independent hits; legitimate repeated hits after separation must count. Preserve prior guarantee that a light tap does not mask a following threshold-crossing hit. Queue state changes safely; process in stable order, evaluate current state at commit, discard stale references, execute transition once. No reentrant break/spawn from collision callback.

Start with bounded profiles: legacy instant-break glass path (Task 16 replaces with configurable crack support), mounted/functional screen/fixture transitions, and one representative cumulative durable prop (extinguisher or chair, choose one and record). Add visible prototype damage to chosen prop (e.g. cosmetic wear states), not actual structural simulation. Keep heavy existing glass/window break and cabinet single-lean behavior, bin tipping/spill and old mount detachment semantics. Do not increase damage uniformly or assign universal health values. If one-shot glass breaks immediately, that is valid profile behavior. Avoid arbitrary true-to-life physical calibration. Preserve independent states: held + damaged, detached + intact, functional + scratched etc. Persistent marks generalized in Task 20.

Acceptance: no accumulation below profile minimum; separated repeated moderate hits accumulate and cross thresholds; severe single hit retains existing expected response; resting/heavy static contacts and repeated duplicates do not repeatedly degrade; rule remains available until terminal state; multiple queued hits in one step produce no duplicate children/events; reset restores state; no implicit repair on pickup/drop. Automated tests for these cases, invalidated mutation, stable tick and legacy paths. Debug shows component damage/phase in dev. Manual demonstrate chosen prop changing after several distinct impacts without losing mobility.

## Task 16 — Impact-aware procedural glass fracture

Replace uniform triangles in `glass.ts` with bounded fracture geometry in pane-local 2D coordinates. Keep fixed frame, correct opening, stable ownership and persistence. Do not solve real stress propagation. Use clipped Voronoi cells or jittered radial/polygon subdivision; choose a deterministic, testable algorithm. Prefer convex cells to simplify Rapier convex hulls. Use actual pane dimensions/orientation and current pose, not center captured once at bind time. For frame/rotated pane tests, derive local basis from model/collider transform; map world hit to local coordinates, project/clamp to pane bounds. Treat degenerate/outside/corner hits safely. Do not rely on the old `half.z` assumption. Vending forced break originating on housing must map to nearest valid location on its pane. Maintain visual/physical thickness consistency per profile (collider proxy tolerance documented). Use separate physics body per meaningful shard, mass proportional to represented area × thickness × game density; maintain reasonable minimum mass and use centroid local origin. Avoid triangle slivers, invalid polygons, overlapping spawn, unbounded random retries or invalid hulls. Bounded initial separation motion, using incoming direction if available, and target/body motion where appropriate. No real weapon/pressure-model fidelity.

Randomness contract: a session seed generated once on new run/reset, with fracture event seed derived from session seed, stable pane ID, event ordinal and local impact parameters; injectable explicit seed for tests/replay. Identical seed and same event input produce same geometry; default new session/reset should not lock the same pattern. Different impacts change pattern, not just rigid-body velocity. Avoid Math.random per vertex without seeded source. Do not change RNG results based on frame scheduling. Debug log seed, impact coordinates, profile, generated count. Do not promise identical Rapier trajectories across architectures.

Suggested profile budgets (initial game defaults; tune and document): large windows 32–64 physical shards, vending 18–36, picture frame 12–24; strictly bound max per pane and total per scene. Small decorative dust fragments may be transient only if distinct from persistent physical shards. No exact counts as universal test invariant. For glass appearance use shared material, subtle transparency/edge tint and highlights; avoid heavy per-shard screen-space transmission; no full glass shader overhaul. Optional visible cracked state for at least one selected profile before break, if practical, but immediate break is allowed for severe hits; no invisible blocked opening after fracture. Existing frame/glass interaction semantics remain. One fracture event per pane; atomic intact collider removal then spawn; preserve frame and world boundary. Keep stock release by gravity/incline and identity; no teleporting contents. Store original stock not selected for release consistently with cabinet transform or document intended fixed behavior.

Acceptance and tests:
- Pure polygon tests for several seeds, pane shapes, center/edge/corner, non-axis-aligned pane, impact on opposite faces. All polygons finite, inside bounds, positive area, valid hull, no significant interior overlap; total area within 1% of source pane before visual separation (or document tighter numerical tolerance); reject/merge tiny cells, never silently discard material coverage.
- Same seed/hit -> same geometry; distinct seeds and different impact locations -> measurably different layouts; near-impact cells statistically smaller for the chosen profile over fixed seed set. Test deterministic properties, not subjective image labels. Bound generation time and shard count.
- Runtime: correct pane alone breaks, frame and lightwell boundary retained, collider removed, shards collide/settle and persist, no duplicate spawn; vending stock released naturally, existing majority criterion passes; reset clears old shards and restores pane/stock. Replace old 48/24 exact shard assertions with profile bounds and event/registry consistency; update stress fixture without weakening retention.
- Manual screenshots before/after (center and corner impact, multiple resets) and walk around/revisit old shards. Show no regular grid pattern and no obvious intersection/explosion. If browser visual check unavailable mark pending.

## Task 17 — Material-aware contact pipeline

Relevant: collider mapping, `impacts.ts`, `glass.ts`, `specialProps.ts`, prop factories, shell/world construction. Add explicit surface types for glass, steel/painted metal, aluminum, plastic, rubber, wood, ceramic/concrete, paper/fabric and unknown; only distinctions used by current objects required. Prefer metadata per collider or part, not kind inference. Add fallback for unclassified fixtures; dev report count/missing IDs. Map floor/wall and chair legs vs seat, cans vs shelf, bin vs litter, extinguisher, screen/frames, lamps and shards. Preserve physics friction/mass unless separate documented regression-driven fix. Add contact-cause metadata (physical vs existing sandbox tool) and canonical contact identity. Normalize target outward normal, incoming relative direction where reliably obtainable, and severity in documented game units. Capture pre-step velocity or use explicit fallback; contact force × dt is an impulse-like proxy, not damage energy. Use strongest representative manifold contact; do not claim exact peak point from first solver contact. Handle solver ordering and normals in both directions.

Enable contact events on newly spawned debris/loose bodies using common registration policy, not only initial world build; verify against installed Rapier API. Tune threshold and sound aggregation so sleeping/resting fragments do not flood events. A dynamic-dynamic collision may route two directed damage events but only one canonical audio event; material pair should be order-insensitive for lookup except when sound behavior explicitly asymmetric. Add bounded diagnostic counters for produced, suppressed, merged events. Keep damage and audio thresholds separate. Do not accidentally suppress meaningful later stronger contacts; preserve no-damage-while-held policy unless explicitly changed. Do not enable heavy contact events for everything indiscriminately; profile.

Acceptance: metal/ceramic vs glass/ceramic vs aluminum/metal resolved; shard-to-floor, can-to-can, litter collisions observable where appropriate; no duplicated audio candidate for reversed pair; invalid handles safe; resting collisions quiet; multiple actual contacts distinguishable; old damage tests pass. Tests for rotated normal, metadata lifecycle, spawned debris contact, held exclusion, cooldown and directed/canonical event split. Manual debug inspect contact material pairs and intensity for existing objects.

## Task 18 — Audio mixer and semantic event routing

Relevant: `src/engine/audio/{routing,sound}.ts`, `worldSession.ts`, `specialProps.ts`, `glass.ts`, existing audio E2E. Preserve user-gesture unlock, mute/volume settings, pause/resume, no-audio fallback and reset. Refactor only enough to make the new mixer testable. Existing clips remain usable; actual sound acquisition belongs to Task 19.

Implement:
- Typed semantic cue families: impact, glass fracture, shard landing, stock clatter, footstep, landing, grab/drop, door, existing fictional tool feedback, device failure, ambience. A glass-break event is not the same as an intact-glass tap. Gameplay state commits before semantic sound event dispatch. One canonical physical contact audio candidate per collision. Separate high-priority fracture cue from aggregated subsequent debris impacts, rather than playing every solver event.
- Local manifest with variants, category, gain range, pitch range, priority, spatialization, attenuation and optional looping. Use injected RNG for tests; controlled variation, no excessively artificial pitch changes. Asynchronous loading/decode states (pending/ready/failed), check HTTP status, cache buffers, record failed files. Graceful synth fallback with diagnostics; do not silently treat missing key release samples as acceptable.
- Mix buses for ambience, impacts, actions, footsteps and master, plus dry/wet reverb routing. Web Audio PannerNode for world emitters, listener updated from world camera transform. Player-local feedback can be nonspatial or close-range as appropriate. Use bounded voice manager with priority, distance, severity and recency; reserve capacity for critical fracture/action sounds; do not allow a burst of tiny fragments to starve a major break. Suggested 24 concurrent one-shots maximum, tunable after profiling; separate small loop budget. Stop/disconnect nodes and cleanup callbacks safely. Avoid repeated node allocation for persistent emitters.
- Short indoor corridor reverberation via `ConvolverNode` and licensed or generated impulse response; modest dry/wet mix, adjustable for comparison. No exact acoustic simulation claim. Reverb tail bounded; pause/reset must not leak prior-scene sounds. Occlusion through walls is optional and deferred unless inexpensive; no geometry-wide raycasts for every voice every frame.
- Spatial emitters tied to intact lights and vending machine power state; emitter gain fades/stops when device turns off. Keep non-device room ambience independent. Handle reset exactly once per emitter; never stack duplicate loops. For moving emitters follow entity transform. Hum need not reproduce a specific electrical device exactly.
- Footsteps based on actual grounded displacement, surface and stance; distinguish landing from step, avoid steps while stationary/airborne. Sliding/rolling sound is optional unless sustained contacts can be detected robustly; avoid adding noise for resting objects.
- Debug: loaded/failed samples, current voices, active emitters, suppressed/merged events, cue/variant recently played, audio context state; dev-only audition controls can be a simple debug panel or route, not Asset Studio. No microphone permission or remote service.

Acceptance: test audio routing and priority with fake/testable mixer; glass break remains audible under simulated debris saturation; contact pair emits once; missing files report fallback; loop bound and one-shot bound respected; mute, pause/resume and reset restore exactly intended emitters; destroyed fixture no longer emits its own hum; silent fallback does not stop gameplay. Extend `e2e/audio.spec.ts` for lifecycle and mocked event observation. Actual listening is mandatory in Task 19, not inferred from node creation.

## Task 19 — Audio asset upgrade and listening gate

Close or explicitly defer ISSUE-002 based on actual listening, not just successful decoding. Locate locally downloadable, redistribution-compatible effects using CC0-first sources (e.g. Kenney, Freesound with individual license verification). CC BY is permitted with complete attribution; avoid unclear license, NC/ND/restricted packs, proprietary game sound extraction, unofficial reuploads and runtime streaming. Do not scrape login-protected sources or use credentials. If downloading is blocked, record exact candidate URLs and requested manual action; implement manifest/fallback but do not claim audio quality gate passed. Preserve original files where useful and record edited versions in ASSETS. No need to ship original lossless masters if licensed source and transformation are documented.

Minimum sound palette (counts are initial target variants, not excuse to fabricate or duplicate samples):

| Cue family | Target | Audible character / scenario |
|---|---:|---|
| Large glass fracture | 3 | Distinct initial brittle break, not generic metallic clank |
| Small glass / shards | 3 | Light scattering/tinkling after fracture |
| Metal vs hard floor | 3 | Heavier contact and light taps selected by event severity |
| Can / aluminum clatter | 3 | Multiple contacts with meaningful variation, aggregated |
| Plastic / wood / soft impact | 2 per used category | Distinguishable material response |
| Hard floor footsteps | 4 | Natural cadence, landing distinct if sample available |
| Door / grab / drop | 2 where available | Existing samples retained if suitable |
| Fixture failure | 2 | Brief failure cue, then local hum stops |
| Existing sandbox tool cues | 2 per tool where suitable | Distinct game feedback; no change to tool mechanics |
| Ambient loops | 1 per device category + room | Seamless, subtle and independently controllable |

Prefer appropriate mono source clips for spatialized world effects, consistent sample format and normalized perceived loudness (not normalize every clip to equal peak). Avoid clipping, over-loud default gain, abrupt loop seams, excessive compression, repetitive cadence. Trim unnecessary silence while preserving tails. Log source, author, license, file mapping, transformations and verified playback. Test local relative URLs under dev and production preview; check every required manifest entry is actually present and decodes, not just fetched. Maintain fallback for unsupported Web Audio, not as default replacement for known missing content.

Listening checklist: use a normal listening volume; compare old vs new on the same scene. Walk and stop; throw chair and can; break glass close/far; break vending glass and hear separated onset and clatter; turn a fixture off by damage and hear local loop fade; compare dry vs wet reverb; pause/resume and reset; verify no constant noise from resting debris. Kal must approve quality or explicitly defer defects. Record any missing samples, licensing issue, playback issue or subjective dissatisfaction. Automated tests do not certify sound quality.

Acceptance: all required manifest entries verified or documented blocked; audio test suite passes; no clipping/overwhelming bursts in reviewed scenes; audible event differences and relative spatial cues; no orphaned loops; clear listening report and pending user sign-off if agent cannot listen. No additional visual/gameplay features.

## Task 20 — Persistent surface effects

Relevant: `impactMarks.ts`, registry, contact metadata, damage system, world reset. Replace shell-only dark-circle marks with a modest reusable surface mark service. No full texture painting engine or generalized liquid/powder simulation. Preserve existing wall marks and their retention. Use small procedural or licensed decal textures for scuffs, paint chips, scratches, material-dependent impact marks; aim for visually distinct, irregular variants and orientation/scale variation. For brittle surfaces use crack overlay only if it remains consistent with actual break state; remove/transfer explicitly when the surface itself is replaced.

- Static surfaces may use existing instanced batches or atlas. Moving entities use owner/part-local points and normals (correct world/local transforms including nonuniform scale) or a child decal group. Maintain entity/part ID and event identity; follow pose on grab/drop/throw. Ensure marks do not float, clip through opposite surfaces, z-fight or show on nearby unrelated geometry. Do not mutate shared material so that damaging one object damages all copies. Use selective mesh projection or simple surface-conforming marks as appropriate; document limitations on curves.
- Introduce bounded variety and per-event cost. Batch shared static marks; reuse textures/materials; profile dynamic marks. No TTL for persistent marks, no silent eviction. If stress budget exhausted, use explicit warning and user-approved future-event reduction or a visible action refusal; do not delete old effects. Prefer aggregated masks in future if warranted, but not required for v1.1.0.
- Distinguish structural damage from cosmetic marks; only meaningful events create marks, not continuous rest. Do not generate redundant marks twice from two directed contact events on same surface. A separate local mark per legitimately damaged target is allowed. Mark cleanup on reset and explicit part ownership changes; keep detached object's own marks where supported.
- Apply first to corridor shell, extinguisher or chair (the cumulative representative from Task 15), vending housing and one other relevant prop. No need to implement complex deformation or fluid deposits for every object. Existing damage states remain source of truth. Add a material/mark profile table and dev count by owner.

Acceptance: two impacts leave distinct marks on shell and representative movable prop; mark follows moving/rotated entity, does not appear on another copy; survives walk-away, pause, sleep and pickup; subsequent impacts add rather than replace prior marks; no ghost marks at original world location; after reset all marks are gone and initial visual restored. Test world/local transform, ownership, repeated event idempotence, shared resources, batch rollover, reset, and no-scene mode. Manual screenshots of same prop before/after movement and reset. Keep explicit limitations for unimplemented powder/wetness/footprints.

## Task 21 — Regression, profiling and v1.1.0 candidate

No new features. Re-run baseline scenarios using same GPU/browser/resolution/preset and diagnostic definitions where possible. Record differences if workload changed by fracture count; report actual object counts and compare both matched-count stress and natural gameplay. Compare software only to equivalent software, hardware only to comparable hardware. Use warmup and >=30 s measurement per hardware scenario; target 10-minute soak and ten resets on user hardware, with short automated test labeled separately. Explicitly report unmeasured GPU, audio or user review. Do not quietly replace a long test with a short one.

Optimize measured bottlenecks only. Likely candidates from v1.0: separate render synchronization from repeated physics substeps (interpolation optional, no writes into physics); avoid repeated registry allocations and copying unchanged sleeping poses, ensuring wake/detach/reset still update; throttle hidden HUD diagnostics; share geometries/materials; use instancing for identical cans, geometry buckets or batched meshes for unique shards where worthwhile (arbitrary unique Voronoi geometry is not one InstancedMesh); avoid global CCD; reduce shadow work within quality presets; cap audio voice churn; never cull physics state by deleting objects. Validate actual transparency sorting when batching glass; accept simpler rendering if correct and measured. No architecture migration or unapproved dependency changes. No fabricated FPS or VRAM measurements.

### Final acceptance gates

| Gate | Required evidence |
|---|---|
| Build & type safety | `npm ci` on clean checkout if feasible; `npm run typecheck`, `npm test`, `npm run build` pass; record exact results and warnings |
| Browser regression | Full `npm run test:e2e -- --workers=1`, production `npm run preview` smoke; existing control, equip, light, stock, reset and audio paths work; no new uncaught errors |
| Glass | Multiple seeds/impact positions show visibly different fracture; geometry invariants and correct collision opening; debris survives sleep and wakes on relevant contact |
| Damage | Repeated distinct impacts accumulate on representative object; terminal transitions occur exactly once; legacy one-hit rules retained where defined |
| Audio | Required local samples decoded, distinct layered fracture/contact cues, working priority/room reverb and individual emitters; user listening sign-off or explicit written deferral |
| Surface effects | World/local marks retained, follow moving object, reset clears |
| Persistence | All spawned physical debris/stock and retained marks accounted for; ten resets restore initial ID set, collider/body counts, device state, owned resources, player state, no duplicate audio/RAF/input; allow legitimate cache warmup; report counts not inferred bytes |
| Hardware | 1080p Medium target 60 FPS typical walkthrough and >=30 FPS representative stress; report median/p95 and dropped steps. 250+ loose bodies and >=50 awake in defined stress where feasible. No unapproved material regression vs matching baseline (proposed flag >20% median/p95 increase, not a guarantee). If misses target, document measured cause and options; user must accept deviation. |
| Documentation | README updated controls/limitations, ASSETS complete, DECISIONS record decisions, baseline/final reports linked, PROGRESS status accurate, no old log loss |

Add `docs/RELEASE-v1.1.0.md` with changes, actual commands/results, remaining issues, screenshots/evidence paths, audio and performance results, migration notes, and user checklist. Update package version and lockfile to 1.1.0 only after release-candidate gates are satisfied or explicitly waived. Do not rewrite or move the v1.0.0 tag. Local Conventional Commit is authorized under current AGENTS; creating/pushing v1.1.0 tag or GitHub release requires explicit user approval. Final status READY_FOR_REVIEW until acceptance. If hardware/audio remains pending and user has not waived it, leave release candidate pending and explain exact next action.

## 4. Recommended review workflow

At each task checkpoint, the next agent needs only the short current PROGRESS entry, the task section and relevant source/tests. For manual validation, launch existing local Vite server and reproduce the exact checklist, ideally with a small fixed-seed dev fixture. Screenshots should use the same camera/view/quality for comparisons. Do not use static mockups as evidence of functioning implementation. Ask for manual review only where needed; do not ask for re-confirmation of established requirements. The user authorizes the next task with `Continue Task NN only`. Local commits make switching models straightforward. Use no long duplicated logs in prompts.

Suggested allocation (not a measured model benchmark): use Codex for Tasks 14–17 and regression-critical changes; Gemini/Antigravity can handle targeted test tooling, asset acquisition, audio variation and visual polish when capable. Use whichever agent is available; repository contracts, not model identity, govern work. Avoid concurrent edits in same working tree. Do not combine multiple tasks just to use up a context window.

## 5. Reference points

- Source: https://github.com/KnightChaser/CorridorSandbox/tree/v1.0.0
- Prior visual reference: https://github.com/norio/tokyo-platform (do not copy static batching/baked lighting blindly)
- Installed Three.js and Rapier typings/source are the API authority for this pinned project; verify APIs before implementation.
- Rapier docs: https://rapier.rs/docs/user_guides/javascript/
- Three.js docs: https://threejs.org/docs/
- Web Audio API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- Audio source candidates: https://kenney.nl/assets ; https://freesound.org/ (individual licenses)

This document is a proposed development contract based on the inspected tag and its recorded results. It is not a claim that v1.1.0 has been implemented, tested, or approved.
