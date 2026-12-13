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
