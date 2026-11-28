import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  POSTFX_QUALITY_PROFILES,
  PLANET_GRADE_PRESETS,
  resolvePostFXProfile,
  getPlanetGrade,
  createPostProcessingPipeline
} from "../assets/postfx.js";

assert.deepEqual(Object.keys(POSTFX_QUALITY_PROFILES), [
  "performance", "balanced", "cinematic", "4k", "8k"
]);
assert.deepEqual(resolvePostFXProfile("performance"), {
  quality: "performance", enabled: false, bloom: false, ao: false,
  smaa: false, samples: 0, bloomThreshold: 1.18, bloomStrength: 0.2
});
assert.equal(resolvePostFXProfile("balanced").enabled, true);
assert.equal(resolvePostFXProfile("balanced").bloom, true);
assert.equal(resolvePostFXProfile("balanced").ao, false);
assert.equal(resolvePostFXProfile("cinematic").ao, true);
assert.equal(resolvePostFXProfile("cinematic").samples, 4);
assert.equal(resolvePostFXProfile("4k").samples, 4);
assert.equal(resolvePostFXProfile("8k").samples, 8);
assert.equal(resolvePostFXProfile("unknown").quality, "balanced");
assert.ok(Object.isFrozen(POSTFX_QUALITY_PROFILES));
assert.deepEqual(Object.keys(PLANET_GRADE_PRESETS).sort(),
  ["aureon", "cinder", "glaciera", "kharon", "nox", "vespera"].sort());
for (const planetId of Object.keys(PLANET_GRADE_PRESETS)) {
  const grade = getPlanetGrade(planetId);
  for (const key of ["lift", "gamma", "gain", "shadowTint", "highlightTint"]) {
    assert.equal(grade[key].length, 3, planetId + " " + key + " must be RGB");
    assert.ok(grade[key].every(Number.isFinite), planetId + " " + key + " must be finite");
  }
}
assert.deepEqual(getPlanetGrade("unknown"), getPlanetGrade("kharon"));
assert.notDeepEqual(getPlanetGrade("vespera"), getPlanetGrade("cinder"));

class FakeVector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; }
}
class FakeTarget {
  constructor(width, height, options) {
    this.width = width; this.height = height; this.options = options;
    this.samples = 0; this.disposed = false;
  }
  setSize(width, height) { this.width = width; this.height = height; }
  dispose() { this.disposed = true; }
}
class FakeComposer {
  constructor(renderer, target) { this.renderer = renderer; this.renderTarget1 = target; this.passes = []; this.renderCount = 0; }
  addPass(pass) { this.passes.push(pass); }
  insertPass(pass, index) { this.passes.splice(index, 0, pass); }
  removePass(pass) { this.passes = this.passes.filter(item => item !== pass); }
  setSize(width, height) { this.width = width; this.height = height; }
  setPixelRatio(ratio) { this.pixelRatio = ratio; }
  render() { this.renderCount++; }
  dispose() { this.disposed = true; }
}
class FakePass {
  constructor(...args) { this.args = args; this.enabled = true; this.disposed = false; }
  dispose() { this.disposed = true; }
}
class FakeBloom extends FakePass {
  constructor(resolution, strength, radius, threshold) {
    super(resolution, strength, radius, threshold);
    this.strength = strength; this.radius = radius; this.threshold = threshold;
  }
}
class FakeSMAA extends FakePass {}
class FakeGTAO extends FakePass {}
class FakeShaderPass extends FakePass {}
class FakeOutput extends FakePass {}
class FakeBokeh extends FakePass {}
const THREE = {
  Vector2: FakeVector2,
  WebGLRenderTarget: FakeTarget,
  HalfFloatType: "half-float",
  RGBAFormat: "rgba",
  LinearFilter: "linear",
  NoBlending: 0
};
const addons = {
  EffectComposer: { EffectComposer: FakeComposer },
  RenderPass: { RenderPass: FakePass },
  UnrealBloomPass: { UnrealBloomPass: FakeBloom },
  ShaderPass: { ShaderPass: FakeShaderPass },
  OutputPass: { OutputPass: FakeOutput },
  GTAOPass: { GTAOPass: FakeGTAO },
  SMAAPass: { SMAAPass: FakeSMAA },
  BokehPass: { BokehPass: FakeBokeh }
};

