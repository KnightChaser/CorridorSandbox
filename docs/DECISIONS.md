# Architecture Decision Records — Corridor Sandbox

## ADR-001: Pinned Stack and Relative Vite Base
- **Date**: 2026-12-13
- **Status**: Accepted
- **Context**: The specification requires exact pinned direct dependencies, `package-lock.json`, offline-capable self-hosted builds, and relative base support for static HTTP hosting.
- **Decision**: Use `npm install --save-exact` for `three`, `@dimforge/rapier3d-compat`, `typescript`, `vite`, `vitest`, `@types/three`, and `@playwright/test`. Configure `base: './'` in `vite.config.ts` and fixed local ports (`5173` for `dev`, `4173` for `preview`).
- **Consequences**: Reproducible `npm ci` installs and static-hostable `dist/` output without third-party CDN dependencies.

## ADR-002: Coordinate System and Centralized Config
- **Date**: 2026-12-13
- **Status**: Accepted
- **Context**: Corridor dimensions, spawn pose, and fixed-step physics parameters must be shared consistently across rendering, physics, and tests.
- **Decision**: Centralize `CORRIDOR_CONFIG` (25 m × 5 m × 3.5 m, right-handed Y-up, floor `y = 0`, walls `x = ±2.5`, ends `z = ±12.5`, spawn `(0, 0, 10)` facing `-Z`) and `SIMULATION_CONFIG` (`1/60` s fixed step, `maxSubsteps = 5`, gravity `(0, -9.81, 0)`) in `src/worlds/corridor/config.ts`.
- **Consequences**: Single source of truth for world bounds and simulation constants.

## ADR-003: Representative Cumulative Durable Prop (Task 15)
- **Date**: 2026-12-14
- **Status**: Accepted
- **Context**: Task 15 requires one representative cumulative durable prop (`extinguisher` or `chair`) with visible prototype wear states across repeated impacts without losing mobility.
- **Decision**: Choose `extinguisher` (`extinguisher-body` profile: `minSeverity: 4`, `damagedThreshold: 12`, `brokenThreshold: 26`, `immediateBreakSeverity: 34`) with cosmetic tank wear (`scuffed` -> `damaged` -> `broken`) while preserving mount detachment, grab/throw, and reset.
- **Consequences**: Demonstrates cumulative damage and independent `damageState` vs `mobilityState` without altering chair/glass/vending behavior.

## ADR-003 — Anchored vending cabinet and test-only impact panel (2026-12-14)

The user requested partial crushing and slight backward movement after heavy impacts, and questioned retaining the orange test board in play. The cabinet remains anchored. A hit of at least 24 game impact points buckles the cosmetic front rails and rotates the casing and shelf colliders together by 0.04 radians around the rear foot over 0.34 seconds. This uses about 8 cm of the available 10 cm behind the case. The casing cannot slide or topple freely. The 10-point glass threshold still allows a lighter break without a lean. The Task 06 panel remains available to its deterministic tests only.

## ADR-004 — Two-item shelf and bat arc (2026-12-14)

The user requested only a long bat and one gun. Chose a fictional handgun silhouette from the two references, replacing the orb and its ID with handgun-01. Retained the existing abstract hit query and shared damage rules. The bat tip tracks the upper arc in the supplied sketch. Contact uses the current view at mid-swing, with pending contact cancelled on pause or drop.
