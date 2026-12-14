# v1.1.0 baseline — Core Systems Refinement

Task 13 · 2026-12-14 · **Software-rendered behavioral baseline. Hardware review pending.**

The clean starting tree on main matched annotated tag `v1.0.0` (tag object `8ded47ebe1a7ee23bfbe5c333ac4afd4ec8ac003`, commit `26e6a7a7c4e4eb48f21cc7636b79fc4f51d58919`). This capture measures the release behavior with Task 13 diagnostics at `87bd0cb1385eaf4ec5b7e239f28716c3feff9d10`. The [v1.0 checkpoint](checkpoints/v1.0.0.md) records the older, differently timed stress test. Its single combined step and continuously woken scene are not interchangeable with these cases.

## Environment and evidence

- Windows 11 x64 build 26300, Node 22.16.0, npm 10.9.2, Git 2.38.0.windows.1. Installed top-level packages from `npm.cmd ls --depth=0` matched package.json. Three 0.187.0, Rapier compat 0.21.0, TypeScript 7.0.2, Vite 8.4.2, Vitest 5.1.2, Playwright Test 1.66.0, @types/node 26.6.12 and @types/three 0.187.0.
- Headless Chromium 160.0.8195.19, ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver). 1920×1080 viewport and drawing buffer, Medium. Development server. [Machine-readable snapshot](checkpoints/task-13-software.json) from `npm.cmd run test:e2e -- baseline.spec.ts --workers=1`, one test passed in 1.6 minutes. The full-suite rerun is a separate check.
- The headed attempt at `48c98bb` ended when the browser closed during sampling. Cause unknown. No completed hardware result. Subsequent instrumentation reports the renderer before capture and fails on pointer-lock loss. The performance gate stays open. ISSUE-002 remains open for the metallic tool cue and quiet glass.
- Before instrumentation the release implementation passed typecheck, 40 tests across 13 files and the production build (785 ms, large chunk warning). Final commands and outcomes are in [progress](PROGRESS.md).

## Observations

All five captures used a five-second minimum warm-up and a shortened six-second minimum sample with at least ten frames. Timing cells show **median/p95 in ms**. Draw counts use the same percentile convention. With only 10–11 frames, frame p95 is the slowest observed frame. These samples cannot establish sustained throughput or physical GPU performance.

| Case | Warm s | Capture s | Frames | Steps | Frame | Step | Dropped steps |
|---|---:|---:|---:|---:|---:|---:|---:|
| stationary | 5.28 | 6.34 | 11 | 55 | 583.2/583.3 | 0.2/0.5 | 110 |
| walk | 5.20 | 6.28 | 11 | 55 | 566.6/616.6 | 0.2/0.8 | 110 |
| burst | 5.52 | 7.52 | 10 | 50 | 649.9/1716.5 | 9.8/23.9 | 100 |
| natural | 5.05 | 6.48 | 11 | 55 | 583.3/633.4 | 0.9/1.2 | 110 |
| forced | 5.40 | 6.53 | 11 | 55 | 600/616.7 | 3/3.7 | 110 |

| Case | Submit | HUD | World | Contacts | Mutations | Sync |
|---|---:|---:|---:|---:|---:|---:|
| stationary | 4.7/6.1 | 0.1/0.2 | 0.1/0.2 | 0/0.1 | 0/0 | 0/0.1 |
| walk | 3.6/4.5 | 0.1/0.2 | 0.1/0.2 | 0/0.1 | 0/0 | 0/0.1 |
| burst | 4.1/512.7 | 0.1/0.2 | 9.1/16.2 | 0.1/0.4 | 0/0 | 0.3/0.5 |
| natural | 4/5.1 | 0.1/0.2 | 0.5/0.8 | 0/0.1 | 0/0 | 0.2/0.4 |
| forced | 3.4/4.2 | 0.1/0.2 | 2.6/3.2 | 0/0.1 | 0/0 | 0.3/0.5 |

| Case | Draw calls | Triangles | Geometries/textures | Audio requests/starts/peak |
|---|---:|---:|---:|---:|
| stationary | 428/428 | 39650/39650 | 145/32 | 0/0/0 |
| walk | 414/428 | 39276/39650 | 145/32 | 4/4/1 |
| burst | 609/611 | 26944/27098 | 170/32 | 45/26/12 |
| natural | 595/595 | 26842/26842 | 170/32 | 0/0/0 |
| forced | 595/595 | 26842/26842 | 170/32 | 0/0/0 |

| Case | Entities | Registry fixed/dynamic/asleep | Registry colliders | World bodies/colliders | Awake loose range |
|---|---:|---:|---:|---:|---:|
| stationary | 78 | 32/5/5 | 136 | 40/137 | 0–0 |
| walk | 78 | 32/5/5 | 136 | 40/137 | 0–0 |
| burst | 370 | 2/327/2 | 421 | 332/422 | 316–316 |
| natural | 370 | 2/327/310 | 421 | 332/422 | 4–16 |
| forced | 370 | 2/327/204 | 421 | 332/422 | 98–121 |

