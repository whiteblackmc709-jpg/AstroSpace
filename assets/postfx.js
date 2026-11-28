const freezeGrade = (grade) => Object.freeze({
  lift: Object.freeze([...grade.lift]),
  gamma: Object.freeze([...grade.gamma]),
  gain: Object.freeze([...grade.gain]),
  shadowTint: Object.freeze([...grade.shadowTint]),
  highlightTint: Object.freeze([...grade.highlightTint]),
  vignette: grade.vignette,
  grain: grade.grain,
  aberration: grade.aberration
});

export const POSTFX_QUALITY_PROFILES = Object.freeze({
  performance: Object.freeze({
    quality: "performance", enabled: false, bloom: false, ao: false,
    smaa: false, samples: 0, bloomThreshold: 1.18, bloomStrength: 0.2
  }),
  balanced: Object.freeze({
    quality: "balanced", enabled: true, bloom: true, ao: false,
    smaa: false, samples: 0, bloomThreshold: 1.18, bloomStrength: 0.2
  }),
  cinematic: Object.freeze({
    quality: "cinematic", enabled: true, bloom: true, ao: true,
    smaa: true, samples: 4, bloomThreshold: 1.22, bloomStrength: 0.22
  }),
  "4k": Object.freeze({
    quality: "4k", enabled: true, bloom: true, ao: true,
    smaa: true, samples: 4, bloomThreshold: 1.24, bloomStrength: 0.22
  }),
  "8k": Object.freeze({
    quality: "8k", enabled: true, bloom: true, ao: true,
    smaa: true, samples: 8, bloomThreshold: 1.26, bloomStrength: 0.2
  })
});

export function resolvePostFXProfile(quality = "balanced") {
  return POSTFX_QUALITY_PROFILES[quality] || POSTFX_QUALITY_PROFILES.balanced;
}

export const PLANET_GRADE_PRESETS = Object.freeze({
  kharon: freezeGrade({
    lift: [0.002, 0.006, 0.004], gamma: [1.02, 1.015, 0.985], gain: [1.045, 1.035, 1.0],
    shadowTint: [0.018, 0.045, 0.052], highlightTint: [0.045, 0.024, 0.006],
    vignette: 0.16, grain: 0.012, aberration: 0.0002
  }),
  vespera: freezeGrade({
    lift: [0.002, 0.008, 0.014], gamma: [1.015, 1.0, 0.98], gain: [0.98, 1.055, 1.075],
    shadowTint: [0.005, 0.038, 0.065], highlightTint: [0.012, 0.055, 0.05],
    vignette: 0.13, grain: 0.01, aberration: 0.00016
  }),
  cinder: freezeGrade({
    lift: [0.012, 0.003, 0.001], gamma: [0.985, 1.025, 1.045], gain: [1.075, 1.015, 0.965],
    shadowTint: [0.055, 0.018, 0.012], highlightTint: [0.065, 0.026, 0.008],
    vignette: 0.2, grain: 0.016, aberration: 0.00018
  }),
  nox: freezeGrade({
    lift: [0.005, 0.004, 0.014], gamma: [1.035, 1.025, 0.975], gain: [1.025, 1.005, 1.085],
    shadowTint: [0.035, 0.025, 0.075], highlightTint: [0.035, 0.02, 0.075],
    vignette: 0.22, grain: 0.014, aberration: 0.00025
  }),
  aureon: freezeGrade({
    lift: [0.012, 0.008, 0.003], gamma: [0.985, 1.0, 1.02], gain: [1.065, 1.045, 1.015],
    shadowTint: [0.045, 0.026, 0.036], highlightTint: [0.075, 0.05, 0.022],
    vignette: 0.14, grain: 0.01, aberration: 0.00015
  }),
  glaciera: freezeGrade({
    lift: [0.004, 0.01, 0.018], gamma: [1.025, 1.0, 0.98], gain: [1.0, 1.045, 1.09],
    shadowTint: [0.018, 0.04, 0.075], highlightTint: [0.035, 0.065, 0.09],
    vignette: 0.15, grain: 0.01, aberration: 0.00016
  })
});

export function getPlanetGrade(planetId) {
  return PLANET_GRADE_PRESETS[planetId] || PLANET_GRADE_PRESETS.kharon;
}

const GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uLift: { value: [0, 0, 0] },
    uGamma: { value: [1, 1, 1] },
    uGain: { value: [1, 1, 1] },
    uShadowTint: { value: [0, 0, 0] },
    uHighlightTint: { value: [0, 0, 0] },
    uVignette: { value: 0.15 },
    uGrain: { value: 0.01 },
    uAberration: { value: 0.00015 },
    uReducedFlash: { value: 0 },
    uTime: { value: 0 },
    uResolution: { value: [1, 1] }
  },
  vertexShader: `varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `uniform sampler2D tDiffuse;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uAberration;
    uniform float uReducedFlash;
    uniform float uTime;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centred = vUv - 0.5;
      float radial = dot(centred, centred);
      vec2 direction = normalize(centred + vec2(0.00001));
      float fringe = uAberration * (1.0 + radial * 2.2) * (1.0 - uReducedFlash);
      vec2 split = direction * fringe;
      vec3 source;
      source.r = texture2D(tDiffuse, clamp(vUv + split, 0.001, 0.999)).r;
      source.g = texture2D(tDiffuse, vUv).g;
      source.b = texture2D(tDiffuse, clamp(vUv - split, 0.001, 0.999)).b;

      vec3 corrected = max(vec3(0.0), source + uLift);
      corrected = pow(corrected, 1.0 / max(uGamma, vec3(0.001))) * uGain;
      float luminance = dot(corrected, vec3(0.2126, 0.7152, 0.0722));
      float shadows = 1.0 - smoothstep(0.02, 0.68, luminance);
      float highlights = smoothstep(0.42, 0.98, luminance);
      corrected += uShadowTint * shadows + uHighlightTint * highlights;

      float edge = smoothstep(0.16, 0.72, length(centred * vec2(1.0, uResolution.y / max(1.0, uResolution.x))));
      corrected *= 1.0 - edge * uVignette;

      float grain = (hash12(gl_FragCoord.xy + vec2(uTime * 17.0, uTime * 31.0)) - 0.5);
      corrected += grain * uGrain * (1.0 - uReducedFlash * 0.45);
      float dither = (hash12(gl_FragCoord.yx + 19.19) - 0.5) / 255.0;
      corrected += dither;
      gl_FragColor = vec4(max(corrected, vec3(0.0)), 1.0);
    }`
};

function createGradeShader(THREE, width, height) {
  return {
    ...GRADE_SHADER,
    uniforms: {
      tDiffuse: { value: null },
      uLift: { value: vector3(THREE, [0, 0, 0]) },
      uGamma: { value: vector3(THREE, [1, 1, 1]) },
      uGain: { value: vector3(THREE, [1, 1, 1]) },
      uShadowTint: { value: vector3(THREE, [0, 0, 0]) },
      uHighlightTint: { value: vector3(THREE, [0, 0, 0]) },
      uVignette: { value: 0.15 },
      uGrain: { value: 0.01 },
      uAberration: { value: 0.00015 },
      uReducedFlash: { value: 0 },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(width, height) }
    }
  };
}

const DEFAULT_ADDON_LOADER = async () => {
  const [composer, renderPass, bloom, shader, output, gtao, smaa, bokeh] = await Promise.all([
    import("three/addons/postprocessing/EffectComposer.js"),
    import("three/addons/postprocessing/RenderPass.js"),
    import("three/addons/postprocessing/UnrealBloomPass.js"),
    import("three/addons/postprocessing/ShaderPass.js"),
    import("three/addons/postprocessing/OutputPass.js"),
    import("three/addons/postprocessing/GTAOPass.js").catch(() => null),
    import("three/addons/postprocessing/SMAAPass.js").catch(() => null),
    import("three/addons/postprocessing/BokehPass.js").catch(() => null)
  ]);
  return { EffectComposer: composer, RenderPass: renderPass, UnrealBloomPass: bloom,
    ShaderPass: shader, OutputPass: output, GTAOPass: gtao, SMAAPass: smaa, BokehPass: bokeh };
};

function resolveConstructor(module, name) {
  return module?.[name] || module?.default || module || null;
}

function vector3(THREE, values) {
  if (THREE.Vector3) return new THREE.Vector3(values[0], values[1], values[2]);
  return {
    x: values[0], y: values[1], z: values[2],
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  };
}

function setVector3(target, values) {
  if (target?.set) target.set(values[0], values[1], values[2]);
  else if (target) {
    target.x = values[0]; target.y = values[1]; target.z = values[2];
  }
}

function fallbackController(renderer, warning = null) {
  let enabled = false;
  let currentPlanet = "kharon";
  let reducedFlash = false;
  return {
    composer: null,
    isAvailable: () => false,
    isEnabled: () => false,
    getProfile: () => resolvePostFXProfile("performance"),
    getPlanet: () => currentPlanet,
    getReducedFlash: () => reducedFlash,
    setEnabled(value) { enabled = !!value; return false; },
    setQuality() { return false; },
    setPlanet(id) { currentPlanet = PLANET_GRADE_PRESETS[id] ? id : "kharon"; },
    setReducedFlash(value) { reducedFlash = !!value; },
    setPhotoMode() { return false; },
    supportsPhotoMode() { return false; },
    getPhotoMode() { return false; },
    setSize() {},
    update() {},
    render(scene, camera) { renderer.render(scene, camera); },
    dispose() { enabled = false; },
    warning
  };
}

/**
 * Optional post-processing controller. The renderer remains the source of truth
 * and is used directly whenever addons fail, quality is Performance, or post FX
 * are disabled. Addons resolve through the play page's pinned import map.
 */
export async function createPostProcessingPipeline(THREE, renderer, options = {}) {
  const onWarning = typeof options.onWarning === "function" ? options.onWarning : () => {};
  if (!THREE || !renderer?.render) return fallbackController(renderer || { render() {} });

  let width = Math.max(1, Math.floor(options.width || 1));
  let height = Math.max(1, Math.floor(options.height || 1));
  let pixelRatio = Math.max(0.25, Number(options.pixelRatio) || 1);
  let profile = resolvePostFXProfile(options.quality);
  let requestedEnabled = options.enabled !== false;
  let reducedFlash = options.reducedFlash === true;
  let planetId = PLANET_GRADE_PRESETS[options.planetId] ? options.planetId : "kharon";
  let composer = null, renderPass = null, aoPass = null, bloomPass = null, bokehPass = null;
  let gradePass = null, outputPass = null, smaaPass = null, target = null;
  let BokehPass = null;
  let photoMode = false;
  let targetGrade = getPlanetGrade(planetId);
  const currentGrade = {
    lift: [...targetGrade.lift], gamma: [...targetGrade.gamma], gain: [...targetGrade.gain],
    shadowTint: [...targetGrade.shadowTint], highlightTint: [...targetGrade.highlightTint],
    vignette: targetGrade.vignette, grain: targetGrade.grain, aberration: targetGrade.aberration
  };
  let failed = false;

  const warn = (message, error) => {
    try { onWarning(message, error); } catch {}
  };
  const disposeComposer = () => {
    try { composer?.dispose?.(); } catch {}
    try { target?.dispose?.(); } catch {}
    for (const pass of [aoPass, bloomPass, gradePass, bokehPass, outputPass, smaaPass]) {
      try { pass?.dispose?.(); } catch {}
    }
    composer = renderPass = aoPass = bloomPass = gradePass = bokehPass = outputPass = smaaPass = target = null;
    photoMode = false;
  };

  try {
    const addons = await (options.loadAddons || DEFAULT_ADDON_LOADER)();
    const EffectComposer = resolveConstructor(addons?.EffectComposer, "EffectComposer");
    const RenderPass = resolveConstructor(addons?.RenderPass, "RenderPass");
    const UnrealBloomPass = resolveConstructor(addons?.UnrealBloomPass, "UnrealBloomPass");
    const ShaderPass = resolveConstructor(addons?.ShaderPass, "ShaderPass");
    const OutputPass = resolveConstructor(addons?.OutputPass, "OutputPass");
    const GTAOPass = resolveConstructor(addons?.GTAOPass, "GTAOPass");
    const SMAAPass = resolveConstructor(addons?.SMAAPass, "SMAAPass");
    BokehPass = resolveConstructor(addons?.BokehPass, "BokehPass");
    if (![EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass].every(value => typeof value === "function")) {
      throw new Error("Required Three.js post-processing addons are unavailable.");
    }

    target = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false
    });
    target.samples = profile.samples;
    composer = new EffectComposer(renderer, target);
    composer.setPixelRatio?.(pixelRatio);
    composer.setSize(width, height);
    renderPass = new RenderPass(options.scene, options.camera);
    composer.addPass(renderPass);

    if (profile.ao && typeof GTAOPass === "function") {
      aoPass = new GTAOPass(options.scene, options.camera, width, height);
      if (GTAOPass.OUTPUT?.Default !== undefined) aoPass.output = GTAOPass.OUTPUT.Default;
      composer.addPass(aoPass);
    }

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.round(width * pixelRatio)), Math.max(1, Math.round(height * pixelRatio))),
      profile.bloomStrength, 0.16, profile.bloomThreshold
    );
    composer.addPass(bloomPass);
    gradePass = new ShaderPass(createGradeShader(THREE, width, height));
    composer.addPass(gradePass);

    if (profile.smaa && renderer.capabilities?.isWebGL2 === false && typeof SMAAPass === "function") {
      smaaPass = new SMAAPass(width * pixelRatio, height * pixelRatio);
      composer.addPass(smaaPass);
    }

    outputPass = new OutputPass();
    composer.addPass(outputPass);
    target.samples = profile.samples;
    if (composer.renderTarget1) composer.renderTarget1.samples = profile.samples;
    if (composer.renderTarget2) composer.renderTarget2.samples = profile.samples;
    failed = false;
  } catch (error) {
    disposeComposer();
    failed = true;
    warn("AstroSpace post-processing unavailable; direct rendering remains active.", error);
    return fallbackController(renderer, error);
  }

  const applyProfile = () => {
    if (aoPass) aoPass.enabled = profile.ao;
    if (bloomPass) {
      bloomPass.enabled = profile.bloom;
      bloomPass.threshold = profile.bloomThreshold;
      bloomPass.strength = reducedFlash ? profile.bloomStrength * 0.18 : profile.bloomStrength;
    }
    if (gradePass) gradePass.enabled = profile.enabled;
    if (smaaPass) smaaPass.enabled = profile.smaa;
    if (outputPass) outputPass.enabled = true;
    if (target) target.samples = profile.samples;
    if (composer?.renderTarget1) composer.renderTarget1.samples = profile.samples;
    if (composer?.renderTarget2) composer.renderTarget2.samples = profile.samples;
  };

  const writeGradeUniforms = (dt) => {
    if (!gradePass?.uniforms) return;
    const blend = 1 - Math.exp(-Math.max(0, dt) * 2.8);
    for (const key of ["lift", "gamma", "gain", "shadowTint", "highlightTint"]) {
      const from = currentGrade[key], to = targetGrade[key];
      for (let i = 0; i < 3; i++) from[i] += (to[i] - from[i]) * blend;
      const uniformName = key === "shadowTint" ? "uShadowTint"
        : key === "highlightTint" ? "uHighlightTint" : "u" + key[0].toUpperCase() + key.slice(1);
      setVector3(gradePass.uniforms[uniformName]?.value, from);
    }
    for (const key of ["vignette", "grain", "aberration"]) {
      currentGrade[key] += (targetGrade[key] - currentGrade[key]) * blend;
    }
    gradePass.uniforms.uVignette.value = currentGrade.vignette;
    gradePass.uniforms.uGrain.value = currentGrade.grain;
    gradePass.uniforms.uAberration.value = reducedFlash ? 0 : currentGrade.aberration;
    gradePass.uniforms.uReducedFlash.value = reducedFlash ? 1 : 0;
    gradePass.uniforms.uTime.value += Math.max(0, dt);
    const resolution = gradePass.uniforms.uResolution?.value;
    if (resolution?.set) resolution.set(width * pixelRatio, height * pixelRatio);
    else if (resolution) {
      resolution[0] = width * pixelRatio; resolution[1] = height * pixelRatio;
    }
  };

  applyProfile();
  return {
    composer,
    isAvailable: () => !failed && !!composer,
    isEnabled: () => !failed && !!composer && requestedEnabled && profile.enabled,
    getProfile: () => profile,
    getPlanet: () => planetId,
    getReducedFlash: () => reducedFlash,
    setEnabled(value) { requestedEnabled = !!value; return this.isEnabled(); },
    setQuality(quality) {
      profile = resolvePostFXProfile(quality);
      applyProfile();
      return this.isEnabled();
    },
    setPlanet(id) {
      if (!PLANET_GRADE_PRESETS[id]) return false;
      planetId = id;
      targetGrade = getPlanetGrade(id);
      return true;
    },
    setReducedFlash(value) {
      reducedFlash = !!value;
      applyProfile();
      if (gradePass?.uniforms?.uReducedFlash) gradePass.uniforms.uReducedFlash.value = reducedFlash ? 1 : 0;
    },
    setPhotoMode(enabled, focusDistance = 24) {
      const requested = !!enabled;
      if (!requested) {
        if (bokehPass) {
          try { composer?.removePass?.(bokehPass); } catch (error) {
            warn("Photo Mode depth-of-field pass could not be detached cleanly.", error);
          }
          try { bokehPass.dispose?.(); } catch {}
          bokehPass = null;
        }
        photoMode = false;
        return false;
      }
      if (!this.isEnabled() || typeof BokehPass !== "function") return false;
      const focus = Math.max(4, Math.min(160, Number(focusDistance) || 24));
      if (bokehPass) {
        if (bokehPass.uniforms?.focus) bokehPass.uniforms.focus.value = focus;
        if (bokehPass.uniforms?.aperture) bokehPass.uniforms.aperture.value = 0.000035;
        photoMode = true;
        return true;
      }
      try {
        bokehPass = new BokehPass(options.scene, options.camera, {
          focus,
          aperture: 0.000035,
          maxblur: reducedFlash ? 0.003 : 0.006,
          width: Math.max(1, Math.round(width * pixelRatio)),
          height: Math.max(1, Math.round(height * pixelRatio))
        });
        const outputIndex = composer?.passes?.indexOf(outputPass) ?? -1;
        if (outputIndex >= 0 && composer?.insertPass) composer.insertPass(bokehPass, outputIndex);
        else if (outputIndex >= 0 && Array.isArray(composer?.passes)) composer.passes.splice(outputIndex, 0, bokehPass);
        else {
          bokehPass.dispose?.();
          bokehPass = null;
          return false;
        }
        photoMode = true;
        return true;
      } catch (error) {
        try { bokehPass?.dispose?.(); } catch {}
        bokehPass = null;
        photoMode = false;
        warn("Photo Mode depth-of-field is unavailable; the normal cinematic image remains active.", error);
        return false;
      }
    },
    getPhotoMode: () => photoMode,
    supportsPhotoMode: () => typeof BokehPass === "function" && !!composer?.passes,
    setSize(nextWidth, nextHeight, nextPixelRatio = pixelRatio) {
      const w = Math.max(1, Math.floor(nextWidth || width));
      const h = Math.max(1, Math.floor(nextHeight || height));
      width = w; height = h;
      pixelRatio = Math.max(0.25, Number(nextPixelRatio) || 1);
      try {
        composer?.setPixelRatio?.(pixelRatio);
        composer?.setSize(w, h);
        bloomPass?.resolution?.set?.(Math.max(1, Math.round(w * pixelRatio)), Math.max(1, Math.round(h * pixelRatio)));
        if (smaaPass?.setSize) smaaPass.setSize(w * pixelRatio, h * pixelRatio);
        if (bokehPass?.setSize) bokehPass.setSize(w * pixelRatio, h * pixelRatio);
      } catch (error) {
        warn("Post-processing resize failed; direct rendering remains active.", error);
        failed = true;
        disposeComposer();
      }
    },
    update(dt) {
      try { writeGradeUniforms(dt); }
      catch (error) {
        warn("Post-processing grade update failed; direct rendering remains active.", error);
        failed = true;
        disposeComposer();
      }
    },
    render(scene, camera) {
      if (!this.isEnabled()) {
        renderer.render(scene, camera);
        return;
      }
      try {
        if (renderPass) {
          if (scene) renderPass.scene = scene;
          if (camera) renderPass.camera = camera;
        }
        composer.render();
      } catch (error) {
        warn("Post-processing render failed; switching to direct rendering.", error);
        failed = true;
        disposeComposer();
        renderer.render(scene, camera);
      }
    },
    dispose() {
      disposeComposer();
      failed = true;
      requestedEnabled = false;
    }
  };
}
