# AstroSpace milestone tracker

## Existing product foundations
- [x] Establish exploration-first product direction.
- [x] Define planetary lifecycle and destination access rules.
- [x] Add first-sector data and cosmic-event catalogue.
- [x] Add C++17 reference progression logic and tests.
- [x] Deploy the public interactive Flight Deck with six procedural planet looks.
- [x] Add the separate /play/ browser RPG route.
- [x] Define six original planets and 24 named exploration regions.
- [x] Add five sequential mandatory contracts in each region and two optional hidden caches.
- [x] Lock sequential region/planet progression; unlock Aether Flight after the first planet.
- [x] Add region atlas, story archive, local campaign save, scan pulse and timed anomaly shards.
- [x] Add 1K/2K/4K-adaptive procedural PBR surface maps, PMREM and 3×3 streamed terrain.
- [x] Add planet-specific ambience, interaction SFX, settings, photo mode and HUD controls.
- [x] Add account/social client adapters and RLS migration (service provisioning remains external).

## Browser cinematic upgrade — 2026-11-28
- [x] Add deterministic dev-only Playwright capture tooling and avatar/grazing debug bookmarks; actual capture run remains pending.
- [x] Add optional quality-gated post-processing with six planet grades, HalfFloat/MSAA targets, OutputPass and direct-render fallback.
- [x] Add Reduced Flash & Bloom accessibility preference and optional Photo Mode depth-of-field pass.
- [x] Add deterministic day/night/twilight lighting, fog/star/glow response and system reduced-motion handling.
- [x] Add shader-driven Elyndra river flow and a quality-scaled Nerith ocean surface.
- [x] Add uniform-driven wind to world grass and biome-detail foliage/grass with teardown hooks.
- [x] Add a procedural, instanced Vanthris black-hole event effect with quality budgets and disposal.
- [x] Add terrain-only camera boom collision with reusable raycaster/scratch buffers.
- [x] Add restrained A.R.I.A.-07 antenna/head/body/drive secondary motion without changing locomotion controls.
- [ ] Run the screenshot harness on a real browser and review 6 worlds × 5 profiles plus hero/terrain framing.
- [ ] Review shader output, readability, seams, water/shoreline and effect telegraphs on supported desktop/mobile browsers.
- [ ] Profile warm-up, p50/p95/1% low, render calls/triangles and GPU timer on named physical hardware; check 10-minute resource stability.
- [ ] Complete height fog/mist/god rays, stable shadow/contact/rim-light pass and four-layer terrain wetness/shoreline refinement.
- [ ] Expand weather states, biome-authored prop silhouettes and pooled combat/event VFX.
- [ ] Complete full photo-mode camera controls, shader warm-up and per-tier memory/performance budgets.

## Remaining engineering milestones
- [ ] Select and activate a dedicated AstroSpace Supabase project; apply the migration and configure Vercel environment variables.
- [ ] Create Unreal Engine project structure and source modules.
- [ ] Implement production third-person movement, traversal powers and scanner.
- [ ] Build Kharon's Rest greybox with one complete exploration chain.
- [ ] Prototype planet-state replication and authoritative event phase director.
- [ ] Build orbital flight prototype and homeworld launch sequence in Unreal.
- [ ] Produce hand-authored/scanned production character, ship and planet assets with baked PBR maps.
- [ ] Profile Nanite, Lumen, Niagara and Chaos on target hardware.

## Release gates
- A browser prototype is not a finished production game.
- No database migration without confirming the dedicated AstroSpace Supabase project.
- No production Unreal milestone is complete until it has a tested build, reviewed art, accessibility checks and measured performance.
- Do not claim visual sign-off or a device FPS target from CI/SwiftShader alone.
