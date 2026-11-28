# Art, animation and VFX quality standard

## Visual direction

Hard science-fiction environments with cinematic scale, luminous accents and strong material identity. The world should feel physically coherent first, fantastical second. Use atmospheric depth, large readable silhouettes, carefully layered materials and lighting that supports navigation.

## Quality requirements

### Characters and creatures
- Production-ready topology and deformation-friendly edge flow.
- Consistent scale, silhouette and material response.
- Separate facial/body rigs where required, layered locomotion and contextual animation.
- Animation transitions must preserve foot/hand contact, momentum and anticipation.
- Powers need authored start-up, active, impact and recovery states.

### Planets and environments
- Distinct shape language visible from orbit.
- Layered terrain materials, macro-to-micro detail and believable erosion/biome transitions.
- Atmosphere, clouds, horizon scattering and day/night lighting tuned per world.
- Scatter systems and procedural placement must preserve authored landmarks.
- Ruins should communicate age, function and cultural identity.

### Combat and boss effects
Every major attack should have:
1. Anticipation and tell.
2. Travel/charge behavior.
3. Contact, hit-stop or environmental response.
4. Secondary particles/debris/light response.
5. Dissipation and recovery.
6. Audio cue with a distinct mix priority.

Boss attacks must remain readable at normal gameplay camera distance. Avoid excessive bloom that hides attack boundaries.

## Unreal implementation direction

- Nanite for suitable high-detail static geometry.
- Lumen with scalable quality tiers and controlled emissive contribution.
- Niagara for abilities, weather, trails and event effects; GPU simulation only where justified.
- Chaos for authored destruction and physics interaction.
- Animation Blueprints, Control Rig, Motion Warping and layered montages where they fit the character.
- Material Parameter Collections for global event/weather state.

## Performance and accessibility

Initial targets are hypotheses, not verified results. Profile on named min/target/high hardware tiers before sign-off. Build effect pooling, LOD, distance culling and scalability from the start. Offer reduced camera shake, reduced flash, lowered particle density and telegraphs that do not rely on color alone.

## Asset status

The supplied visual reference bundle currently contains text labels for concept subjects, but no usable PNG/JPG/WebP files or production 3D assets. All final models, textures, rigs, animations, cinematics, audio and polished VFX remain to be created or licensed.


## Enormous Extra Visual Update — browser implementation layer

The browser prologue now adds a per-biome instanced asset pass: broadleaf trees with individual leaf blades, fern and grass fields, reef branching, basalt pillars and magma seams, levitating fracture shards, cloud-island formations and faceted ice spires. Geometry is seeded per planet and emitted as instanced batches so the detail can scale with the selected profile. Terrain chunks also carry per-vertex slope/altitude variation on top of their generated PBR maps, and the sky/aurora layers use per-world shader palettes.

The new pass is a procedural environment-art expansion, not a substitute for scanned rock/foliage assets, authored hero props, film-quality character topology or physically simulated volumetric clouds. Visual acceptance still requires screenshots and GPU profiling on target hardware.


## Browser WebGL cinematic presentation layer

The browser prologue uses an optional post-processing module under assets/postfx.js. Keep it subordinate to gameplay readability:

- Performance profile renders directly. Balanced enables a high-threshold, low-strength bloom and a restrained per-planet grade. Cinematic/4K/8K add ambient occlusion and multisampled render targets where supported.
- Grade presets are authored as original procedural values for Kharon/Elyndra, Vespera/Nerith, Cinder/Kaldrax, Nox/Vanthris, Aureon/Orovane and Glaciera/Iskara. Cross-fade between grade targets; do not swap grades abruptly during travel.
- OutputPass stays last. The grade adds lift/gamma/gain, shadow/highlight tint, subtle vignette, fine film grain, small dither and very restrained edge chromatic aberration. Bloom threshold must protect mission markers, boss telegraphs and HUD linework.
- The Three.js addons must use the same pinned 0.170.0 module instance via the /play/ import map. If an addon, shader, resize or render step fails, disable the optional pipeline and use renderer.render directly.
- The shader grade replaces the old decorative CSS grade/grain only while active; retain the CSS selectors as a safe fallback.
- Reduced Flash & Bloom suppresses aberration and lowers bloom. Respect the operating-system reduced-motion preference as well as the in-game camera-motion setting.
- These are procedural browser effects. They are not volumetric path tracing, scanned materials or Unreal Engine/Niagara assets. Do not claim visual parity or GPU performance without per-world screenshots and named-hardware measurements.
