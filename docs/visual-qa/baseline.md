# AstroSpace visual QA — baseline record

## Frozen reference

The authoritative pre-upgrade measurement remains [docs/BASELINE.md](../BASELINE.md), frozen at commit 5234c56eea34c81ef6adfff3ee2f0964dfb2070d. It records Chrome on Windows, 1920×1080, seed 1, Balanced profile and a reported render scale of 0.78. GPU/driver and CPU/RAM metadata were not supplied.

| Baseline bookmark | FPS | Frame ms | P95 ms | Draw calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|---:|
| mid | 26.8 | 37.25 | 48.30 | 90 | 1,442,748 | 117 | 14 |
| far | 26.3 | 38.07 | 59.00 | 90 | 1,442,748 | 117 | 14 |
| orbit | 27.2 | 36.76 | 45.80 | 89 | 1,342,396 | 117 | 14 |
| aether | 20.3 | 49.36 | 62.60 | 92 | 1,442,892 | 119 | 14 |
| near | 29.2 | 34.29 | 96.70 | 95 | 1,444,420 | 128 | 14 |

The original near shot includes an active Aurora Bloom event and is not an apples-to-apples comparison. The baseline document also notes that GPU/driver details are missing and that FPS/frame/P95 are rolling overlay samples, not a controlled GPU benchmark. The five original PNGs were not committed to Git at the time of the baseline.

## New capture harness

Use the development-only tools/capture.mjs. It creates 32 captures: six planets × five quality tiers, plus one Kharon avatar close-up and one Kharon grazing-angle terrain view. Each new page starts from an isolated local campaign seed so no production or existing save is changed.

    python3 -m http.server 4173
    npm install --no-save playwright
    npx playwright install chromium
    node tools/capture.mjs --url http://127.0.0.1:4173/play/ --phase baseline

The harness pins seed 1700, a fixed wall clock, a 1920×1080 viewport, DPR 1, quality tier, camera bookmark and a fixed relative settle interval. It stores screenshots, the verbatim renderer diagnostic overlay and browser errors in docs/visual-qa/baseline/. It is intentionally not executed by CI. The CI only syntax-checks the script.

## Capture status

**Not captured in this execution environment.** A local browser/WebGL session is unavailable here, so no screenshot files or new renderer.info measurements are claimed. The capture harness is pushed and ready for a local Chromium run. SwiftShader/software rendering, if used by a future capture, must be labeled as software rendering and cannot support real-GPU performance claims.
