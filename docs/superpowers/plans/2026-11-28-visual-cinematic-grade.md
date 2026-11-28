# AstroSpace Cinematic Visual Upgrade — Implementation Plan

> **For agentic workers:** Execute inline, in phase order. Every module receives a contract test and every visual layer retains a direct-render fallback.

**Goal:** Upgrade the browser RPG's visual presentation toward an original cinematic hard-sci-fi identity while preserving the campaign, save format, gameplay balance and existing runtime contracts.

**Architecture:** Keep the static ES-module deployment and pinned Three.js 0.170.0. Add isolated optional render layers under `assets/`; `play/play.js` only creates, updates, sizes and renders them. The renderer remains the reliable fallback.

**Tech Stack:** Three.js 0.170.0, WebGL postprocessing examples from the same jsDelivr release, vanilla ES modules, Node contract tests, GitHub Actions and optional dev-only Playwright capture.

**Spec:** User-provided visual upgrade prompt (94 lines, 2026-11-28).

## Global Constraints
- No bundler or build step; Three.js core and addons must resolve to exactly one 0.170.0 module instance.
- Preserve `astrospace-campaign-v2`, save shape, planet/region IDs, campaign logic, social/auth/Supabase and animation-facing avatar property names.
- Optional rendering layers must fail closed to the previous direct-render path.
- Preserve guarded source strings and CSS selectors used by CI; update cache-bust query strings and contract tests together.
- Honor reduced motion/flash, maintain visible gameplay telegraphs and keep authored assets clearly distinguished from procedural assets.
- Do not report visual capture or GPU performance results unless actually measured on a named browser/device.

## Review Focus
- Addon import or shader compilation failure at boot or during a quality change — test direct-render fallback.
- Performance profile, adaptive scale or debug `off=post` toggles — test no composer work on the direct path.
- Planet change during grade interpolation — test all six ids and smooth target changes without campaign mutation.
- Reduced-motion/reduced-flash settings — test grade and bloom limits without changing movement/campaign data.
- Screenshot capture with a missing server, missing Playwright install or unsupported WebGL — fail with an actionable error and keep partial artifacts.

## Tasks
1. **Phase 0 — capture harness:** add a dev-only Playwright script and baseline/QA documentation. It must use deterministic seed/bookmarks, record overlay renderer counters, and never enter CI.
2. **Phase 1 — post-processing:** add an import-mapped, quality-gated EffectComposer pipeline with optional GTAO, high-threshold bloom, per-planet grade, grain/dither/vignette and OutputPass. Preserve direct rendering on failure.
3. **Phases 2–8 — isolated visual layers:** implement atmosphere, stable lighting, terrain response, water, biome motion/props, avatar secondary motion and pooled VFX as separate testable modules. Keep existing gameplay APIs unchanged.
4. **Phase 9 — camera/UI/performance:** add photo controls, accessible HUD polish, warm-up/disposal checks and documented per-tier budgets.
5. **Release evidence:** update art standards, PBR pipeline, README and TASKS.md; create `docs/visual-qa/REPORT.md`. Hardware screenshots and GPU measurements remain pending until captured on a real browser/GPU.

## Execution Notes
- The GitHub branch is based on `phase/1a-measurement-harness` so the frozen baseline, QualityProfile, scratch-vector reuse and terrain LOD work remain intact.
- The execution environment cannot resolve github.com for a local checkout; changes are authored via the connected GitHub API and verified with GitHub Actions after each push. Local/browser-only checks will be reported as unavailable rather than inferred.
- The user explicitly authorized execution and pushing. The branch will be pushed; `main` and PR #14 will not be merged or modified.