- The intact walk covered 3.78 m along Z. The burst fixture took 37.9 ms. All three damaged cases retained 316 loose objects with seven broken panes and 24 released cans. No captured browser or runtime errors.
- Median Rapier time was 9.1 ms during the burst, 0.5 ms after natural settling and 2.6 ms with forced wake-ups. The slowest observed burst submission took 512.7 ms. No GPU attribution is possible from a CPU interval.
- Ten out of ten resets restored the initial registry (78 entities, 32 fixed, five dynamic, none sleeping, 136 colliders), world (40 bodies, 137 colliders) and renderer (145 geometries, 32 textures) counts. Registry fixed/dynamic counts exclude kinematic bodies. World counts include the player. No monotonic growth was observed in these counters.

## Reproduction

Use a clean checkout of the instrumented revision above for this historical comparison. For subsequent comparisons use the same commands on the revision under test, keep the lockfile and note any differences in workload. Use Windows PowerShell from the checkout with Node 22.16.0 and npm 10.9.2. Close other instances of Vite on port 5173 so Playwright starts the intended build. The test uses the development server and `/?stress`. Production preview cannot collect these samples.

```powershell
git status --short
git rev-parse HEAD
npm.cmd ci
npx.cmd playwright install chromium
npm.cmd run test:e2e -- baseline.spec.ts --workers=1
```

The last command prints the renderer at startup and the JSON path on completion. Save the file before running Playwright again because it clears test-results. The report records HEAD, not working tree changes. Use the accompanying console exit status as well as the JSON because assertions run after writing.

### Manual hardware verification for Kal

1. Use the local desktop with a hardware-accelerated display, AC power and enough screen space for a 1920×1080 viewport. Close recording tools and other heavy workloads. Record Windows build, CPU/GPU models, driver version, power mode, refresh rate and scaling locally. Avoid sharing account names or machine identifiers.
2. Follow setup above. From the same directory run the following full-length check. Keep the Chromium window visible, focused and unobstructed. Do not interact with it until Playwright exits. The script selects the default Medium preset by starting a fresh context, clicks Play and drives movement and damage.

```powershell
$env:FULL_BASELINE = '1'
try {
  npm.cmd run test:e2e -- baseline.spec.ts --workers=1 --headed
  if ($LASTEXITCODE -ne 0) { throw 'Incomplete baseline' }
  $file = Get-ChildItem test-results -Recurse -Filter baseline.json | Select-Object -First 1
  $report = Get-Content -Raw -LiteralPath $file.FullName | ConvertFrom-Json
  $report | Select-Object revision,browser,device,viewport,buffer,quality,captureMs
  $report.scenarios | Select-Object name,warmMs,durationMs,loose,minAwake,dropped,errors
  Copy-Item -LiteralPath $file.FullName -Destination "baseline-$($report.revision)-hardware.json"
} finally {
  Remove-Item Env:FULL_BASELINE -ErrorAction SilentlyContinue
}
```

3. Confirm the reported WebGL renderer names the physical GPU. Inspect Chromium's `chrome://gpu` in a separate session if unclear. A masked string, software adapter, or unverified device leaves hardware review pending even if the test passes. Check both viewport and buffer, warm-up ≥5000 ms, capture ≥30000 ms for every case, no errors, complete reset checks and at least 50 awake in forced. Compare like-for-like across runs. Keep software and hardware results separate. No GPU timer queries are used.
4. Review the measured frame distribution against the v1.0 targets (typical 16.7 ms, stressed 33.3 ms). Independently walk the corridor in normal play with F3 to inspect responsiveness and verify pause and reset. Record the hardware report and observations in the live checkpoint after review. This diagnostic does not replace a sustained soak or a listening check.

## Measurement boundaries

All five cases use the existing 1/60 s fixed step, maximum five substeps, the same development instrumentation and hidden F3/F4. Time is measured in milliseconds. Median and p95 are nearest ranks. Frame means consecutive animation-frame timestamps. Submit measures CPU wall time inside the rendering call, which can include driver waits. HUD includes targeting, hint updates, statistics and debug dispatch. Step includes input and the entire session step. World measures Rapier world.step only. Contacts covers event draining, selection and routing after the world step. Mutations covers queued work. Sync copies poses to the scene. The remaining player, prop, bookkeeping, audio and camera work is not apportioned to these subphases. Do not sum percentiles. A zero can reflect timer resolution. Dropped steps use the existing runner's counter after its delta clamp, not total lost wall time.

- Stationary starts at spawn. Walk alternates 240 forward and 240 backward simulation ticks, beginning forward. A slow renderer may complete only part of a leg.
- Burst resets the session before warm-up. At capture start the shared v1.0 stress fixture submits synthetic impacts to all authored windows, frames, vending housing, lights, bins, extinguisher, clock and TV. It flushes mutations and turns on the flashlight. This synchronous fixture cost is recorded separately from step mutations. No interactive tool or damage rules are changed.
- Natural keeps that same damaged scene, advances 360 idle simulation ticks outside sampling, then warms up without forced waking. Forced keeps that scene and wakes the first 60 loose bodies in registry order before each frame, including warm-up. Loose objects are dynamic glass shards, cans, litter and diffuser fragments. Awake ranges refer only to that set. Ten paused resets follow capture.
- Renderer memory values count geometries and textures, not bytes. Calls and triangles cover the renderer's full frame. Audio counts are session play requests, observed non-looping Web Audio buffer starts, and peak outstanding starts awaiting ended callbacks. The hum is excluded. These counters do not assess audibility.
