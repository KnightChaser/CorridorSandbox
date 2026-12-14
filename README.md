# Corridor Sandbox v1.0.0

Compact first-person 3D corridor physics and interaction sandbox built with TypeScript, Vite, Three.js, and Rapier3D (`@dimforge/rapier3d-compat`).

## Environment

Verified local environment:
- OS: Windows 11 x64
- Node.js: `v22.16.0`
- npm: `10.9.2`
- Git: `2.38.0.windows.1`

## Setup & Commands

```powershell
npm ci
```

Development server (fixed local URL `http://127.0.0.1:5173`):
```powershell
npm run dev
```

Validation & build:
```powershell
npm run typecheck
npm test
npm run build
npm run preview   # http://127.0.0.1:4173
```

Browser smoke test (requires Playwright Chromium):
```powershell
npx playwright install chromium
npm run test:e2e
```

## Controls

Click Play to capture the pointer. Use WASD to move, Shift to sprint, Space to jump, Ctrl to crouch and the mouse to look. E picks up or drops an object and operates doors. Right-click throws a held object. Q equips or drops a tool from the shelf left of spawn. Left-click uses it. F toggles the flashlight. F4 shows colliders.

Esc pauses play. Change look speed, volume, mute or graphics quality from the menu. Low disables shadows, Medium uses 1024-pixel shadow maps and High uses 2048. Pixel ratio limits are 1, 1.5 and 2 respectively.

## Session and reset

The corridor keeps its state in the current tab while you walk away or pause. Moved objects, broken fixtures, spilled contents, shards and impact marks remain in the world. Reloading the page starts a fresh session. There are no disk saves.

Press **R** during play or choose **Reset Scene** in the pause menu. **Esc** or **Cancel** keeps the current scene paused. Confirming restores the original world and player without reloading. Volume and mute preferences stay in effect. Click **Play** to resume. **F3** shows entity and collider counts, ownership, marks and broken panes.

## Browser Requirements

- Desktop Firefox or Chromium with hardware-accelerated WebGL 2 enabled.
- Open the browser DevTools Console (`F12`) to inspect any runtime warnings or errors.
- Production builds (`dist/`) use a relative Vite base (`./`) and require static HTTP hosting (do not open `dist/index.html` via `file://`).

## Release checks and limitations

This release contains source code. Running `npm run build` creates `dist/` locally. Serve that directory with `npm run preview` after building.

Run `npm run test:e2e -- stress.spec.ts --workers=1` for the short development benchmark. It breaks seven panes, damages mounted props and lights, releases the contents, samples a stationary 1080p Medium view with the flashlight on for at least 15 seconds and checks ten resets. See [the checkpoint](docs/PROGRESS.md) for measured timings. Software rendering can be very slow. The short test does not establish sustained GPU performance. Some tool effects sound metallic and breaking glass can be hard to hear.

## Credits and licensing

Built with Three.js (MIT) and Rapier (Apache-2.0). See [asset credits](docs/ASSETS.md) for Kenney sounds and the procedural assets, including their CC0 terms. The repository provides no separate open-source license for the application code.
