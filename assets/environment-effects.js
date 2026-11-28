const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smoothstep = (min, max, value) => {
  const t = clamp((value - min) / (max - min), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * A deterministic, visual-only planetary day/night cycle. It does not mutate
 * campaign time, mission state, event timers or local saves.
 */
export function sampleAtmosphereCycle(elapsedSeconds = 0, durationSeconds = 1200) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError("Atmosphere cycle duration must be greater than zero.");
  }
  const elapsed = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  const phase = ((elapsed % durationSeconds) / durationSeconds) * TAU + Math.PI / 2;
  const sunElevation = 0.12 + 0.64 * Math.sin(phase);
  const horizontal = Math.cos(sunElevation);
  const daylight = smoothstep(-0.2, 0.35, sunElevation);
  return {
    phase,
    sunElevation,
    daylight,
    night: 1 - daylight,
    sunDirection: [
      Math.cos(phase) * horizontal,
      Math.sin(sunElevation),
      Math.sin(phase) * horizontal
    ]
  };
}

function chainProgramCacheKey(material, featureName) {
  const previous = typeof material.customProgramCacheKey === "function"
    ? material.customProgramCacheKey.bind(material)
    : () => "";
  material.customProgramCacheKey = () => previous() + "|" + featureName;
}

function replaceRequired(source, token, replacement, featureName) {
  if (!source.includes(token)) {
    throw new Error(featureName + " shader anchor missing: " + token);
  }
  return source.replace(token, replacement);
}

function colorVector(hex, fallback) {
  const text = String(hex || fallback).replace("#", "");
  const value = Number.parseInt(text.length === 3
    ? text.split("").map(char => char + char).join("")
    : text, 16);
  if (!Number.isFinite(value)) return { x: 1, y: 1, z: 1 };
  const linear = channel => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return {
    x: linear((value >> 16) & 255),
    y: linear((value >> 8) & 255),
    z: linear(value & 255)
  };
}

/** Attach wind bending to an instanced blade material without rebuilding matrices. */
export function attachInstancedWind(material, options = {}) {
  if (!material || typeof material !== "object") throw new TypeError("A wind material is required.");
  const uniforms = {
    uTime: { value: 0 },
    uStrength: { value: clamp(Number(options.strength ?? 0.14) || 0, 0, 0.45) }
  };
  const previousCompile = material.onBeforeCompile;
  material.onBeforeCompile = function astrospaceWindCompile(shader, renderer) {
    previousCompile?.call(this, shader, renderer);
    shader.uniforms.uAstrospaceWindTime = uniforms.uTime;
    shader.uniforms.uAstrospaceWindStrength = uniforms.uStrength;
    shader.vertexShader = replaceRequired(
      shader.vertexShader,
      "#include <common>",
      "#include <common>\nuniform float uAstrospaceWindTime;\nuniform float uAstrospaceWindStrength;",
      "AstroSpace wind"
    );
    shader.vertexShader = replaceRequired(
      shader.vertexShader,
      "#include <begin_vertex>",
      `#include <begin_vertex>
        float astrospaceBladeHeight = clamp(position.y, 0.0, 1.0);
        float astrospaceWindPhase = uAstrospaceWindTime * 1.17
          + position.x * 3.1 + position.z * 2.7 + position.y * 2.4;
        transformed.x += sin(astrospaceWindPhase) * astrospaceBladeHeight * uAstrospaceWindStrength;
        transformed.z += cos(astrospaceWindPhase * 0.83) * astrospaceBladeHeight * uAstrospaceWindStrength * 0.62;`,
      "AstroSpace wind"
    );
  };
  chainProgramCacheKey(material, "astrospace-wind-v1");
  material.needsUpdate = true;
  let disposed = false;
  return {
    uniforms,
    update(timeSeconds) {
      if (!disposed && Number.isFinite(timeSeconds)) uniforms.uTime.value = timeSeconds;
    },
    setStrength(value) {
      uniforms.uStrength.value = clamp(Number(value) || 0, 0, 0.45);
    },
    dispose() {
      disposed = true;
      uniforms.uStrength.value = 0;
    }
  };
}

