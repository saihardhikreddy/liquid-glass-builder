# Liquid Glass Builder

Live liquid glass components for the web, written from scratch and rendered three ways: **CSS**, **raw WebGL2** and **Three.js**. Plus the Claude skill that builds them.

**Live site:** https://liquid-glass-builder.vercel.app

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The whole site, a small single-page app: a landing page with a slide-to-open sweep into the docs, a docs page for every component (live preview, code, renderer switch, props, accessibility), guides, a playground and the skill page. |
| `skill/apple-liquid-glass-builder/SKILL.md` | The Claude skill. `skill/apple-liquid-glass-builder.zip` is the same folder, ready to upload. |
| `lib/liquid-glass.js` | Our own from-scratch glass library, written by following the skill (no longer used by the pages). One ES module, no dependencies (Three.js is optional and passed in). |
| `js/app.js` | Router and pages: the landing page, the docs built from the kit's own content, and our guides (Introduction, Glass in 3D, the Claude skill). |
| `css/` | Site styles, light and dark. |
| `vendor/liquid-glass-ui/` | [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (MIT, © 2026 Bilal Abdullah Gürşen): its React components, docs demos and page sweep bundled unchanged (`kit.js`, React 19 included), its Tailwind styles (`kit.css`) and its docs text and demo sources in English (`content.js`). Every component page and the landing page's sweep run on it. |
| `vendor/three/` | Three.js r170 (MIT), served locally for the Three.js demos. |

## Components

Actions: `GlassButton`, `GlassIconButton`, `GlassActionButton`, `GlassButtonGroup`, `GlassToolbar`, `GlassDock`.
Choice: `GlassTabs`, `GlassSwitch`, `GlassCheckbox`, `GlassRadioGroup`, `GlassSlider`, `GlassStepper`, `GlassSelect`, `GlassDateReel`.
Input: `GlassInput`, `GlassSearch`, `GlassSlideToConfirm`.
Overlays: `GlassDropdownMenu`, `GlassPopover`, `GlassTooltip`, `GlassDialog`, `GlassToast`.
Surfaces: `GlassCard`, `GlassAccordion`, `GlassBadge`, `GlassCount`, `GlassProgress`, `GlassSurface`.
Effects: `GlassLens`, `GlassDroplets`, and `sweep()` for page transitions.

```html
<div id="stage" style="height:320px"></div>
<script type="module">
  import { createStage, GlassButton, GlassTabs } from "https://liquid-glass-builder.vercel.app/lib/liquid-glass.js";

  const stage = createStage(document.getElementById("stage"), {
    renderer: "webgl2",          // "css" | "webgl2" | "three" (pass { THREE } too)
    background: "photo.jpg",     // image, video, canvas, colour or (ctx, w, h) => {}
  });
  stage.ui.style.cssText = "display:flex;align-items:center;justify-content:center;gap:14px";

  new GlassButton(stage, { label: "Continue", tint: "#0a84ff" });
  new GlassTabs(stage, { items: ["Today", "Week", "Month"] });
</script>
```

Real buttons and inputs sit on top of the glass, so focus, keyboard and screen readers work in every renderer. Without WebGL2 a stage falls back to CSS, `prefers-reduced-motion` snaps every spring to rest, and the render loop sleeps whenever nothing moves.

## How the glass works

One fragment shader: a rounded-box signed distance field per shape, a polynomial smooth minimum to merge shapes in a group, refraction along the SDF normal near the rim, a red/green/blue fringe, golden-angle frost, rim light with a Fresnel term, and a soft shadow per layer. Every size and position rides a damped spring. The full walkthrough is on the site.

## Run locally

It's a static site with no build step:

```sh
npx serve -s .   # -s so /docs/... routes fall back to index.html
```

## License

MIT. Not affiliated with Apple. Everything in `vendor/liquid-glass-ui/` is Liquid Glass UI's, under its own MIT license (see the LICENSE file there). Three.js is MIT, © its authors.
