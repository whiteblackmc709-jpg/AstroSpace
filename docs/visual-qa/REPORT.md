# AstroSpace visual upgrade report

**Branch:** visual/cinematic-grade  
**Base:** phase/1a-measurement-harness at fb52312968b0439e01562a2991337de211204b3d  
**Status:** Phase 0 capture tooling and Phase 1 post-processing foundation implemented; browser visual QA and Phases 2–9 remain open.

## Delivered

### Phase 0 — deterministic capture tooling
- Added tools/capture.mjs, an optional Playwright/Chromium dev tool. It captures six worlds × five quality tiers plus avatar-closeup and terrain-grazing shots, and writes screenshot files and renderer overlay/console records to docs/visual-qa/<phase>/.
- Pinned diagnostic bookmarks avatar and grazing were added to the debug harness and its tests.
- The existing immutable baseline was copied into baseline.md by reference, with its exact five-bookmark counters. The capture itself has **not** been run in this environment.

### Phase 1 — post-processing foundation
- Added assets/postfx.js: pinned Three.js 0.170.0 addon loader, HalfFloat render target, MSAA samples for high tiers, optional GTAO, high-threshold bloom, per-planet grade shader (lift/gamma/gain, split tint, vignette, film grain, dither and restrained edge chromatic aberration), and OutputPass last.
- Quality policy: Performance renders directly; Balanced enables bloom + grade; Cinematic/4K/8K enable AO + MSAA where supported. WebGL1 may use SMAA as a fallback.
- The pipeline catches addon, resize, update and render failures and switches to the previous direct-render path. The existing .world-grade / .film-grain selectors remain and become transparent only while the shader grade is active.
- Added a user-facing “Reduce Flash & Bloom” preference without changing astrospace-campaign-v2; operating-system reduced-motion preference is also honored by the renderer settings.
- Added an import map for the exact same Three.js 0.170.0 URL used by the game module, so post-processing addons resolve one Three.js instance.

## Validation evidence

- GitHub Actions run [46127902623](https://github.com/whiteblackmc709-jpg/AstroSpace/actions/runs/46127902623) for commit 9066278047137830a5fee92cbd6f56982bcaef47: **success**.
- The workflow includes JavaScript syntax checks, website/player HTML/CSS contracts, six-world Three.js runtime initialization, PBR and resource lifecycle checks, terrain LOD, campaign and flight contracts, post-FX contract tests, and C++ build/CTest/JSON validation.
- New test tests/test_postfx.mjs checks five quality tiers, six world grades, HalfFloat/MSAA target setup, OutputPass order, direct-render fallback, import-map pinning and reduced-flash wiring.
- The post-FX contract was first observed failing in CI on the missing module and subsequently on incorrect SMAA gating / malformed test assertions; these were corrected, and the full workflow passed on the commit linked above.

## Not yet verified / remaining phases

- **No before/after screenshots were generated here.** The capture harness has been added but not executed in a real browser session.
- **No GPU timings or new renderer.info counts are claimed.** The frozen baseline remains the only measured set referenced in baseline.md. A real device, GPU/driver identification and controlled warm-up/capture are still required.
- Phase 2 atmospheric fog/mist/god rays and richer sky; Phase 3 stable/cascaded shadows and avatar rim/contact lighting; Phase 4 multi-layer terrain response; Phase 5 Nerith/Elyndra water; Phase 6 wind/rock/ruin art; Phase 7 hero/cloth/foot adaptation; Phase 8 pooled biome/event VFX; Phase 9 camera/photo-mode/memory/per-tier budgets remain **not implemented in this branch**.
- Production art, scanned PBR sets, authored rigged hero and cinematic assets remain separate art work. This is browser WebGL and procedural shading, not ray tracing, Unreal Engine rendering or parity with a commercial title.

## Safety of existing game data

The save key and format, campaign progression data, planet/region IDs, social/auth/Supabase modules, and avatar animation property names were not intentionally changed. The duplicate begin-button handler in initGame was removed; its existing single binding in bindUI remains. PR #14 and main were not merged or modified.
