# Corridor Sandbox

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

## Session and reset

The corridor keeps its state in the current tab while you walk away or pause. Moved objects, broken fixtures, spilled contents, shards and impact marks remain in the world. Reloading the page starts a fresh session. There are no disk saves.

Press **R** during play or choose **Reset Scene** in the pause menu. **Esc** or **Cancel** keeps the current scene paused. Confirming restores the original world and player without reloading. Volume and mute preferences stay in effect. Click **Play** to resume. **F3** shows entity and collider counts, ownership, marks and broken panes.

## Browser Requirements

- Desktop Firefox or Chromium with hardware-accelerated WebGL 2 enabled.
- Open the browser DevTools Console (`F12`) to inspect any runtime warnings or errors.
- Production builds (`dist/`) use a relative Vite base (`./`) and require static HTTP hosting (do not open `dist/index.html` via `file://`).
