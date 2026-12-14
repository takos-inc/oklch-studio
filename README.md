# OKLCH Studio (Takosumi / Takoform Edge)

Modern perceptual OKLCH & Display P3 color palette generator and WCAG 2.1 / APCA contrast studio powered by `colorjs.io`. Explore sRGB vs. Display P3 gamut boundaries, generate perceptually uniform 11-step scales, verify contrast compliance, and export CSS Custom Properties, Tailwind v4 `@theme` tokens, W3C DTCG JSON, or SVG palettes.

This repository packages a zero-CDN static web application powered by upstream [color-js/color.js](https://github.com/color-js/color.js) (`colorjs.io`) for one-click deployment on **Takosumi** and **Takoform Edge** using a **static-only `WorkerVersion`** (`handlers = []`, zero Worker code bundles, zero runtime CDN calls).

## Upstream Attribution & License

- **Upstream project**: [color-js/color.js](https://github.com/color-js/color.js) (`colorjs.io`)
- **Upstream authors**: Lea Verou, Chris Lilley
- **License**: `MIT` (see the `LICENSE` file in this repository)

## Features

- Interactive OKLCH Lightness, Chroma, and Hue controls with live 2D L–C sRGB / Display P3 gamut map
- Perceptually balanced 11-step palette scale (`50`–`950`) with live WCAG 2.1 and APCA Lc badges per swatch
- Real-time WCAG 2.1 (AA / AAA) and APCA (`Lc`) foreground/background contrast checker with one-click Auto-Fix
- Color harmonies (Complementary, Analogous, Triadic, Split-Complementary)
- One-click export to CSS Custom Properties (`oklch()` + sRGB fallback), Tailwind v4 `@theme`, W3C DTCG JSON, and SVG swatch strip

## Deployment Architecture

The OpenTofu module under [`deploy/takoform-edge-v1/`](deploy/takoform-edge-v1/) provisions a pure static-asset Edge Worker using `registry.opentofu.org/takos-inc/edge` (`v1.0.1`):

- `edge_module_worker.app`
- `edge_static_asset_bundle.assets` (immutable `StaticAssetBundle/1.0.0` pinned by Git commit SHA and SHA-256 digest)
- `edge_worker_version.app` (`handlers = []`, `run_worker_first = false`, `not_found_handling = "single_page_application"`, zero Worker scripts)
- `edge_worker_deployment.app` (`weight = 10000`)
- `edge_worker_endpoint.app`

## Validation

```sh
cd deploy/takoform-edge-v1
tofu init -backend=false
tofu validate
```