/** Add small wave displacement, Fresnel response and moving foam to an existing PBR water material. */
export function attachWaterSurface(material, options = {}) {
  if (!material || typeof material !== "object") throw new TypeError("A water material is required.");
  const uniforms = {
    uTime: { value: 0 },
    uAmplitude: { value: clamp(Number(options.amplitude ?? 0.12) || 0, 0, 0.22) },
    uDeep: { value: colorVector(options.deepColor, "#071c30") },
    uFoam: { value: colorVector(options.foamColor, "#9cf6eb") }
  };
  const previousCompile = material.onBeforeCompile;
  material.onBeforeCompile = function astrospaceWaterCompile(shader, renderer) {
    previousCompile?.call(this, shader, renderer);
    shader.uniforms.uAstrospaceWaterTime = uniforms.uTime;
    shader.uniforms.uAstrospaceWaterAmplitude = uniforms.uAmplitude;
    shader.uniforms.uAstrospaceWaterDeep = uniforms.uDeep;
    shader.uniforms.uAstrospaceWaterFoam = uniforms.uFoam;

    shader.vertexShader = replaceRequired(
      shader.vertexShader,
      "#include <common>",
      "#include <common>\nuniform float uAstrospaceWaterTime;\nuniform float uAstrospaceWaterAmplitude;\nvarying vec2 vAstrospaceWaterUv;",
      "AstroSpace water"
    );
    shader.vertexShader = replaceRequired(
      shader.vertexShader,
      "#include <uv_vertex>",
      "#include <uv_vertex>\nvAstrospaceWaterUv = uv;",
      "AstroSpace water"
    );
    shader.vertexShader = replaceRequired(
      shader.vertexShader,
      "#include <begin_vertex>",
      `#include <begin_vertex>
        float astrospaceWaveA = sin(position.x * 0.022 + position.z * 0.013 + uAstrospaceWaterTime * 0.82);
        float astrospaceWaveB = sin(position.x * 0.051 - position.z * 0.019 - uAstrospaceWaterTime * 0.57);
        transformed.y += (astrospaceWaveA * 0.72 + astrospaceWaveB * 0.28) * uAstrospaceWaterAmplitude;`,
      "AstroSpace water"
    );

    shader.fragmentShader = replaceRequired(
      shader.fragmentShader,
      "#include <common>",
      "#include <common>\nuniform float uAstrospaceWaterTime;\nuniform vec3 uAstrospaceWaterDeep;\nuniform vec3 uAstrospaceWaterFoam;\nvarying vec2 vAstrospaceWaterUv;",
      "AstroSpace water"
    );
    shader.fragmentShader = replaceRequired(
      shader.fragmentShader,
      "#include <opaque_fragment>",
      `float astrospaceFresnel = pow(1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0), 3.0);
        float astrospaceFoamWave = 0.5 + 0.5 * sin(vAstrospaceWaterUv.x * 64.0
          + vAstrospaceWaterUv.y * 21.0 + uAstrospaceWaterTime * 1.4);
        outgoingLight = mix(outgoingLight, uAstrospaceWaterDeep, 0.10 + astrospaceFresnel * 0.24);
        outgoingLight += uAstrospaceWaterFoam * smoothstep(0.91, 0.985, astrospaceFoamWave) * 0.09;
        #include <opaque_fragment>`,
      "AstroSpace water"
    );
  };
  chainProgramCacheKey(material, "astrospace-water-v1");
  material.needsUpdate = true;
  let disposed = false;
  return {
    uniforms,
    update(timeSeconds) {
      if (!disposed && Number.isFinite(timeSeconds)) uniforms.uTime.value = timeSeconds;
    },
    setAmplitude(value) {
      uniforms.uAmplitude.value = clamp(Number(value) || 0, 0, 0.22);
    },
    dispose() {
      disposed = true;
      uniforms.uAmplitude.value = 0;
    }
  };
}
