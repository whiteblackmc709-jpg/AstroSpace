import assert from "node:assert/strict";
import {
  sampleAtmosphereCycle,
  attachInstancedWind,
  attachWaterSurface
} from "../assets/environment-effects.js";

const noon = sampleAtmosphereCycle(0);
const sunset = sampleAtmosphereCycle(300, 1200);
const midnight = sampleAtmosphereCycle(600, 1200);
const dawn = sampleAtmosphereCycle(900, 1200);
for (const state of [noon, sunset, midnight, dawn]) {
  assert.ok(Number.isFinite(state.sunElevation));
  assert.ok(Number.isFinite(state.daylight) && state.daylight >= 0 && state.daylight <= 1);
  assert.ok(Number.isFinite(state.night) && state.night >= 0 && state.night <= 1);
  assert.ok(state.sunDirection.length === 3 && state.sunDirection.every(Number.isFinite));
}
assert.ok(noon.daylight > midnight.daylight, "noon must be brighter than midnight");
assert.ok(midnight.night > noon.night, "night factor must rise after sunset");
assert.ok(dawn.daylight > midnight.daylight, "dawn must return toward daytime");
assert.deepEqual(sampleAtmosphereCycle(1200, 1200), noon, "the cycle must repeat exactly at its duration boundary");
assert.deepEqual(sampleAtmosphereCycle(-10, 1200), noon, "negative elapsed time clamps to the first frame");
assert.throws(() => sampleAtmosphereCycle(1, 0), /duration/i);

function makeMaterial() {
  return {
    onBeforeCompile: null,
    customProgramCacheKey() { return "base"; },
    needsUpdate: false
  };
}
const makeShader = () => ({
  uniforms: {},
  vertexShader: [
    "#include <common>",
    "#include <uv_vertex>",
    "#include <begin_vertex>",
    "void main() {}"
  ].join("\n"),
  fragmentShader: [
    "#include <common>",
    "#include <normal_fragment_maps>",
    "#include <color_fragment>",
    "#include <opaque_fragment>"
  ].join("\n")
});

const windMaterial = makeMaterial();
const wind = attachInstancedWind(windMaterial, { strength: 0.14 });
assert.equal(windMaterial.needsUpdate, true);
assert.ok(windMaterial.customProgramCacheKey().includes("astrospace-wind"));
const windShader = makeShader();
windMaterial.onBeforeCompile(windShader);
assert.ok(windShader.vertexShader.includes("uAstrospaceWindTime"));
assert.ok(windShader.vertexShader.includes("transformed.y"));
assert.ok(windShader.uniforms.uAstrospaceWindTime);
wind.update(12.5);
assert.equal(wind.uniforms.uTime.value, 12.5);
assert.equal(wind.uniforms.uStrength.value, 0.14);
wind.setStrength(0);
assert.equal(wind.uniforms.uStrength.value, 0);

const waterMaterial = makeMaterial();
const water = attachWaterSurface(waterMaterial, {
  deepColor: "#071c30",
  foamColor: "#9cf6eb"
});
assert.equal(waterMaterial.needsUpdate, true);
assert.ok(waterMaterial.customProgramCacheKey().includes("astrospace-water"));
const waterShader = makeShader();
waterMaterial.onBeforeCompile(waterShader);
assert.ok(waterShader.vertexShader.includes("uAstrospaceWaterTime"));
assert.ok(waterShader.vertexShader.includes("transformed.y"));
assert.ok(waterShader.fragmentShader.includes("uAstrospaceWaterDeep"));
assert.ok(waterShader.fragmentShader.includes("uAstrospaceWaterFoam"));
water.update(8.25);
assert.equal(water.uniforms.uTime.value, 8.25);
water.setAmplitude(0.04);
assert.equal(water.uniforms.uAmplitude.value, 0.04);
water.setAmplitude(-1);
assert.equal(water.uniforms.uAmplitude.value, 0);
water.dispose();
wind.dispose();
console.log("Environment effects contract: PASS — deterministic day/night, instanced wind deformation, animated shallow water and bounded controls.");
