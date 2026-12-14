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

## Task 10 sound effects

Local Ogg clips in `public/audio/`, copied unchanged from each archive's Audio folder with original filenames. Both packs include License.txt declaring [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), no attribution requirement or redistribution restrictions.

- [Kenney Impact Sounds 1.0](https://kenney.nl/assets/impact-sounds) by Kenney. Concrete footsteps 000–002 and variants 000–001 of impactMetal_medium, impactWood_medium, impactGlass_heavy, impactTin_medium, impactSoft_heavy and impactGeneric_light.
- [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) by Kenney Vleugels. beltHandle1, cloth1, doorOpen_1 and doorClose_1.

Original synthesized hum, feedback, tool cues and missing-clip fallbacks in `src/engine/audio/` are CC0-1.0. No external runtime services. If Web Audio is unavailable the game runs silently.

## Task 19 audio upgrade & listening gate (2026-12-14)

All 19 local `.ogg` clips in `public/audio/` are verified present and valid `OggS` containers (`tests/audioAssets.test.ts`). `src/engine/audio/sound.ts` upgrades `glass` gain staging (`1.45x` capped at `1.0`) and procedural synthesis for `glass`, `pop` (descending pulse), and `failure` (electrical pop + crackle) to address `ISSUE-002`.

User listening sign-off remains pending (`ISSUE-002` stays open until manual listening review).
