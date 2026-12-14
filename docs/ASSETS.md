# Asset Manifest — Corridor Sandbox

## Procedural PBR Textures (Task 03)

All Task 03 corridor textures are generated deterministically at runtime via `THREE.CanvasTexture` in `src/engine/rendering/proceduralTextures.ts` and cataloged in `src/assets/manifest.ts`. No external network requests or third-party asset downloads are required.

| ID | Kind | Color Space | World Scale | License |
|---|---|---|---|---|
| `floor-tile-albedo` | procedural | sRGB | 1.0 m | CC0-1.0 (original procedural) |
| `floor-tile-roughness` | procedural | linear | 1.0 m | CC0-1.0 (original procedural) |
| `floor-tile-bump` | procedural | linear | 1.0 m | CC0-1.0 (original procedural) |
| `wall-panel-albedo` | procedural | sRGB | 2.0 m | CC0-1.0 (original procedural) |
| `wall-panel-roughness` | procedural | linear | 2.0 m | CC0-1.0 (original procedural) |
| `ceiling-grid-albedo` | procedural | sRGB | 1.2 m | CC0-1.0 (original procedural) |
| `ceiling-grid-roughness` | procedural | linear | 1.2 m | CC0-1.0 (original procedural) |
| `metal-trim-albedo` | procedural | sRGB | 1.0 m | CC0-1.0 (original procedural) |
| `metal-trim-roughness` | procedural | linear | 1.0 m | CC0-1.0 (original procedural) |

## Prop details (2026-12-14)

Original procedural assets for Corridor Sandbox, CC0-1.0. No downloads or redistribution restrictions. `src/entities/vendingDetails.ts` draws fictional drink wraps, shelf labels, cooling fan grilles, payment graphics and side panels using the sRGB canvas helper in `src/entities/canvasLabels.ts`. Bin profiles, paper, cup and fluorescent parts are generated in `src/entities/props.ts`, `src/entities/litter.ts` and `src/engine/rendering/lighting.ts`.

## Task 09 equipment (2026-12-14)

Original procedural shelf, stylized bat and fictional pulse orb in `src/entities/tools.ts`. Hit rings and first-person poses in `src/engine/rendering/toolView.ts`. CC0-1.0, no external assets or redistribution restrictions.

Task 09 revision (2026-12-14). Replaced the orb with an original stylized game handgun (`src/entities/sidearm.ts`). Revised the long bat profile and shelf in `src/entities/tools.ts`. Original procedural geometry, CC0-1.0. The user sketch guided the swing arc only. No external models or textures.
