<div align="center">

<a href="https://liquid-glass-builder.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/readme/hero-light.png">
    <img alt="Liquid glass for the web." src="docs/readme/hero-dark.png" width="100%">
  </picture>
</a>

# Liquid Glass Builder

**Apple-style liquid glass for the web, live in your browser, plus the Claude skill that builds it in any stack.**

[**Open the site →**](https://liquid-glass-builder.vercel.app) &nbsp;·&nbsp;
[Glass Studio](https://liquid-glass-builder.vercel.app/docs/studio) &nbsp;·&nbsp;
[Components](https://liquid-glass-builder.vercel.app/docs/button) &nbsp;·&nbsp;
[Claude skill](https://liquid-glass-builder.vercel.app/docs/skill)

![Live on Vercel](https://img.shields.io/badge/live-vercel-000?style=flat-square&logo=vercel)
![No build step](https://img.shields.io/badge/build-none-111?style=flat-square)
![WebGL2](https://img.shields.io/badge/WebGL2-glass-990000?style=flat-square&logo=webgl)
![Three.js](https://img.shields.io/badge/Three.js-r170-222?style=flat-square&logo=threedotjs)
![MIT](https://img.shields.io/badge/license-MIT-3c3c3c?style=flat-square)

</div>

<br>

## ✦ Slide in

Drag the glass knob and the page turns behind a wave of colour that starts from the control.

<p align="center"><img src="docs/readme/sweep.gif" alt="Sliding the glass knob opens the docs with a page sweep" width="800"></p>

<br>

## ✦ What's inside

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🫧 21 live components</h3>
      Buttons, action buttons, tabs, sliders, switches, menus, dialogs, toasts, a date reel and more. You can press, drag and pull every one of them on its own page, with its code and props next to it.
    </td>
    <td width="50%" valign="top">
      <h3>🎛️ Glass Studio <sup>new</sup></h3>
      Tune one piece of glass by hand, then copy it out as <b>plain CSS</b>, as <b>vanilla WebGL2</b> or as a <b>prompt for Claude</b>. You can drop in your own image to bend it, and share a link that opens your exact glass.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🌊 Page sweep</h3>
      Under a press, the page leans toward the control and then turns behind a wavy ring of colour, inside a view transition. Under reduced motion the page simply changes.
    </td>
    <td width="50%" valign="top">
      <h3>🧊 Glass in 3D</h3>
      A Three.js scene with physical transmission, dispersion and clearcoat, for glass that lives in a scene instead of on a page.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h3>🤖 The Claude skill</h3>
      <code>apple-liquid-glass-builder</code> gives Claude the glass this site runs on: the components and engine behind every preview (React source, plus one browser file for plain HTML, Vue, Svelte or anything else) and the vanilla library behind Glass Studio with its tuned presets. Claude installs those files instead of writing a shader, so the result looks like this site. <a href="https://liquid-glass-builder.vercel.app/skill/apple-liquid-glass-builder.zip">Download the .zip</a> and add it to Claude.
    </td>
  </tr>
</table>

<br>

## ✦ Glass Studio

<p align="center"><img src="docs/readme/studio.png" alt="Glass Studio: a round glass lens bending the words Liquid glass, with sliders for refraction, frost, fringe and more" width="100%"></p>

| Control | What it does |
| --- | --- |
| **Refraction** | How far the rim pulls the backdrop inward. The middle stays clear. |
| **Frost** | Blurs what is behind the glass. Keep it low and it still reads as glass. |
| **Colour fringe** | Splits red, green and blue at the edge, the way a real lens does. |
| **Magnify** | Enlarges the middle, like a drop of water. |
| **Tint · Rim · Shadow** | Colour, highlight and depth. |

The export is one click away: **CSS** (the Tier 1 + 2 recipe), **WebGL2** (`lib/liquid-glass.js`, no React, no build) or a **Claude prompt** with your exact values.

<br>

## ✦ Gallery

<table>
  <tr>
    <td width="50%"><img src="docs/readme/sweep-demo.png" alt="Pay now button with the sweep"></td>
    <td width="50%"><img src="docs/readme/tabs.png" alt="Glass tabs"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/slide.png" alt="Slide to confirm alarm"></td>
    <td width="50%"><img src="docs/readme/three-d.png" alt="Three.js glass tile and beads"></td>
  </tr>
</table>

<br>

## ✦ Use it

**In a React app:** add the components with the shadcn CLI, then read [Installation](https://liquid-glass-builder.vercel.app/docs/installation).

```sh
npx shadcn@latest add https://liquidglass.onemorethink.dev/r/button.json
```

**Anywhere else:** use the vanilla WebGL2 library. It's one ES module with no dependencies.

```html
<div id="hero" style="height:360px"></div>
<script type="module">
  import { createStage, GlassLens, GlassButton } from "https://liquid-glass-builder.vercel.app/lib/liquid-glass.js";

  const stage = createStage(document.getElementById("hero"), { background: "/photo.jpg" });
  new GlassLens(stage, { width: 240, height: 96, refraction: 34, chroma: 2.5, magnify: 0.12 });
  new GlassButton(stage, { label: "Continue", tint: "#0a84ff" });
</script>
```

**With Claude:** install the skill and ask, for example, *"a glass tab bar for my Svelte app"* or *"a frosted panel in my Three.js scene"*.

<br>

## ✦ How the glass works

```
 backdrop ─► SDF rounded box ─► smooth-min merge ─► refract along the normal
          ─► RGB fringe at the rim ─► golden-angle frost ─► rim light + Fresnel ─► shadow
 every size and position ─► damped spring (width and height on different ones, so it wobbles)
```

The page stays real HTML, so focus, keyboard and screen readers work. The render loop sleeps when nothing moves, without WebGL2 the glass falls back to CSS, and `prefers-reduced-motion` stops the motion.

<br>

## ✦ Project map

```
index.html                 the whole site: a small SPA, no build step
js/app.js                  router, landing page, docs pages, guides
js/studio.js               Glass Studio
js/glass3d.js              the Three.js scene
lib/liquid-glass.js        our from-scratch WebGL2 / CSS / Three.js glass library
skill/                     the Claude skill (SKILL.md, bundled glass in assets/, ready-to-upload .zip)
vendor/liquid-glass-ui/    Liquid Glass UI's components, demos and sweep (MIT)
vendor/three/              Three.js r170 (MIT)
```

Run it locally:

```sh
npx serve -s .     # -s so /docs/... routes fall back to index.html
```

<br>

## ✦ Credits

The component previews, their docs and the page sweep are [**Liquid Glass UI**](https://github.com/bilalgursen/liquid-glass) by Bilal Abdullah Gürşen (MIT), bundled unchanged in `vendor/liquid-glass-ui/` with its license. The Claude skill bundles it too (its React source, and a browser build with React 19 inside), with the license. Glass Studio, the vanilla library, the 3D page and the skill's instructions are original to this repo. Three.js is MIT, © its authors.

<div align="center">
<br>
<sub>MIT licensed · Not affiliated with Apple · Made with the <code>apple-liquid-glass-builder</code> skill</sub>
</div>
