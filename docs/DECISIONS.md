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
