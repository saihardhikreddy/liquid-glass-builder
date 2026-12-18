---
name: "apple-liquid-glass-builder"
description: "Adds Apple-style liquid glass (real refraction, frost, rim light, gooey merge, spring motion, page sweep) to any web app or page by installing the bundled, tuned glass engine instead of writing one."
---

# Apple-style liquid glass, from the bundled engine

This skill ships the glass itself. The look on https://liquid-glass-builder.vercel.app comes from tuned code (a 180 KB WebGL2 engine and its components), not from a recipe, and a shader written from scratch never matches it. So:

## Hard rules

1. **Install, never re-implement.** Copy the files in this skill's `assets/` folder into the user's project and use them. Do not write your own glass shader, SDF, refraction, blur or spring code, do not "simplify" or port the engine, and do not imitate the glass with `backdrop-filter` alone. If none of the paths below fits, say so and pick the closest one.
2. **Do not edit the copied files.** Customise through props, `className` / `style` (background colour, text colour, size, position) and the `--glass-tint` and `--glass-surface` CSS variables.
3. **Copy how the examples call a component, not what they say.** `references/components.md` holds the exact source of every live demo on the site, with every prop and default. Keep its imports, props and composition; write the user's own labels, data and links.
4. **Keep the credits.** The components are Liquid Glass UI by Bilal Abdullah Gürşen (MIT, https://github.com/bilalgursen/liquid-glass). Copy its `LICENSE` next to the files.

The files are in this skill's own folder (the base directory given when the skill loads). Find them with `ls <skill dir>/assets` before copying.

## 1. Pick the path by the stack

| The project | Use | Copy |
| --- | --- | --- |
| React 19 with Tailwind CSS v4 (Vite, Next.js, TanStack, Remix) | **A. The React source** | `assets/react/liquid-glass/` |
| Anything else: plain HTML, Vue, Svelte, Angular, Astro, Django/Rails/PHP templates, a React app without Tailwind v4 | **B. The browser bundle** | `assets/liquid-glass-ui/` |
| A custom glass shape, a tuned lens or panel from Glass Studio, or glass inside a Three.js scene | **C. The glass library** | `assets/lib/` |

A and B are the same components drawn by the same engine, so they look exactly like the site's previews. C is the site's own library (Glass Studio and the 3D page run on it).

### A. React source

1. Copy `assets/react/liquid-glass/` to the project's components folder (`src/components/liquid-glass/`, or `components/liquid-glass/` in Next.js) and `assets/react/LICENSE` beside it. Copy the folder whole, byte for byte.
2. Install its behaviour layer at the exact versions: `npm i @ui-sdk/core@0.1.0-beta.13 @ui-sdk/react@0.1.0-beta.13` (pnpm/yarn/bun equivalents). `GlassButton`, `GlassActionButton`, `GlassBadge`, `GlassSlideToConfirm` and `GlassCard` need nothing else; the demos' icons use `@hugeicons/react` and `@hugeicons/core-free-icons`, optional.
3. Make sure Tailwind scans the folder (Tailwind v4 does for anything under the project root; add `@source "./components/liquid-glass";` to the CSS if the folder sits elsewhere).
4. Import from the component's own file (`@/components/liquid-glass/glass-select`), or from the index for `GlassButton`, `GlassActionButton`, `GlassTabs`, `GlassBadge`, `GlassSlideToConfirm`, `GlassCard`, `GlassButtonGroup`. The files start with `"use client"`.

Online alternative with the same files: `npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/<item>.json` (`liquid-glass` for all). Keep the CLI version as written.

### B. Browser bundle (no build step, no React needed)

1. Copy `assets/liquid-glass-ui/liquid-glass-ui.js`, `liquid-glass-ui.css` and `LICENSE` into the project's static folder (`public/`, `static/`, `assets/`). React 19 is inside the bundle.
2. Load the CSS, then mount components from a module script. `examples/vanilla.html` is a working page to start from.

```html
<link rel="stylesheet" href="/liquid-glass-ui.css">
<div id="cta"></div>
<script type="module">
  import { mount, h, React, GlassButton, GlassTabs } from "/liquid-glass-ui.js";

  // mount(target, Component, props, ...children) returns { update(props), unmount() }
  mount("#cta", GlassButton, { material: "tinted", size: "lg", className: "bg-blue-600 text-white", onClick: go }, "Continue");

  // State: write a tiny component with React's hooks (no JSX needed).
  function Range() {
    const [v, setV] = React.useState("week");
    return h(GlassTabs, { "aria-label": "Range", size: "lg", value: v, onValueChange: setV,
      options: [{ value: "day", label: "Day" }, { value: "week", label: "Week" }] });
  }
  mount("#tabs", Range);
</script>
```

- Translate a demo's JSX one to one: `<X a={1}>kid</X>` becomes `h(X, { a: 1 }, "kid")`; nested parts nest as arguments; `className` stays `className`.
- Every export of the React source is in the bundle under the same name (`GlassSelect`, `GlassMenu`, `GlassDialog`, `GlassToaster`, `toast`, `GlassDateReel`, `RangeSlider`, `Switch`, `Checkbox`, `sweepPage`, `sweepFrom`, ...), plus `mount`, `h`, `React` and `createRoot`.
- The CSS has no global reset, so the host page keeps its own styles. It includes Tailwind colour classes (`bg-<colour>-<shade>`, `text-*`, `border-*`, `white`/`black` with opacities) for tinted glass; any other value goes in `style`.
- Icons: pass any element, e.g. `h("svg", {...})`, or the kit's `h(Icon, { name: "arrow-right" })` (`sun moon plus minus check close search arrow-right chevron-down settings bell volume sparkle`).
- In Vue/Svelte/Angular, mount in the component's mounted hook into a ref'd element and call `unmount()` on destroy.

### C. Glass library

`assets/lib/liquid-glass.js` (one ES module, no dependencies, CSS / WebGL2 / Three.js backends) and `assets/lib/glass-presets.js` (Glass Studio's tuned presets `clear`, `frosted`, `tinted`, `lens` and the site's grid backdrop). Copy both. Usage is in the header comment of each file:

```js
import { createStage, GlassLens } from "./liquid-glass.js";
import { PRESETS, SHAPES, studioBackdrop } from "./glass-presets.js";
const p = PRESETS.clear, [w, h, r] = SHAPES[p.shape];
const stage = createStage(el, { background: studioBackdrop(), light: { rim: p.rim, shadow: p.shadow } });
new GlassLens(stage, { ...p, width: w, height: h, radius: r });
```

It also exports `GlassButton`, `GlassTabs`, `GlassCard`, `GlassSlider`, `GlassSwitch`, `GlassDroplets`, `sweep()` and more, drawn over the stage's `background` (an image, video, canvas, colour or paint function). For Three.js pass `{ renderer: "three", THREE }`. Prefer A or B for ordinary UI controls; C is for glass the components don't cover.

## 2. Pick the component by the verb

| Need | Use |
| --- | --- |
| A button or a link styled as one | `GlassButton` (`material: clear` bends what's behind, `tinted` takes its background colour) |
| One async action whose result shows on the button (Deploy, Deploying, Deployed) | `GlassActionButton` |
| Tabs or a segmented control | `GlassTabs` |
| A "New" badge | `GlassBadge` |
| An action a stray tap must not trigger (Slide to pay) | `GlassSlideToConfirm` |
| A small card over colour, imagery or motion | `GlassCard` |
| 2 to 5 related actions in one body (toolbar, map controls) | `GlassButtonGroup` with plain `GlassButtonGroupItem`s |
| Range, on/off, tick | `RangeSlider`, `Switch`, `Checkbox` |
| Pick one option / a few actions / more about a control / a full menu | `GlassSelect` / `GlassDropdownMenu` / `GlassPopover` / `GlassMenu` |
| Search, text field, dialog, accordion, toasts, date or time | `GlassSearch`, `GlassInput`, `GlassDialog`, `GlassAccordion`, `GlassToaster` + `toast()`, `GlassDateReel` |
| The one step that changes the whole screen (sign in, pay, open) | `sweepPage({ ...sweepFrom(control), work, change })` or `GlassActionButton sweep={{ change }}` |

Every prop with its default is in `references/components.md` (search it for the component name). For a whole screen (editor, dashboard, settings), read `references/layout.md` first.

## 3. Rules the look depends on

- **Give clear glass something to bend.** Over a flat, empty colour clear glass reads as a grey pill: use `material: "tinted"` with a background colour, or put content, an image or the fading grid behind it (`examples/vanilla.html` has the grid).
- **Set the surface.** The glass reads the colour of the nearest opaque background behind it, so give the section a real `background`. The slider, switch and checkbox fall back to `--glass-surface` (default: the kit's stage grey); set it to the page's background colour.
- **Dark mode** follows `<html data-theme="dark">`. Clear glass picks its own text colour.
- **Glass on controls, plain panels for layout.** Sidebars, inspectors and content areas are ordinary elements. One `GlassActionButton` / one sweep per screen. Keep 8 px between separate glass buttons, or put them in one `GlassButtonGroup`.
- **Return the real promise** to `onAction` / `onConfirm`, never a timer.
- **Add no fallbacks of your own.** Without WebGL2 the components show their CSS look; reduced motion freezes them; the loop sleeps when idle.

## Before finishing

Open the page (or run the dev server) and look at it: the glass draws, buttons press and spring, the copied files are unmodified, `LICENSE` sits beside them, and nothing in the project re-implements a shader.