let directRenders = 0;
const renderer = { render() { directRenders++; } };
const failed = await createPostProcessingPipeline(THREE, renderer, {
  quality: "cinematic",
  loadAddons: async () => { throw new Error("addons unavailable"); },
  onWarning() {}
});
assert.equal(failed.isAvailable(), false, "failed addons must return a direct-render controller");
failed.render({}, {});
assert.equal(directRenders, 1, "failed post-FX must preserve the original renderer path");

const pipeline = await createPostProcessingPipeline(THREE, renderer, {
  quality: "cinematic", width: 640, height: 360, pixelRatio: 1.25,
  loadAddons: async () => addons, onWarning() {}
});
assert.equal(pipeline.isAvailable(), true);
assert.equal(pipeline.isEnabled(), true);
assert.equal(pipeline.getProfile().ao, true);
assert.ok(pipeline.composer.renderTarget1.options.type === THREE.HalfFloatType);
assert.equal(pipeline.composer.renderTarget1.samples, 4);
assert.deepEqual(pipeline.composer.passes.map(pass => pass.constructor), [
  FakePass, FakeGTAO, FakeBloom, FakeShaderPass, FakeOutput
]);
assert.equal(pipeline.composer.passes.at(-1) instanceof FakeOutput, true,
  "OutputPass must be last so tone mapping and output color conversion happen once");
pipeline.render({}, {});
assert.equal(pipeline.composer.renderCount, 1);
pipeline.setSize(1280, 720, 1.5);
assert.equal(pipeline.composer.width, 1280);
assert.equal(pipeline.composer.height, 720);
assert.equal(pipeline.composer.pixelRatio, 1.5);
pipeline.setPlanet("vespera");
pipeline.update(0.1);
pipeline.setQuality("performance");
assert.equal(pipeline.isEnabled(), false, "Performance must use direct rendering");
pipeline.render({}, {});
assert.equal(directRenders, 2);
pipeline.setQuality("8k");
assert.equal(pipeline.getProfile().samples, 8);
pipeline.setReducedFlash(true);
assert.equal(pipeline.getReducedFlash(), true);
assert.equal(pipeline.isEnabled(), true, "8K must keep the composer enabled for photo capture");
assert.equal(pipeline.supportsPhotoMode(), true, "The optional BokehPass should be available to the composer");
assert.equal(pipeline.setPhotoMode(true, 24), true);
const bokeh = pipeline.composer.passes.find(pass => pass instanceof FakeBokeh);
assert.ok(bokeh, "Photo Mode must add an optional BokehPass");
assert.ok(pipeline.composer.passes.indexOf(bokeh) < pipeline.composer.passes.indexOf(pipeline.composer.passes.at(-1)),
  "Depth of field must run before OutputPass");
assert.equal(bokeh.args[2].focus, 24, "Photo Mode must use the requested focus distance");
assert.equal(pipeline.setPhotoMode(false), false);
assert.ok(bokeh.disposed, "Turning Photo Mode off must dispose its pass");
pipeline.dispose();

const playSource = readFileSync(new URL("../play/play.js", import.meta.url), "utf8");
const htmlSource = readFileSync(new URL("../play/index.html", import.meta.url), "utf8");
const cssSource = readFileSync(new URL("../play/play.css", import.meta.url), "utf8");
assert.ok(htmlSource.includes('"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"'));
assert.ok(htmlSource.includes('"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"'));
assert.ok(htmlSource.includes('play/play.js?v=environment-effects-r1'));
assert.ok(htmlSource.includes('id="reduced-flash"'));
assert.ok(playSource.includes('SAVE_KEY="astrospace-campaign-v2"'));
assert.ok(playSource.includes('astrospace-visual-accessibility-v1'));
assert.ok(playSource.includes('await createPostProcessingPipeline'));
assert.ok(playSource.includes('if(postFx?.isEnabled())postFx.render(scene,camera);else renderer.render(scene,camera);'));
assert.ok(cssSource.includes('.game-shell.postfx-active .world-grade'));
console.log("Post-FX integration contract: PASS — pinned import map, cache-bust, reduced-flash option and direct-render fallback.");
console.log("Post-FX contract: PASS — quality tiers, six planet grades, HalfFloat/MSAA target, OutputPass order and direct-render failure fallback.");
