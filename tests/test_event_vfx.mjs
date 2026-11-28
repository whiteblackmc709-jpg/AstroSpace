import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { createBlackHoleEventVfx } from "../assets/environment-effects.js";
import { disposeObject3DResources } from "../assets/three-resource-lifecycle.js";

const dependencyRoot = process.env.ASTROSPACE_THREE_ROOT;
assert.ok(dependencyRoot, "ASTROSPACE_THREE_ROOT must point to the temporary CI Three.js install");
const THREE = createRequire(join(dependencyRoot, "astrospace-event-vfx-test.cjs"))("three");
assert.equal(THREE.REVISION, "170");

const effect = createBlackHoleEventVfx(THREE, {
  accent: "#b99cff", seed: 7319, quality: "cinematic"
});
assert.ok(effect.isGroup);
assert.equal(effect.name, "ASTROSPACE_BLACK_HOLE_EVENT");
assert.equal(effect.userData.effectType, "black-hole");
assert.equal(typeof effect.userData.update, "function");
assert.ok(effect.children.length >= 5, "The lens needs a core, accretion layers, rings and orbital debris");
const debris = effect.children.find(child => child.isInstancedMesh);
const rings = effect.children.filter(child => child.name.startsWith("BLACK_HOLE_LENS_RING_"));
assert.equal(rings.length, 3, "The lens stack needs three independent orbital bands.");
assert.ok(debris, "Orbital fragments must be instanced, not one draw call per shard");
assert.ok(debris.count >= 32, "Cinematic profile should show a readable debris orbit");

const matrixBefore = debris.instanceMatrix.array.slice();
const versionBefore = debris.instanceMatrix.version;
effect.userData.update(2.5, 1 / 60);
assert.ok(debris.instanceMatrix.version > versionBefore, "Instance buffer must be marked for upload after animation.");
assert.notDeepEqual(debris.instanceMatrix.array, matrixBefore,
  "The vortex debris must move without recreating the instanced mesh");
const firstSnapshot = debris.instanceMatrix.array.slice();
const ringSnapshot = rings.map(ring => ring.rotation.y);
effect.userData.update(2.5, 1 / 60);
assert.deepEqual(rings.map(ring => ring.rotation.y), ringSnapshot, "The same elapsed time must produce the same ring pose.");
assert.deepEqual(debris.instanceMatrix.array, firstSnapshot,
  "The same simulation time must produce the same vortex pose");

const low = createBlackHoleEventVfx(THREE, { seed: 7319, quality: "performance" });
const lowDebris = low.children.find(child => child.isInstancedMesh);
assert.ok(lowDebris.count < debris.count, "Low quality must reduce event debris budget");
disposeObject3DResources(effect);
disposeObject3DResources(low);
console.log("Event VFX contract: PASS — real Three.js 0.170.0 lens, instanced orbital debris, deterministic updates, quality scaling and disposal.");
