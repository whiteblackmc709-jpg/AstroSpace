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
  const twilight = Math.exp(-Math.pow((sunElevation - 0.08) / 0.24, 2));
  return {
    phase,
    sunElevation,
    daylight,
    twilight,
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


/**
 * A lightweight, procedural black-hole anomaly used by Vanthris' Gravitic
 * Inversion event. Geometry and instance transforms are allocated once; the
 * animation updates a single InstancedMesh rather than creating per-frame VFX.
 */
export function createBlackHoleEventVfx(THREE, options = {}) {
  if (!THREE?.Group || !THREE?.InstancedMesh || !THREE?.Object3D) {
    throw new TypeError("Three.js Group, InstancedMesh and Object3D are required.");
  }
  const quality = String(options.quality || "balanced");
  const debrisCount = ({
    performance: 32, balanced: 48, cinematic: 72, "4k": 88, "8k": 104
  })[quality] || 48;
  const seed = Number.isInteger(options.seed) ? options.seed : 1;
  const accent = options.accent || "#b99cff";
  const secondary = options.secondary || "#67dce7";
  const random = index => {
    const value = Math.sin((index + seed * 0.017) * 127.1 + seed * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  const group = new THREE.Group();
  group.name = "ASTROSPACE_BLACK_HOLE_EVENT";
  group.userData.effectType = "black-hole";
  group.userData.renderGroup = "other";

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(12, 48, 32),
    new THREE.MeshBasicMaterial({ color: "#01020a" })
  );
  core.name = "BLACK_HOLE_SINGULARITY";
  group.add(core);

  const lensGlow = new THREE.Mesh(
    new THREE.SphereGeometry(13.8, 40, 28),
    new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0.075,
      side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  lensGlow.name = "BLACK_HOLE_LENS_GLOW";
  group.add(lensGlow);

  const ringSpecs = [
    { radius: 17.2, tube: 0.78, opacity: 0.76, tilt: 0.54, speed: 0.16, color: accent },
    { radius: 23.5, tube: 0.42, opacity: 0.45, tilt: -0.31, speed: -0.11, color: secondary },
    { radius: 31.5, tube: 0.22, opacity: 0.27, tilt: 0.18, speed: 0.075, color: accent }
  ];
  const rings = ringSpecs.map((spec, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, spec.tube, 10, 112),
      new THREE.MeshBasicMaterial({
        color: spec.color, transparent: true, opacity: spec.opacity,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    ring.name = "BLACK_HOLE_LENS_RING_" + index;
    ring.rotation.set(spec.tilt, index * 0.24, index * -0.16);
    ring.position.y = index === 1 ? 1.2 : index === 2 ? -1.1 : 0;
    group.add(ring);
    return { mesh: ring, speed: spec.speed };
  });

  const accretion = new THREE.Mesh(
    new THREE.RingGeometry(12.6, 34, 160, 3),
    new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0.12,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  accretion.name = "BLACK_HOLE_ACCRETION_DISK";
  accretion.rotation.x = -Math.PI / 2;
  accretion.position.y = -2.8;
  group.add(accretion);

  const debris = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.52, 0),
    new THREE.MeshStandardMaterial({
      color: "#d3c5ff", emissive: accent, emissiveIntensity: 0.9,
      roughness: 0.36, metalness: 0.34
    }),
    debrisCount
  );
  debris.name = "BLACK_HOLE_ORBITAL_DEBRIS";
  debris.userData.renderGroup = "other";
  const dummy = new THREE.Object3D();
  const particles = [];
  for (let index = 0; index < debrisCount; index++) {
    const angle = random(index + 3) * TAU;
    particles.push({
      angle,
      radius: 19 + random(index + 11) * 17,
      height: (random(index + 23) - 0.5) * 11,
      speed: 0.18 + random(index + 37) * 0.48,
      size: 0.4 + random(index + 47) * 1.15,
      tilt: (random(index + 61) - 0.5) * 0.9
    });
  }
  group.add(debris);

  if (options.position) {
    group.position.set(
      Number(options.position.x) || 0,
      Number(options.position.y) || 0,
      Number(options.position.z) || 0
    );
  }

  group.userData.update = (timeSeconds = 0, deltaSeconds = 0) => {
    if (!Number.isFinite(timeSeconds)) return;
    const time = Math.max(0, timeSeconds);
    core.rotation.y = time * 0.13;
    lensGlow.scale.setScalar(1 + Math.sin(time * 1.6) * 0.018);
    accretion.rotation.z = time * 0.035;
    for (const ring of rings) ring.mesh.rotation.y += deltaSeconds * ring.speed;
    for (let index = 0; index < particles.length; index++) {
      const particle = particles[index];
      const angle = particle.angle + time * particle.speed;
      const radius = particle.radius + Math.sin(time * 0.9 + particle.angle) * 0.65;
      dummy.position.set(
        Math.cos(angle) * radius,
        particle.height + Math.sin(angle * 2.0 + time * 0.55) * 1.8,
        Math.sin(angle) * radius
      );
      dummy.rotation.set(angle * 0.7, time * 0.8 + particle.angle, particle.tilt);
      dummy.scale.setScalar(particle.size);
      dummy.updateMatrix();
      debris.setMatrixAt(index, dummy.matrix);
    }
    debris.instanceMatrix.needsUpdate = true;
  };

  group.userData.update(0, 0);
  return group;
}


/**
 * Build a shallow ocean patch for the oceanic frontier. The mesh is local to a
 * region and its quality-scaled tessellation keeps wave displacement restrained.
 */
export function createOceanSurface(THREE, world = {}, options = {}) {
  if (!THREE?.PlaneGeometry || !THREE?.MeshPhysicalMaterial || !THREE?.Mesh) {
    throw new TypeError("Three.js PlaneGeometry, MeshPhysicalMaterial and Mesh are required.");
  }
  const quality = String(options.quality || "balanced");
  const segments = ({
    performance: 28,
    balanced: 40,
    cinematic: 64,
    "4k": 80,
    "8k": 96
  })[quality] || 40;
  const size = clamp(Number(options.size) || 2200, 600, 4000);
  const seaLevel = Number.isFinite(options.seaLevel) ? options.seaLevel : -8;
  const position = options.position || {};
  const palette = Array.isArray(world.palette) ? world.palette : [];
  const deepColor = options.deepColor || palette[0] || "#071c30";
  const foamColor = options.foamColor || palette[3] || world.accent || "#9cf6eb";
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals?.();
  const material = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.035,
    envMapIntensity: 1.25,
    emissive: deepColor,
    emissiveIntensity: 0.045,
    side: THREE.DoubleSide
  });
  const amplitude = quality === "performance" ? 0.045
    : quality === "balanced" ? 0.075
      : quality === "cinematic" ? 0.11 : 0.13;
  const wave = attachWaterSurface(material, {
    deepColor, foamColor, amplitude
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "ASTROSPACE_OCEAN_SURFACE";
  mesh.position.set(
    Number(position.x) || 0,
    seaLevel,
    Number(position.z) || 0
  );
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData = {
    ...mesh.userData,
    effectType: "ocean-water",
    renderGroup: "river",
    quality,
    segments,
    shaderUniforms: wave.uniforms,
    update(timeSeconds) { wave.update(timeSeconds); },
    setAmplitude(value) { wave.setAmplitude(value); },
    disposeEffect() { wave.dispose(); }
  };
  return mesh;
}
