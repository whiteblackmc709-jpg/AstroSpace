#!/usr/bin/env node
/**
 * Dev-only AstroSpace visual capture harness.
 *
 * Prerequisites:
 *   1. Serve the repository root locally, e.g. python3 -m http.server 4173.
 *   2. Install Playwright and Chromium outside the production site:
 *      npm install --no-save playwright
 *      npx playwright install chromium
 *   3. Run:
 *      node tools/capture.mjs --url http://127.0.0.1:4173/play/ --phase baseline
 *
 * Captures all six worlds at all five render profiles, plus an avatar close-up
 * and grazing-angle material shot. The renderer overlay is stored verbatim;
 * it is not presented as GPU timing. This script is intentionally not in CI.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).map((value, index, list) => {
  if (!value.startsWith("--")) return null;
  const [key, inline] = value.slice(2).split("=", 2);
  return [key, inline ?? (list[index + 1] && !list[index + 1].startsWith("--") ? list[index + 1] : "true")];
}).filter(Boolean));

const baseUrl = args.url || process.env.ASTROSPACE_CAPTURE_URL || "http://127.0.0.1:4173/play/";
const phase = String(args.phase || "baseline").replace(/[^a-z0-9_-]/gi, "-");
const settleMs = Math.max(1000, Math.min(60000, Number(args["settle-ms"] || 12000)));
const outputDirectory = resolve(process.cwd(), "docs", "visual-qa", phase);
const fixedWallTime = "2026-01-15T12:00:00.000Z";
const fixedEpoch = Date.parse(fixedWallTime);
const seed = Number.isSafeInteger(Number(args.seed)) ? Number(args.seed) : 1700;
const qualityProfiles = ["performance", "balanced", "cinematic", "4k", "8k"];
const planets = [
  { id: "kharon", name: "Elyndra" },
  { id: "vespera", name: "Nerith" },
  { id: "cinder", name: "Kaldrax" },
  { id: "nox", name: "Vanthris" },
  { id: "aureon", name: "Orovane" },
  { id: "glaciera", name: "Iskara" }
];
const defaultCharacter = { callsign: "A.R.I.A. — 07", suit: "pathfinder", frame: "ceramic", accent: "jade" };

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (error) {
  throw new Error("Playwright is optional and used only for screenshots. Install with npm install --no-save playwright, then run npx playwright install chromium.", { cause: error });
}

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--enable-webgl", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"]
});
const measurements = [];
const failures = [];

async function capture({ planet, planetIndex, quality, bookmark, label }) {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce"
  });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") pageErrors.push(message.text());
  });

  const save = {
    regionCursor: planetIndex * 4,
    taskProgress: {},
    completedRegions: [],
    completedPlanets: [],
    bonusFound: [],
    unlockedWorlds: planets.map(item => item.id),
    flightUnlocked: true,
    shards: 0,
    currentWorld: planet.id,
    introSeen: true,
    discoveries: 0,
    character: { ...defaultCharacter }
  };
  const settings = {
    quality,
    qualityProfile: quality === "performance" ? "low" :
      quality === "balanced" ? "medium" : quality === "cinematic" ? "high" : "ultra",
    fov: 58, sensitivity: 1, invert: false, reducedMotion: true,
    adaptiveQuality: false, subtitles: true, hud: true,
    volume: { music: 0, ambience: 0, sfx: 0 }
  };

  await page.addInitScript(({ savePayload, settingsPayload, fixedDate, randomSeed }) => {
    localStorage.setItem("astrospace-campaign-v2", JSON.stringify(savePayload));
    localStorage.setItem("astrospace-settings-v2", JSON.stringify(settingsPayload));
    localStorage.setItem("astrospace-visual-accessibility-v1", "false");
    const NativeDate = window.Date;
    const fixedEpochMs = NativeDate.parse(fixedDate);
    class CaptureDate extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [fixedEpochMs])); }
      static now() { return fixedEpochMs; }
    }
    CaptureDate.parse = NativeDate.parse;
    CaptureDate.UTC = NativeDate.UTC;
    window.Date = CaptureDate;
    let state = randomSeed >>> 0;
    Math.random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }, { savePayload: save, settingsPayload: settings, fixedDate: fixedWallTime, randomSeed: seed });

  try {
    const url = new URL(baseUrl);
    url.searchParams.set("debug", "1");
    url.searchParams.set("seed", String(seed));
    url.searchParams.set("bookmark", bookmark);
    await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForFunction(() => {
      const overlay = document.querySelector("#astrospace-runtime-debug");
      const compatibility = document.querySelector("#compatibility-canvas");
      const loader = document.querySelector("#loading-screen");
      return !!overlay || !!compatibility || !loader;
    }, null, { timeout: 90000 });
    await page.waitForTimeout(settleMs);

    const debugText = await page.locator("#astrospace-runtime-debug").innerText().catch(() => "");
    const compatibilityVisible = await page.locator("#compatibility-canvas").count().then(count => count > 0);
    const screenshot = join(outputDirectory, planet.id + "-" + quality + "-" + label + ".png");
    await page.screenshot({ path: screenshot, fullPage: false, animations: "disabled" });

    const record = {
      planet: planet.id, displayName: planet.name, quality, bookmark, label,
      seed, fixedWallTime, relativeSettleMs: settleMs,
      viewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
      screenshot: screenshot.replace(process.cwd() + "/", ""),
      compatibilityFallback: compatibilityVisible,
      rendererOverlay: debugText || null,
      pageErrors
    };
    measurements.push(record);
    if (compatibilityVisible || !debugText) {
      failures.push({
        screenshot: record.screenshot,
        reason: compatibilityVisible
          ? "WebGL compatibility fallback is active; renderer counters are unavailable."
          : "Renderer diagnostic overlay did not appear; inspect screenshot and console errors.",
        pageErrors
      });
    }
  } catch (error) {
    failures.push({ planet: planet.id, quality, bookmark, error: error.message, pageErrors });
    throw error;
  } finally {
    await page.close();
  }
}

try {
  for (const planet of planets) {
    const planetIndex = planets.findIndex(item => item.id === planet.id);
    for (const quality of qualityProfiles) {
      await capture({ planet, planetIndex, quality, bookmark: "mid", label: "hero" });
    }
  }
  await capture({ planet: planets[0], planetIndex: 0, quality: "balanced", bookmark: "avatar", label: "avatar-closeup" });
  await capture({ planet: planets[0], planetIndex: 0, quality: "balanced", bookmark: "grazing", label: "terrain-grazing" });

  const report = {
    tool: "tools/capture.mjs", phase, generatedAt: new Date().toISOString(),
    baseUrl, seed, fixedWallTime, settleMs, qualityProfiles,
    planetCount: planets.length, screenshotCount: measurements.length,
    failures, measurements
  };
  await writeFile(join(outputDirectory, "measurements.json"), JSON.stringify(report, null, 2) + "\n");
  const summary = [
    "# Visual capture summary", "",
    "- Phase: " + phase,
    "- Base URL: " + baseUrl,
    "- Fixed seed: " + seed,
    "- Fixed wall clock: " + fixedWallTime,
    "- Relative settle time: " + settleMs + " ms after renderer overlay/fallback is ready",
    "- Screenshots captured: " + measurements.length,
    "- Capture warnings: " + failures.length, "",
    "Renderer overlay text is stored verbatim in measurements.json. It is not a substitute for a GPU timer or named-device performance profile.", ""
  ].join("\n");
  await writeFile(join(outputDirectory, "capture-summary.md"), summary);
  if (failures.length) {
    console.error("Captured " + measurements.length + " screenshots with " + failures.length + " warnings. See " + join(outputDirectory, "measurements.json") + ".");
    process.exitCode = 2;
  } else {
    console.log("Captured " + measurements.length + " repeatable screenshots in " + outputDirectory);
  }
} finally {
  await browser.close();
}
