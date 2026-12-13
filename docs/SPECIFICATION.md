# Corridor Sandbox — Development Specification

Version 1.0 · Initial implementation brief · Desktop web · Single player

## 0. Mission and scope

Create a compact first-person 3D corridor that is a reusable physics and interaction testbed, not a subway level or a conventional combat game. The user walks around, picks up ordinary props, drops and throws them, breaks designated surfaces, releases contents, and sees the consequences remain in the scene. The project must be enjoyable as an environmental sandbox even without enemies. Build a vertical slice whose systems can later support a subway, not a general-purpose game engine in advance.

The visual reference is [norio/tokyo-platform](https://github.com/norio/tokyo-platform): study procedural primitive composition, CanvasTexture labels, PBR textures, detailed surfaces, and lighting. Its static batching, baked lighting and simplified movement are not suitable defaults for interactive objects. Use the reference as inspiration, not a mandatory runtime dependency. If copying MIT code, preserve the copyright/license; track individual asset licenses. Do not claim parity with its visual quality before visual review.

### Mandatory outcome

- A continuous, believable corridor with FPS controls, physical collision and a minimal unobtrusive HUD.
- Independently interactive chair, bin, extinguisher, frame, clock, TV, glass windows, vending machine, door, and light fixtures; movable bottles/cans and debris.
- Grab, carry, release, throw, interact with doors; contact-driven damage; local destruction of selected components; persistent debris and displaced objects; reset.
- Optional-in-game equippable bat and fictional sandbox projectile tool with unlimited use; no real-world weapon simulation, ammunition economy, enemies or combat scoring. These are implemented only in Task 09. Environmental physics must work without them.
- Sufficient audio and visuals to convey material and state changes, plus debug tools and reproducible checks.

### Explicit non-goals (v1)

No zombies, NPC pathfinding, subway or street network, multiplayer, backend, login, VR/mobile, paid assets, real-world weapon fidelity, global destruction of load-bearing structure, accurate glass fracture mechanics, real fluid simulation, persistent disk saves, vending/payment workflow, sophisticated TV programming, or commercial AAA fidelity. No user health/defeat state. Browser reload may reset the session. Any extension requires explicit approval.

## 1. Stack and development environment

Windows 11 x64, PowerShell, desktop Firefox/Chromium with hardware-accelerated WebGL 2, Node.js supported LTS (24.x preferred if installed), npm, Git. TypeScript strict mode, Vite, Three.js WebGLRenderer, `@dimforge/rapier3d-compat` (WASM), Web Audio API, HTML/CSS UI. Use Vitest for unit/integration tests and Playwright (dev-only) for browser smoke tests. No Blender, Godot, Rust SDK or Python required for the default runtime; optional offline tools must be documented and not block `npm ci`.

Select compatible stable versions at bootstrap; pin exact direct versions, commit `package-lock.json`, document actual Node/npm versions and browser checks. No unpinned CDN dependencies. Production runtime must use bundled/self-hosted assets and run without third-party network calls after page load. Support Vite relative base for static hosting. No server beyond static HTTP. Do not assume file:// works.

Required scripts (create in Task 00):

```powershell
npm ci
npm run dev       # fixed documented localhost URL; default 5173
npm run typecheck
npm test          # noninteractive unit/integration tests
npm run build
npm run preview
npm run test:e2e  # browser smoke; installation/setup documented
```

If Playwright browsers are not installed, document the command (e.g. `npx playwright install chromium`) and actual blocker. Do not claim visual verification from a headless test alone. Document hardware acceleration and browser console access. No mandatory global npm installs. Verify startup errors are shown in UI with useful messages.

## 2. World and art direction

### 2.1 Layout

Proposed default: fixed 25 m length × 5 m clear width × 3.5 m clear height. Right-handed Three.js coordinates, Y up, meters/kg/seconds; floor top y=0, corridor centered at x=0, z=0; long axis Z, walls at x=±2.5, ends z=±12.5. Spawn near z=+10, facing -Z, clear of props. Keep at least ~1.5 m continuous unobstructed path at initial state. Solid floor, walls, ceiling and ends; door(s) can lead to a small bounded alcove, not outside the world. Make dimensions configurable in one place. Use true openings where windows/doors are placed; no invisible backing wall behind glass. Outside views may use a shallow sealed lightwell or inaccessible backdrop; preserve world boundary after glass breaks. Do not trap player in a broken-state geometry. Provide reset from any state.

A suggested fixed placement plan (may adjust for clearance; record final coordinates): near end: bench/chairs and frame; middle: vending machine, bin, extinguisher; far end: TV, clock and door; windows along one side; spaced overhead lights throughout. Place bat/tool on a simple rack or shelf when Task 09 arrives. Multiple lights must illuminate distinct local zones. No random world generation required; seeded variation is permitted for repeatable fixtures.

### 2.2 Visual targets

Modern institutional / public-building corridor with realistic scale; neutral tiled floor, painted wall panels, skirting, ceiling grid and fluorescent fixtures, brushed metal trim, window frames, functional signage and restrained wear. Avoid a toy-like corridor of untextured cubes. Geometry must read correctly at eye height and near inspection. Add bevels, seams, fasteners, frame edges, labels, shelves and sensible proportions where visible. Reuse shared geometry/materials where appropriate, but keep interactive parts addressable. Use PBR color, normal and roughness maps; repeat in world-scale UVs; correct color-space handling (color maps sRGB, data maps linear), no obvious stretching, z-fighting or severe repetition. Tone mapping/exposure, soft shadows and local lighting; avoid excessive bloom or global ambient that hides light destruction. Decorative emissive surfaces are not substitutes for actual lights.

Use procedural geometry (boxes, rounded boxes, cylinders, custom meshes) and CanvasTexture for signs, clock faces, product labels, TV content. Use CC0 or original textures/audio; prefer [Poly Haven](https://polyhaven.com/) and [ambientCG](https://ambientcg.com/). The reference's concrete floor assets are an example. Asset packs are optional; do not download an entire station or require proprietary files. Document asset source URL, author if supplied, license, file path, transformation, and redistribution restrictions in `docs/ASSETS.md`. Use a visible procedural fallback if a download is unavailable; label the quality gap. Do not silently use remote hotlinks or unlicensed content. Start with 1K/2K textures; compression and advanced baked probes are deferred unless profiling justifies them. Dynamic destructible light contribution must not be baked permanently. 

### 2.3 Initial inventory and behavior contracts

Counts are proposed defaults, configurable and testable; all objects have stable IDs. Visual geometry and collider may differ; colliders must match the interaction envelope. Small aesthetic parts need not be separate physics bodies unless needed for an interaction.

| Object | Initial count | Interaction / damage behavior |
|---|---:|---|
| Structural shell | 1 | fixed; collision; cosmetic marks only |
| Window assembly | 3 | fixed frame; independent breakable pane; after break, opening clear except frame and safety boundary; shards remain |
| Vending machine | 1 | fixed housing; separate glass, shelves, display and 24–36 visible bottles/cans; pane breaks and selected contents spill; loose products grabbable; housing remains |
| Chairs | 3 | dynamic compound/simple hull; grab/drop/throw; contact damage where defined, no mandatory arbitrary fracture |
| Trash bin | 2 | dynamic; can tip, contents (lightweight litter) released by tipping or damage; stays displaced |
| Extinguisher | 1 | mounted/at rest; detaches on pickup or qualifying impact; dynamic; can be thrown; no pressure simulation |
| Picture frame | 3 | wall mounted; detachable; glass break separate from frame; can fall and be picked up |
| Analog wall clock | 1 | functional hands; detachable; damage stops hands and can crack/break cover |
| TV | 1 | mounted or on stand; screen with simple generated content; detachable if mounted; damaged screen goes dark, retains casing |
| Fluorescent fixtures | 5 | independently switchable physical light + emissive mesh; damaged fixture goes dark and releases fragments; other lights unaffected |
| Door | 1 | bounded hinge or collision-aware scripted motion; E opens/closes; no clipping through solid objects |
| Bat / fictional tool | 1 each | task 09; optional equip/use/drop; still exist in world; no real weapon specifications |

Vending glass destruction must be observable: display changes, intact collision removed, shards fall, and a configurable majority of the displayed products leave the enclosure by gravity and a documented game-only release mechanism (e.g. tilted shelf/support removal). Do not just teleport products to a pile or delete them. A stationary shelf behind a removed pane is insufficient. Keep glass shards count bounded per fracture; spawn once. TV does not need actual streaming media. Clock uses elapsed/session time or local time, documented; damaged hands stop.

## 3. Controls and UX

| Input | Behavior |
|---|---|
| Click start / canvas | request pointer lock and unlock audio through user gesture |
| WASD / mouse | movement and look; normalized diagonal; clamped pitch |
| Shift / Space / Ctrl | sprint / jump / crouch (crouch must respect ceiling clearance) |
| E | pick up highlighted grabbable / release held object / contextual door interaction |
| RMB | throw held object; no effect if nothing held |
| Q | equip highlighted tool or unequip/drop currently equipped tool |
| LMB | use equipped sandbox tool only; otherwise no destructive action |
| F | flashlight toggle (optional until task 08, mandatory thereafter) |
| F3 | debug HUD toggle |
| R | request reset (confirmation panel; Esc cancels) |
| Esc | release pointer lock/pause menu |
| M | mute toggle (Task 10) |

One held/equipped item at a time; explicit state transitions; no duplication when equipping, throwing, pausing or resetting. On pointer lock loss/blur clear held input; simulation pauses, no catch-up avalanche, audio pauses/fades. Re-entry requires intentional click. Crosshair and compact contextual hint show target and allowed action; no permanent large UI. When focused on UI, do not process gameplay keyboard/mouse actions. Reset available from pause menu. Allow sensitivity and volume adjustment; quality settings Low/Medium/High by final task. No pointer-lock auto-request outside a user gesture. Use `event.code` for physical controls; suppress browser context menu only on game canvas during play.

## 4. Architecture and engineering invariants

Suggested structure (adapt if justified; keep responsibilities separate):

```text
AGENTS.md
docs/{SPECIFICATION,PROGRESS,ASSETS,DECISIONS}.md
src/
  main.ts                 # boot, dependency wiring, lifecycle
  engine/
    rendering/          # renderer, lighting, materials, debug drawing
    physics/            # Rapier init, fixed-step simulation, colliders, events
    entities/           # typed registry, identity, lifecycle
    interaction/        # picking, grab controller, equipment
    destruction/        # damage rules, break commands, fragments
    audio/              # audio context, listener, sound events
    state/              # initial descriptors, reset/session state
  entities/             # reusable prop factories/components
  worlds/corridor/      # dimensions, layout, initial descriptors
  ui/                   # HUD, menu, settings
  assets/               # manifests/loaders (bundled or public files)
public/assets/
tests/                  # unit/integration tests
e2e/                   # browser smoke tests
```

Use a lightweight component-oriented registry, not a large ECS dependency. Every entity has a stable ID and optional render, physics, interaction, damage, attachment, container, audio, light and persistence metadata. Maintain `entityId -> entity`, collider handle -> entity/component mappings, ownership of spawned children, and explicit cleanup. Handles are transient and must never be serialized as stable IDs. Track damage and mobility independently: e.g. BROKEN + HELD is legal for a remaining frame. No state is implied merely by mesh visibility. World descriptor is immutable and separate from runtime instances. Reset constructs a new consistent runtime from descriptors and clears all event queues, timers, old handles and transient entities; a single animation loop/input binding set remains. No circular imports between world, entity factories and engine services. Avoid a global mutable singleton soup.

### 4.1 Simulation

Fixed physics step 1/60 s with accumulator; cap real-time frame delta and catch-up substeps (initial max 5); drop excess time under extreme stalls and expose it in diagnostics. Render interpolation optional but recommended; never write interpolated positions into physics. Physics transforms authoritative for dynamic bodies; static/kinematic movement must obey collision-aware queries. Use gravity ~9.81 m/s², reasonable game-scale mass, friction, restitution and damping. Set player collider capsule and use Rapier character controller or equivalent collision-aware movement; handle ground, wall, step, jump, crouch clearance and spawn. Do not use camera translation alone. Ensure the character can interact with movable props without launching them unrealistically; document controller push policy.

Use primitive/convex compound colliders on dynamic props, static triangle mesh only when justified for fixed complex geometry. Use collision groups for player, world, held items, props, fragments and query-only helpers. Select targets with a physics raycast or equivalent occlusion-aware query; respect first blocking surface, exclude player/held object and avoid selecting through walls or glass unless specifically intended. Enable CCD on fast thrown/dynamic objects when needed. Do not enable CCD globally by default. Remove or update colliders when state changes. All mutations after collision callbacks must be queued and applied at a safe boundary outside world stepping; avoid invalid handles and double destruction.

### 4.2 Grab and release

Use a bounded, collision-aware hold controller (joint/spring or capped velocity/force follow) with a target in front of camera. A held body must remain physical with world collision; avoid teleporting through surfaces, clipping into the camera/player, excessive force, or pulling through walls. Limit range, force/speed and grab eligibility (large fixtures not grabbable by default). Preserve orientation or provide sensible controlled alignment. Release safely without spawning overlap; throw uses a bounded game impulse, not a real-world calibrated weapon model. Release when target invalid or player resets. One owner at a time. Body state, rendering and UI must agree. Sleeping objects wake on pickup/contact.

### 4.3 Damage and fracture

Normalize game contact events into a typed impact event (source/target ID, impacted component, contact point/normal, game-scaled severity and event tick). Use Rapier contact force events or a documented approximation from relative motion/contact; validate installed API and units. Contact start alone is not enough to distinguish a resting object from an impact. Ignore self-collision and repeated resting contacts; deduplicate pair/component events per tick and use cooldown/hysteresis where appropriate. Tune thresholds in centralized data; test low impact (no break), high impact (break), and repeat impact (no duplicate fragments). No object-specific hardcoded "extinguisher breaks vending machine" pair. Generic rule consumes impact; target defines response.

For v1 use seeded pre-fractured convex glass shards or simplified Voronoi-like polygons, modest thickness and collision proxies. Show intact, damaged (optional intermediate) and broken states. On fracture: atomically disable/remove intact pane and collider, retain border if appropriate, spawn fragments once, activate contained items if relevant, play sound, record state. Provide a common interface that can also detach mounts, switch off lights and change TV/clock state. Exact fracture physics not required. Fragments remain in world; small particles such as dust/sparks can expire, explicitly distinct from physical debris. Decorative impact marks on hard surfaces should remain until reset (optional during Task 06, mandatory by Task 11); use decals or similar with bounded per-event work, not infinite allocations per frame.

### 4.4 Render and audio lifecycle

Only batch immutable geometry; no merging of independently breakable/movable pieces. Share immutable geometry/materials; use instancing for repeated small objects when safe, maintaining instance-to-entity mapping and visibility/culling. Dispose owned GPU resources, bodies, events, audio nodes and timers when no longer needed; avoid disposing a shared texture still in use. PBR and light control belong in rendering layer. Light fixture state owns actual light, emissive material, and optional sound loop. A damaged light's dynamic contribution must disappear; no global darkness toggle. Local contrast test with flashlight off.

Audio uses Web Audio after user gesture, master gain, spatial sources where relevant, randomized variants, sensible attenuation and bounded concurrent voices. Footsteps depend on movement cadence/surface; collision sounds depend on material/severity; loops for hum/ambient. Include glass, metal/plastic contact, pickup/drop, contents, light pop, door and tool sounds. Use procedural synth for simple hum/clicks, licensed recorded effects for realism. Missing audio must not crash simulation. Pause/mute/reset must prevent orphaned loops. Avoid loud default volume; no autoplay.

### 4.5 Persistence and capacity

Scope is current running session, including pause/resume. Displaced, damaged and destroyed props, spilled contents, physical fragments and impact marks must persist until user reset; no TTL for them. Sleeping bodies retain pose, collision and wakeability. Use shared materials/geometry, instancing, and bounded fragment count at creation; decorative transient dust/sparks may expire. If later optimizing inactive debris by removing rigid bodies, preserve logical pose and make it reactivatable with relevant collision/query behavior; document deviation and test it. Do not silently cap by deleting old physical entities. If budget is exceeded, expose warning and explicitly refuse new optional fragment-producing actions or use a user-approved reduced-detail policy for future events; never lose existing state. For this finite level, cap number of initial breakables and shards per object; projectile tool uses instantaneous game hit queries, not unbounded moving projectile bodies. Optional visual casings are out of scope. A reset may reclaim all runtime resources.

## 5. Validation and performance

Development HUD (F3): FPS/frame time (rolling window), physics step time, active/sleeping/fixed body counts, collider count, entity count, destroyed/broken counts, held/equipped ID, draw calls/triangles (renderer.info), dropped simulation steps, runtime errors and optional GPU memory counters if available. Do not report an unsupported memory metric as exact VRAM. Expose dev-only typed test harness (e.g. `window.__sandboxDebug` behind dev/test flag) for deterministic spawn, stepping, entity state and reset; do not expose destructive debug controls in production. Record browser/device, viewport, quality, test duration and scenario. Automated tests validate state transitions, collision behavior, reset invariants, and browser startup; screenshots and listening/manual checks validate appearance/audio. No fake timings or claims of GPU performance based on software/headless rendering.

Proposed targets, not guaranteed on an unmeasured PC: 1920×1080 desktop Medium preset, 60 FPS typical walkthrough (16.7 ms frame budget); 30 FPS or better under a representative stress scenario if hardware permits. Benchmark a fully damaged corridor with all finite props and at least 250 physical debris/loose entities (if default count is lower, create a dev-only deterministic stress fixture), 50 concurrently awake dynamic bodies, 10-minute run, and 10 repeated resets. Report median/p95 frame/physics time, observed dropped steps, counts and errors. No unexplained monotonic growth of entity/body counts across resets; GPU/JS memory check where observable (allow allocator/cache warmup). If performance misses target, report actual numbers, bottleneck and tradeoffs; do not hide by deleting persistent objects or changing measurement workload. Explicitly mark manual acceptance pending if not tested on user hardware.

Definition of done: all task acceptance criteria pass or explicitly accepted deviations are documented; no unhandled startup/runtime errors in supported browser test; build/test/typecheck pass; actual user walkthrough validates grab/throw/fracture/light/persistence/reset; credits and instructions complete. No requirement to deploy automatically.

## 6. Numbered implementation tasks

Difficulty scale 1–5 is an engineering estimate, not a token/time guarantee. Dependencies are sequential unless explicitly revised by the user. Each task ends in a runnable incremental checkpoint. Do not implement later tasks opportunistically. For every checkpoint run `npm run typecheck`, `npm test`, `npm run build` once available, appropriate E2E/targeted tests, and provide manual walkthrough instructions. If a browser/GPU/asset/network limitation prevents a check, mark NOT_RUN with reason. Update PROGRESS and stop as specified in AGENTS.md.

### Task 00 — Bootstrap (1/5; no dependency)
Scope: inspect environment; initialize repo with pinned stack, strict TS, Vite, test tools, blank rendered scene, resize loop, Rapier WASM initialization, startup/error UI, scripts, ignore rules and docs. Set consistent coordinates and config. Create README and initial ASSETS/DECISIONS logs; no external assets needed. Document exact commands and browser dependencies.
Deliverables: runnable starter, lockfile, build/test scripts, minimal smoke test and handoff docs.
Acceptance: `npm ci` from clean checkout works where network is available; browser displays scene and no startup errors; a minimal test initializes Rapier/steps a body; typecheck/test/build succeed; output local URL. Do not construct corridor or props yet.

### Task 01 — Corridor and player (2/5; depends 00)
Scope: graybox corridor, real apertures reserved for later, boundary and colliders, capsule FPS controller, movement/ground/jump/crouch/sprint, pointer lock and pause. Temporary barriers at unfinished apertures are clearly marked and removed when real assets arrive. Establish camera and manual test scene.
Acceptance: move entire length, no traversal through solid walls/floor/ceiling, no diagonal speed boost, stable jump/landing and crouch clearance, Esc/blur stops input and no pause catch-up. Test character collision with static obstacle and report actual controls. Basic debug FPS and collision visualization toggles.

### Task 02 — Entity and lifecycle foundation (3/5; depends 01)
Scope: typed registry, descriptor-driven world construction, physics/render synchronization, collision groups, handle mapping, fixed step, safe deferred mutations, reset baseline, debug counts. Use a few test cubes/cylinders as fixtures; no detailed props yet.
Acceptance: fixed and dynamic test bodies behave correctly and settle; stable IDs and correct mappings; dynamic render follows pose; scene reset restores fixture counts/positions; repeated resets produce no duplicate loop, input or stale handles. Unit/integration tests for registry, lifecycle and fixed-step timing.

### Task 03 — PBR and lighting (3/5; depends 02)
Scope: texture manifest/licensing, floor/wall/ceiling trim and seams, PBR, camera exposure/tone mapping, local lights and shadows. Use reference techniques, not custom probe bake. Define fixture lighting zones and quality defaults. Record before/after screenshots when possible.
Acceptance: believable scale and continuous UVs; no obvious z-fighting, unlit black texture or missing materials; distinct light zones; fallback shown if assets unavailable; user can inspect corridor visually; static collision unchanged. Test manifest paths and required asset loading.

### Task 04 — Procedural props (3/5; depends 03)
Scope: reusable factories for all mandatory non-tool props and placement; detailed geometry, independent components, collider proxies, stable IDs, mounted/fixed vs dynamic types. Add labels, bottles, screen face and clock face; functional special behaviors deferred. Reserve real glass panes/windows; no concealed wall behind them. Add test scene containing varied props.
Acceptance: inspect each object at player scale; chairs/bin/extinguisher interact physically with floor/world (grab not yet implemented), no invalid overlap or floating placement; windows have actual openings; machine has distinct pane, housing, shelves, visible stock; no merged interactive parts; inventory/counts and mappings test pass.

### Task 05 — Grab, drop, throw (3/5; depends 04)
Scope: occlusion-aware targeting, hints, collision-aware held controller, E/RMB, detachment of designated pickup mounts, ownership and limits. Use ordinary props only. Implement Q/LMB only in Task 09.
Acceptance: pick chair/extinguisher/bin, carry down hall, put down, throw and retrieve; cannot pick through solid barriers or grab fixed housing; holding against wall does not tunnel/explode; dropped objects collide and settle; no duplicate ownership; pause/reset release safely. Tests for target selection and grab transitions; manual close-to-wall test.

### Task 06 — Generic impact and damage (4/5; depends 05)
Scope: collision event routing, severity calculation, per-component damage rules, deduplication, break command queue, sample destructible panel test fixture, basic debug event log. No full machine-specific behavior yet.
Acceptance: light bump does not break fixture; hard in-game throw breaks fixture exactly once; chair and extinguisher can trigger same generic rule; collision updates at safe boundary; repeated contact/resting does not spam events; tests for thresholds, idempotency and invalid handles. Begin persistent impact marks if practical.

### Task 07 — Glass and vending machine (4/5; depends 06)
Scope: actual window and vending pane fracture, independent frame/casing, seeded shard spawn and collision proxies, content release via physical support change, grabbable loose bottles. Add glass events for future audio; no audio dependency required.
Acceptance: throw prop at window, pane breaks and former pane collider no longer blocks opening, fixed frame remains; external world boundary remains; strike vending pane, majority of visible products spill and collide naturally; can retrieve/throw one; no duplicate stock/shards on repeated impact; reset restores originals. Tests count, collision removal, container release and state identity.

### Task 08 — Special props and dynamic lights (3/5; depends 07)
Scope: frame detachment/breaking, analog clock movement and damage stop, TV simple moving content and screen off, light fixture break and local light disable, trash bin contents, door hinge/controlled motion, flashlight. Use common impact system.
Acceptance: break one fixture and local region darkens with flashlight off while adjacent lights remain; frame/clock/TV react independently; clock stops and TV blanks on damage; bin tips/spills; door opens/closes without clipping or trapping; flashlight illuminates dark region; reset restores all. Tests for component state transitions plus screenshots of intact/broken illumination where possible.

### Task 09 — Equippable sandbox tools (4/5; depends 08)
Scope: world-visible bat and fictional projectile interaction tool, Q equip/drop, LMB use, animations/feedback, common damage event integration. Bat is a stylized game contact interaction; tool uses occlusion-aware game hit query. Unlimited use, no detailed real-world weapon modeling. No enemies. Tools must remain physical world objects when not equipped. No separate custom damage path.
Acceptance: pick/equip/use/drop/retrieve both tools, use interacts with visible eligible targets, solid obstacles block effect, damage routes through same system as thrown objects, no duplicate tool instance, no use when paused/unequipped; reset restores initial tools. Tests for equipment exclusivity and occlusion.

### Task 10 — Soundscape and audio events (3/5; depends 09)
Scope: spatial audio, ambient hum, steps, impacts by material, glass and falling contents, light failure, door, tool and feedback sounds. Master gain/mute, listener updates, gesture unlock, voice limits, pause/resume/reset cleanup. Document licenses and fallbacks.
Acceptance: sounds correspond to actual events, no autoplay errors; location/distance audible in manual review; quiet collisions do not constantly replay; mute/pause/reset work and no duplicate ambience; audio failure does not halt physics. Unit test routing/voice limits; user listening check (not inferred from headless test).

### Task 11 — Session retention and reset audit (3/5; depends 10)
Scope: audit all entities, shards, content, marks, attachments, lights, clock/TV/door states and tool ownership; implement missing retained marks; full reset confirmation/pause control; cleanup and diagnostics; preserve state across movement and pause. Browser reload resets, explicitly documented.
Acceptance: modify every prop category, walk away and return, pause/resume, verify same states and poses; old debris still visible and reacts to contact; cancel reset leaves everything unchanged; confirm reset returns every initial entity, clears generated children/marks and resets lights/audio, player and tool state without page reload; run ten resets and assert registry/body/collider counts match baseline. No TTL for physical debris.

### Task 12 — Stress, polish and release (4/5; depends 11)
Scope: benchmark §5 workload; inspect profiling counters; optimize only measured bottlenecks (sleep, batching immutable assets, instancing, shadows, quality presets); regression tests; final visual/audio polish, README, license/credits, production build and smoke preview. No feature expansion.
Acceptance: full test suite and build pass; stress workload and reset evidence recorded with device/browser and quality; no lost persistent objects; quality presets work; supported browser startup documented; user manual walkthrough checklist complete or pending clearly; provide `dist/` build instructions and known limitations. Stop and request acceptance; do not deploy/push without instruction.

## 7. Agent handoff and evidence

`AGENTS.md` defines task execution rules. `docs/PROGRESS.md` is a compact checkpoint that every agent reads first. `docs/SPECIFICATION.md` is the stable contract. `docs/ASSETS.md` is the asset manifest; `docs/DECISIONS.md` is a short ADR log. Store evidence in `docs/checkpoints/` or `artifacts/` (avoid committing large generated files; document paths). When modifying requirements, record an ADR and user approval; never silently rewrite the specification to make tests pass. Agent may read only global invariants and current task after PROGRESS; don't waste context on completed details unless regressions require them.

At end of every task report: actual scope, changed files, exact commands/results, actual/manual-pending evidence, known issues, next task, and user launch instructions. Do not invent results. Maintain a clean handoff even if interrupted by token limits; mark incomplete changes and exact next action. A task may be READY_FOR_REVIEW with tests passing but user visual confirmation pending; it is not ACCEPTED until user says so.

## 8. Technical references

- Tokyo Platform: https://github.com/norio/tokyo-platform (MIT; check asset credits separately)
- Three.js: https://threejs.org/docs/ ; https://threejs.org/docs/pages/InstancedMesh.html
- Rapier JS: https://rapier.rs/docs/user_guides/javascript/rigid_bodies/ ; https://rapier.rs/docs/user_guides/javascript/character_controller/ ; https://rapier.rs/docs/user_guides/javascript/rigid_body_sleeping/
- Vite: https://vite.dev/guide/
- Web Audio: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- Poly Haven licenses: https://polyhaven.com/license

These references inform architecture, not a claim that this project has already been implemented or benchmarked.
