# AstroSpace milestone tracker

## Completed
- [x] Establish exploration-first product direction.
- [x] Define planetary lifecycle and destination access rules.
- [x] Add first-sector data and cosmic-event catalogue.
- [x] Add C++17 reference progression logic and tests.
- [x] Deploy the public interactive Flight Deck with six procedural planet looks.
- [x] Add the separate /play/ browser RPG route.
- [x] Define six original planets and 24 named exploration regions.
- [x] Add five sequential mandatory contracts per region (story, survey, ruins, relic recovery and guardian).
- [x] Lock the next region behind 100% completion of the current region and the next planet behind all four regions.
- [x] Add two optional caches per region, scan pulse and timed planetary shard events.
- [x] Add region atlas, story archive, local campaign save and Aether Flight unlock after the first planet.
- [x] Add shared 1K/2K/4K-adaptive PBR surface maps (albedo, normal, roughness, height), PMREM environment lighting and 3×3 streamed terrain; retain per-world lighting and custom regional ruins.
- [x] Add generated planet-specific ambient audio and interaction sound effects.
- [x] Add settings, photo mode and HUD visibility controls.
- [x] Add account/social client adapters and an RLS-protected Supabase migration (backend provisioning still required).
- [x] Add automated campaign data/progression contract checks and update GitHub Actions validation.

## Browser cinematic visual upgrade — 2026-11-28
- [x] Add the dev-only Playwright capture harness and repeatable avatar/terrain camera bookmarks; actual screenshot run remains pending.
- [x] Add an optional post-processing foundation with per-planet grade, quality gating, HalfFloat/MSAA targets, OutputPass and direct-render fallback.
- [ ] Capture the six-world, five-tier screenshot set and review all gameplay/HUD silhouettes on a supported desktop browser.
- [ ] Implement Phase 2 atmosphere, height fog, mist, god rays and layered horizon depth.
- [ ] Implement Phase 3 stable shadows, avatar rim/back light and contact shadows.
- [ ] Implement Phase 4 four-layer terrain response, grazing-angle detail and LOD-ring visual review.
- [ ] Implement Phase 5 Nerith and Elyndra water, including shoreline foam and reflection quality tiers.
- [ ] Implement Phase 6 wind-driven vegetation, rock/crystal forms and weathered ruin kits.
- [ ] Implement Phase 7 hero secondary motion, contact adaptation and thruster VFX.
- [ ] Implement Phase 8 pooled biome/event VFX and attack readability pass.
- [ ] Implement Phase 9 photo-mode depth of field, camera collision, shader warm-up, memory checks and tier budgets.

## Next engineering milestones
- [ ] Complete visual QA in supported desktop/mobile browsers; profile WebGL load and frame time on target devices.
- [ ] Select and activate a dedicated AstroSpace Supabase project; apply the migration and configure Vercel environment variables.
- [ ] Design and review the first database schema and RLS ownership policies.
- [ ] Create Unreal Engine project structure and source modules.
- [ ] Implement production third-person movement, traversal powers and scanner.
- [ ] Build Kharon's Rest greybox with one complete exploration chain.
- [ ] Prototype planet state replication and authoritative event phase director.
- [ ] Build orbital flight prototype and homeworld launch sequence in Unreal.
- [ ] Produce hand-authored/scanned production character, ship and planet assets with baked PBR maps; browser maps are procedural placeholders.
- [ ] Profile Nanite, Lumen, Niagara and Chaos on target hardware.

## Release gates
- A browser prototype is not considered a finished playable game.
- No database migration without confirming the dedicated AstroSpace Supabase project.
- No production Unreal gameplay milestone is complete until it has a tested build, reviewed art, accessibility checks and measured performance.
