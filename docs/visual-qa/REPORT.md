# AstroSpace visual upgrade report

**Branch:** `visual/cinematic-grade`  
**Base:** `phase/1a-measurement-harness` at `fb52312968b0439e01562a2991337de211204b3d`  
**Scope delivered:** deterministic capture tooling, optional cinematic post-processing, environment/water/wind/event/camera/character presentation layers.  
**Release status:** source and CI contracts are progressing; real-browser visual approval and physical-GPU performance sign-off remain pending.

## Delivered in this branch

### Capture and diagnostics
- `tools/capture.mjs` is a dev-only Playwright/Chromium capture runner. It defines six worlds × five quality tiers plus avatar close-up and grazing terrain views, with isolated seeded campaign data, fixed wall clock, viewport/DPR and settle interval.
- Debug bookmarks `avatar` and `grazing` supplement the existing near/mid/far/orbit/aether bookmarks.
- The frozen pre-upgrade reference remains `docs/BASELINE.md` at commit `5234c56eea34c81ef6adfff3ee2f0964dfb2070d`, summarized in [baseline.md](baseline.md).
- The screenshot runner has **not been executed here**; it is not a CI screenshot job and does not generate fabricated visual evidence.

### Post-processing and photo mode
- `assets/postfx.js` is an optional Three.js 0.170.0 composition stage. Performance keeps direct rendering; Balanced enables bloom + grade; Cinematic/4K/8K request GTAO and multisampled render targets where supported.
- Six original procedural grade presets cross-fade by planet. The chain uses restrained high-threshold bloom, lift/gamma/gain, shadow/highlight tint, vignette, fine grain/dither and small edge chromatic shift. OutputPass is last.
- Import map core and addon paths resolve to the same pinned Three.js 0.170.0 module.
- Addon, shader/update, resize or render errors return to direct renderer output. `?off=post` forces that path.
- Photo Mode optionally inserts BokehPass depth-of-field before OutputPass and removes/disposes it on exit. Unsupported browsers retain the HUD/photo toggle without the DOF stage.
- “Reduce Flash & Bloom” lowers bloom and disables chromatic aberration; the renderer also respects system reduced-motion preference.

### Atmosphere, water and vegetation
- `assets/environment-effects.js` provides a deterministic day/night/twilight sample, instanced wind deformation, animated water shader and a quality-scaled ocean surface.
- The playable scene uses day/night state to adjust sun direction/intensity, warm twilight tint, hemisphere/fill balance, atmospheric fog color, visible star opacity and glow.
- Elyndra's existing river surface has animated wave displacement, Fresnel/depth tint and procedural foam accents. Nerith receives a broad, quality-scaled ocean patch with a restrained wave shader.
- The main world decor grass pass and the biome detail foliage/grass instanced passes share a uniform-driven wind field. Biome wind hooks are attached once per material, updated without rebuilding instance matrices, and released during detail disposal/quality replacement.
- This is procedural shader motion, not a full ocean simulation, volumetric weather system, or authored six-species ecosystem.

### Cosmic event and player presentation
- Vanthris' “Gravitic Inversion” can spawn a procedural black-hole effect: dark core, lens glow, accretion disk, layered rings and deterministic instanced orbital debris. It is quality-scaled and removed through the existing resource lifecycle when the event ends.
- The camera boom is clamped against the streamed terrain with a reusable raycaster/vector/hit buffer; it does not raycast every decorative object.
- A.R.I.A.-07 receives small antenna/head/body/drive-glow secondary motion while moving or flying. Movement speed, control mappings and campaign rules are unchanged.

## Validation evidence

- GitHub Actions run [46131617738](https://github.com/whiteblackmc709-jpg/AstroSpace/actions/runs/46131617738), exact code HEAD `290226925c341ae7ef64b8a0e75d05584c90dc04`: **success**. This run includes the water-shader no-UV regression and deterministic black-hole ring animation tests.
- The successful workflow includes JavaScript syntax, HTML/CSS entry contracts, pinned Three.js 0.170.0 startup across six worlds, terrain LOD and resource lifecycle, campaign/flight contracts, PBR/environment/water/biome-wind contracts, post-FX/Photo Mode, event VFX, camera collision, C++ build/CTest and JSON validation.
- The Vercel Preview for the same code SHA is **READY**: [open the playable preview](https://astro-space-avy4dq3vf-astro-space-team.vercel.app/play/). It is a Preview deployment, not Production.
- Branch relationship: `visual/cinematic-grade` is 83 commits ahead of `phase/1a-measurement-harness`, 0 behind. `main` remains at `455056958165bb0bae6cd2a1af171ac7930cf782`. PR #14 remains open as Draft and unmerged; this visual branch has not been merged.
- Source/contract CI does not verify shader appearance on every physical GPU, does not supply before/after screenshots, and cannot establish a 60 FPS result.

## Not yet signed off

- **No new before/after screenshots were captured in this environment.** Run `tools/capture.mjs` locally against a served `/play/` route, then inspect all worlds, quality tiers and hero/terrain framing.
- **No new physical-GPU timings, renderer counters or 1% lows are claimed.** The frozen baseline remains the only numeric browser measurement referenced here. A named GPU/driver, CPU, OS, browser, power mode, warm-up and 60-second sample are still needed.
- Height fog/mist/god rays, cascaded/stable shadow improvements, avatar rim/contact shadows, four-layer terrain wetness/shoreline/reflection polish, broader weather states, authored biome prop kits, hero contact/foot adaptation, pooled combat telegraphs and full target-tier budgets are not complete.
- Production scanned PBR assets, hero topology/rig/animation, authored cinematic assets, volumetric cloud/water simulation and native Unreal/Nanite/Lumen/Niagara work remain separate production-art/engine milestones.

## Existing game data and integration boundaries

The change set retains the campaign save key `astrospace-campaign-v2`, mission/task IDs, progression data, the six planet/24 region data, Aether Flight unlock rules, existing social/auth/Supabase adapters, input mappings, audio bus API, landing Planet Forge route and the separate `/play/` route. Planet Forge keeps its pre-existing renderer; the optional composer is wired only into the playable scene.

The branch is based on the frozen Phase 1A/1C/2A-1 line. PR #14 and `main` were not merged or modified. The code is pushed to the feature branch; production deployment was not triggered.
