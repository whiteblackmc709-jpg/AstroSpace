# AstroSpace browser PBR rendering pipeline

This document describes the shared visual pipeline used by the public Planet Forge and the /play/ browser RPG scene.

## Surface map set

assets/pbr-surfaces.js synthesises four deterministic, biome-seeded maps:

- **Albedo (RGBA8, sRGB):** biome colour, coastline/shelf transitions, volcanic emissive fissures, gas-giant bands/storms, rift plates and polar ice.
- **Normal (RGBA8, linear):** tangent-space normals derived from the generated height field.
- **Roughness (RGBA8, linear):** physically meaningful micro-surface response. The scalar value is packed in both RG channels; Three.js samples the green channel of roughnessMap.
- **Height (R8, linear):** bump detail for ground and bump/displacement detail for the planetary sphere.

Textures use mipmaps and device-supported anisotropy. Albedo is explicitly tagged sRGB; normal, roughness and height remain linear data. Compact RGB/RG layouts reduce CPU/GPU texture memory while retaining full channel precision.

## Adaptive texture tiers

| Profile | Tile maps | Equirectangular planet maps | Intended use |
|---|---:|---:|---|
| Performance | 1024 × 1024 | 1024 × 512 | integrated / lower-memory GPUs |
| Balanced | 2048 × 2048 | 2048 × 1024 | default |
| Cinematic | 4096 × 4096 | 4096 × 2048 | only when reported device memory is at least 8 GB and GPU max texture size permits it |

The final size is clamped to renderer.capabilities.maxTextureSize. A Cinematic label does not override the device limit. The app can scale the WebGL drawing buffer with device pixel ratio independently from the PBR map resolution; actual screen pixels depend on viewport, DPR, GPU and browser compositor.

## Lighting and response

Both scenes use a procedural 1024 × 512 equirectangular environment converted through Three.js PMREM for image-based reflections. The maps are attached to MeshPhysicalMaterial with biome-specific roughness, clearcoat, sheen and height response. This is physically based browser rendering, not ray tracing or a claim of native-game lighting parity.

The homepage uses equirectangular planetary maps, a cloud shell and atmospheric rim. The /play/ ground uses 3 × 3 streamed 900-unit terrain chunks; the four maps are generated once for the active planet/quality and shared by its chunks. Obsolete generation requests cancel at frame-batch boundaries. Quality changes reuse an in-flight request when possible and dispose the previous texture bundle after a replacement has been installed.

## Verification

Run from the repository root:

    node tests/test_campaign.mjs
    node tests/test_pbr_surface.mjs
    PBR_TEST_QUALITY=balanced PBR_TEST_ASPECT=tile node tests/test_pbr_surface.mjs

The PBR contract tests sizing and GPU caps, both map aspect ratios, RGBA formats, roughness green-channel data, height-map attachment, cancellation, all six biome generators and texture disposal. Chromium smoke tests verify the homepage loads its PBR maps and that /play/ can initialise WebGL, open settings, switch to Cinematic and complete a 2K terrain map on a simulated 4 GB device.

The test browser uses SwiftShader software rendering. Its timings are not representative of a discrete GPU. No real-device 4K performance claim is made. Final high-end appearance still requires authored/scanned PBR asset sets, detailed character/ship models, water volumes, volumetric cloud layers and production-grade environment art.


## Enormous Extra Visual Update — close-range surface and biome pass

The playable terrain now combines higher segment tiers, biome-aware vertex variation, sharper relief sampling, the streamed PBR maps and a separate instanced detail layer per biome. The layer is quality-budgeted and contains forest canopy/leaf geometry, fern blades and ground cover, reef fans and bioluminescent nodes, basalt and fissure meshes, floating gravity fragments, high-altitude cloud islands, and cryosphere spires/fragments. A wider atmospheric shader, star layers and multi-band aurora ribbons add sky depth. Reflections now use a 2048 × 1024 procedural nebula environment.

The new detail meshes remain procedural and use GPU instancing; this update does not claim authored photogrammetry, native Nanite/Lumen, ray tracing or parity with a commercial Unreal Engine title. 

## Optional cinematic post-processing (Phase 1)

The /play renderer now wires assets/postfx.js as an optional composition stage. The page import map pins both the core specifier and the examples/jsm/ addon path to Three.js 0.170.0, matching the direct module URL in play.js. Do not introduce a second Three.js instance.

The high-level order is:

1. RenderPass.
2. GTAOPass when the selected quality profile enables AO and the addon initializes.
3. UnrealBloomPass with a high emissive threshold.
4. A custom per-world grade pass (lift/gamma/gain, split shadow/highlight tint, vignette, film grain, subtle chromatic edge shift and dithering).
5. SMAA only as a WebGL1 fallback when MSAA is unavailable.
6. OutputPass last, where final tone mapping and output color conversion are applied.

The composer target uses HalfFloatType and multisample count 4 for Cinematic/4K and 8 for 8K, subject to browser/WebGL support. Performance uses renderer.render directly. Balanced uses bloom + grade. The higher tiers enable AO plus the target samples. Composer pixel ratio and size follow the same render scale set by syncRenderScale(), including adaptive governor changes.

All addon construction and frame operations are isolated. A failed import, shader update, resize or composer render disposes the optional pipeline and returns to the original direct render path. Debug query off=post forces this fallback. The CSS .world-grade and .film-grain selectors remain in the stylesheet and are transparent only when the shader grade is active.

The Reduced Flash & Bloom toggle reduces bloom energy and disables chromatic aberration. System reduced-motion preference is combined with the existing game setting. Keep the mission marker, guardian telegraph and HUD contrast tests as the priority when adjusting the grade.

The automated post-FX contract covers profile selection, all six procedural grade presets, HalfFloat/MSAA setup, OutputPass ordering, quality switching, resize propagation and failure fallback. This test is not a substitute for a browser visual review. No new per-tier GPU timing or per-world screenshot is claimed until the development capture harness is run on a named browser/GPU configuration.


## Environment animation and water surfaces

The playable scene samples a deterministic local atmosphere cycle from elapsed visual time. The cycle returns daylight, night and twilight weights plus a sun direction; it does not advance mission/campaign time. The composition root interpolates per-world lighting and fog and adjusts star/glow response.

`attachInstancedWind` adds a shared time/strength uniform pair to instanced vegetation materials. It bends the blade vertex position in the vertex shader and updates only the time uniform each frame. Biome detail registers unique materials at construction and disposes the hook when the detail group is replaced.

`attachWaterSurface` adds small multi-frequency vertical waves, depth tint, view-angle response and moving foam accents to an existing PBR material. `createOceanSurface` uses quality-tier tessellation for Nerith. The current ocean is a bounded procedural patch; it does not include shoreline foam simulation, wave/reflection probes, refraction, or physically based fluid dynamics.

## Other optional visual systems

- `createBlackHoleEventVfx` builds a seeded instanced debris field, dark singularity core, glow shell, torus lens rings and accretion disk. The event owner removes/disposes the group at event end.
- `resolveCameraClip` clamps the third-person boom against the streamed terrain only, reusing caller-owned scratch vectors and hit array.
- `assets/postfx.js` includes optional BokehPass DOF for Photo Mode; the effect is inserted before OutputPass and disposed when Photo Mode exits.

These modules have contract tests and are included in CI. Shader screenshots and physical-GPU performance measurements are still pending.
