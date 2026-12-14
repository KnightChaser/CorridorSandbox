# Agent instructions — Corridor Sandbox

These instructions apply to Codex, Antigravity/Gemini, and any replacement coding agent. Treat the repository, not previous chat history, as the source of truth.

## Before editing

1. Read `docs/PROGRESS.md` (current checkpoint, blockers, next task) and `docs/SPECIFICATION.md` (global invariants and the authorized task section). For Tasks 13–21 also read the global contract and authorized task in [the v1.1.0 specification](docs/SPECIFICATION-v1.1.0.md). Use the live progress file for status and preserve unresolved reviews across milestones. Read only relevant source files and the linked decisions/tests; do not re-read the whole repository indiscriminately.
2. Inspect `git status --short`, `git log -5 --oneline`, the package scripts, and existing implementation. Preserve user/unrelated changes; never reset or clean them. Verify whether progress claims match the code. If documents conflict, the specification governs intended behavior; the working tree and actual test results govern what exists. Report conflicts and stop before incompatible changes.
3. Execute only the explicitly authorized numbered task. If asked to continue, use the next eligible task in PROGRESS. If a prerequisite is missing, report it; do not silently implement a separate task. Small fixes necessary to the current task are permitted and must be reported.

## During implementation

- Prefer small typed modules and deterministic test fixtures over a monolithic script. Preserve existing public contracts, task boundaries, world/entity identities and prior accepted behavior.
- Check installed package API/types rather than inventing methods. Avoid major dependency upgrades, new architecture, downloaded executables, or paid assets without approval. Record new dependencies and asset origins/licenses.
- Never silently delete old world objects to improve performance. Do not bake switchable light contributions into immutable lighting. Do not merge independently interactive objects into static geometry.
- Keep UI, rendering, physics, interaction and lifecycle logic separated. Use the reference repository for techniques, not wholesale copying; preserve MIT notices and asset credits for any reused material.
- Do not claim a test, screenshot, benchmark, browser, or manual verification ran unless it actually ran. Report unavailable GPU/browser/audio or permissions explicitly. No fake results or hidden workarounds.

## At the checkpoint

Run applicable tests and the required build/typecheck; record exact commands, observed outcomes, and manual verification steps. Update `docs/PROGRESS.md` even on partial failure. Keep the current summary short; archive completed checkpoint summaries below it (or in `docs/checkpoints/` if needed). Update asset credits/decision log when relevant. Report changed files, scope, results, outstanding issues, launch instructions and the recommended next task. Commit each completed, coherent change locally, including features, fixes, tests, refactors, documentation and maintenance. This standing user authorization applies throughout the project. Use descriptive Conventional Commit messages with an imperative summary and optional scope. Stage only relevant files, check the staged diff, and verify the resulting commits and working tree. Report commit hashes and any remaining changes. Do not push or change unrelated files without explicit authorization. Then STOP and wait for authorization before the next task. Never claim a commit exists if it does not.
