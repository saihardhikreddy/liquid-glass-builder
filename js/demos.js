// Every demo on the page, with the code that rebuilds it.
import {
  GlassButton, GlassTabs, GlassCard, GlassSlider, GlassToggle, GlassDroplets, sweep,
} from "../lib/liquid-glass.js";
import { backdrop } from "./backdrops.js";

export const LIB_URL = new URL("../lib/liquid-glass.js", import.meta.url).href;
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const center = "display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:24px";
const column = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px";

/** Wraps a component body in the stage boilerplate for the chosen renderer. */
function usage(renderer, names, body, { layout = center, height = 320 } = {}) {
  const three = renderer === "three";
  const head = three
    ? `<script type="importmap">\n  { "imports": { "three": "${THREE_URL}" } }\n</script>\n`
    : "";
  const imp = `${three ? '  import * as THREE from "three";\n' : ""}  import { createStage, ${names.join(", ")} } from "${LIB_URL}";`;
  const opts = three ? `renderer: "three", THREE,` : `renderer: "${renderer}",`;
  return `${head}<div id="stage" style="height:${height}px"></div>
<script type="module">
${imp}

  const stage = createStage(document.getElementById("stage"), {
    ${opts}
    background: "your-photo.jpg", // image, video, canvas or (ctx, w, h) => {}
  });
  stage.ui.style.cssText = "${layout}";

${body.trim().split("\n").map((l) => "  " + l).join("\n")}
</script>`;
}

export const DEMOS = [
  {
    id: "button",
    title: "Button",
    blurb: "Width and height ride different springs, so the glass wobbles as it swells on hover and squashes on press.",
    theme: "aurora",
    layout: center,
    build(stage) {
      new GlassButton(stage, { label: "Get started", tint: "#0a84ff", tintAmount: 0.55 });
      new GlassButton(stage, { label: "Preview" });
      new GlassButton(stage, { label: "Share", tint: "#bf5af2", tintAmount: 0.5 });
    },
    code: (r) => usage(r, ["GlassButton"], `
new GlassButton(stage, { label: "Get started", tint: "#0a84ff", tintAmount: 0.55 });
new GlassButton(stage, { label: "Preview" });
new GlassButton(stage, { label: "Share", tint: "#bf5af2", tintAmount: 0.5,
  onClick: () => console.log("shared") });`),
    css: `<button class="glass-btn">Preview</button>

<style>
.glass-btn {
  position: relative; height: 48px; padding: 0 22px; border: 0; border-radius: 999px;
  color: #fff; font: 600 15px/1 system-ui, sans-serif; cursor: pointer;
  background: rgba(255, 255, 255, .12);
  backdrop-filter: blur(6px) saturate(180%);
  -webkit-backdrop-filter: blur(6px) saturate(180%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(0,0,0,.08),
              0 8px 24px rgba(0,0,0,.18);
  transition: transform .45s cubic-bezier(.3, 1.6, .5, 1);
}
.glass-btn::before {           /* light catching the rim */
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px;
  background: linear-gradient(135deg, rgba(255,255,255,.75), transparent 40%, rgba(255,255,255,.28));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
}
.glass-btn:hover  { transform: scale(1.07, 1.04); }
.glass-btn:active { transform: scale(.93); transition-duration: .15s; }
.glass-btn.tinted { background: color-mix(in srgb, #0a84ff 55%, transparent); }
@media (prefers-reduced-motion: reduce) { .glass-btn { transition: none; } }
</style>`,
  },
  {
    id: "tabs",
    title: "Tabs",
    blurb: "A clear lens travels to the selected tab. It stretches with its speed and lifts above the track while it moves.",
    theme: "ocean",
    layout: center,
    build(stage) {
      new GlassTabs(stage, { items: ["Today", "Week", "Month", "Year"], label: "Range" });
    },
    code: (r) => usage(r, ["GlassTabs"], `
new GlassTabs(stage, {
  items: ["Today", "Week", "Month", "Year"],
  label: "Range",
  onChange: (index, name) => console.log(index, name),
});`),
    css: `<div class="glass-tabs" role="radiogroup" aria-label="Range">
  <label><input type="radio" name="range" checked><span>Today</span></label>
  <label><input type="radio" name="range"><span>Week</span></label>
  <label><input type="radio" name="range"><span>Month</span></label>
  <label><input type="radio" name="range"><span>Year</span></label>
  <i class="lens"></i>
</div>

<style>
.glass-tabs {
  --i: 0; position: relative; display: inline-grid; grid-auto-flow: column;
  grid-auto-columns: 84px; padding: 5px; border-radius: 999px;
  background: rgba(255,255,255,.12);
  backdrop-filter: blur(8px) saturate(180%); -webkit-backdrop-filter: blur(8px) saturate(180%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.5), 0 8px 24px rgba(0,0,0,.18);
}
.glass-tabs label { position: relative; z-index: 1; display: grid; place-items: center;
  height: 40px; color: #fff; font: 600 14px system-ui, sans-serif; cursor: pointer; }
.glass-tabs input { position: absolute; opacity: 0; }
.glass-tabs label:has(:focus-visible) { outline: 2px solid #fff; border-radius: 999px; }
.glass-tabs .lens {
  position: absolute; top: 5px; left: 5px; width: 84px; height: 40px; border-radius: 999px;
  background: rgba(255,255,255,.18); backdrop-filter: blur(1px) saturate(200%);
  box-shadow: inset 0 1px 1px rgba(255,255,255,.8), inset 0 -1px 1px rgba(0,0,0,.1);
  transform: translateX(calc(var(--i) * 84px));
  transition: transform .5s cubic-bezier(.3, 1.5, .5, 1);
}
.glass-tabs:has(label:nth-child(2) :checked) { --i: 1; }
.glass-tabs:has(label:nth-child(3) :checked) { --i: 2; }
.glass-tabs:has(label:nth-child(4) :checked) { --i: 3; }
@media (prefers-reduced-motion: reduce) { .glass-tabs .lens { transition: none; } }
</style>`,
  },
  {
    id: "card",
    title: "Card",
    blurb: "Drag it. The card follows on a loose spring, bulges along the direction it moves and settles with a wobble.",
    theme: "sunset",
    layout: center,
    build(stage) {
      new GlassCard(stage, { width: 290, html: CARD_HTML });
    },
    code: (r) => usage(r, ["GlassCard"], `
new GlassCard(stage, {
  width: 290,
  radius: 28,
  html: \`<small>Now playing</small>
         <h3>Glass Harbour</h3>
         <p>Low Tide Choir</p>\`,
});`),
    css: `<article class="glass-card">
  <small>Now playing</small>
  <h3>Glass Harbour</h3>
  <p>Low Tide Choir</p>
</article>

<style>
.glass-card {
  position: relative; width: 290px; padding: 22px; border-radius: 28px; color: #fff;
  background: rgba(255,255,255,.1);
  backdrop-filter: blur(10px) saturate(180%); -webkit-backdrop-filter: blur(10px) saturate(180%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(0,0,0,.08),
              0 12px 32px rgba(0,0,0,.22);
}
.glass-card::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px;
  background: linear-gradient(135deg, rgba(255,255,255,.8), transparent 40%, rgba(255,255,255,.3));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
}
</style>`,
  },
  {
    id: "slider",
    title: "Slider",
    blurb: "A native range input underneath, so keyboard and screen readers just work. The thumb turns into a magnifying lens while you drag.",
    theme: "citrus",
    layout: column,
    build(stage) {
      const out = document.createElement("output");
      out.className = "demo-readout";
      out.textContent = "Volume 40";
      stage.ui.appendChild(out);
      new GlassSlider(stage, { width: 300, value: 40, label: "Volume", tint: "#0a84ff", onInput: (v) => (out.textContent = `Volume ${v}`) });
    },
    code: (r) => usage(r, ["GlassSlider"], `
new GlassSlider(stage, {
  width: 300, min: 0, max: 100, value: 40,
  label: "Volume", tint: "#0a84ff",
  onInput: (v) => console.log(v),
});`, { layout: column }),
    css: `<input class="glass-range" type="range" min="0" max="100" value="40" aria-label="Volume">

<style>
.glass-range { -webkit-appearance: none; appearance: none; width: 300px; height: 8px;
  border-radius: 999px; background: rgba(255,255,255,.16);
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.4); }
.glass-range::-webkit-slider-thumb { -webkit-appearance: none; width: 38px; height: 24px;
  border-radius: 999px; background: rgba(255,255,255,.95);
  box-shadow: 0 4px 12px rgba(0,0,0,.25);
  transition: transform .35s cubic-bezier(.3,1.6,.5,1), background .2s; }
.glass-range:active::-webkit-slider-thumb { transform: scale(1.45, 1.5);
  background: rgba(255,255,255,.2); box-shadow: inset 0 1px 1px #fff, 0 6px 16px rgba(0,0,0,.25); }
.glass-range::-moz-range-thumb { width: 38px; height: 24px; border: 0; border-radius: 999px;
  background: rgba(255,255,255,.95); }
</style>`,
  },
  {
    id: "toggle",
    title: "Toggle",
    blurb: "The thumb stretches and goes clear while pressed, then springs across. The track fills with tint as it turns on.",
    theme: "mint",
    layout: column,
    build(stage) {
      for (const [name, on, tint] of [["Wi-Fi", true, "#30d158"], ["Focus", false, "#5e5ce6"], ["Low power", false, "#ffd60a"]]) {
        const row = document.createElement("div");
        row.className = "demo-row";
        row.innerHTML = `<span>${name}</span>`;
        stage.ui.appendChild(row);
        new GlassToggle(stage, { parent: row, checked: on, label: name, tint });
      }
    },
    code: (r) => usage(r, ["GlassToggle"], `
const row = document.createElement("label");
row.textContent = "Wi-Fi";
stage.ui.append(row);
new GlassToggle(stage, {
  parent: row, checked: true, label: "Wi-Fi", tint: "#30d158",
  onChange: (on) => console.log(on),
});`, { layout: column }),
    css: `<label class="glass-switch">
  <input type="checkbox" role="switch" checked aria-label="Wi-Fi"><i></i>
</label>

<style>
.glass-switch { position: relative; display: inline-block; width: 64px; height: 30px; }
.glass-switch input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; z-index: 1; }
.glass-switch i { position: absolute; inset: 0; border-radius: 999px;
  background: rgba(255,255,255,.14); backdrop-filter: blur(6px) saturate(180%);
  -webkit-backdrop-filter: blur(6px) saturate(180%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.5); transition: background .3s; }
.glass-switch i::after { content: ""; position: absolute; top: 2px; left: 2px; width: 38px; height: 26px;
  border-radius: 999px; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.25);
  transition: transform .45s cubic-bezier(.3,1.5,.5,1), width .25s, background .2s; }
.glass-switch :checked + i { background: color-mix(in srgb, #30d158 85%, transparent); }
.glass-switch :checked + i::after { transform: translateX(22px); }
.glass-switch :active + i::after { width: 48px; background: rgba(255,255,255,.35); }
.glass-switch :focus-visible + i { outline: 2px solid #fff; outline-offset: 3px; }
</style>`,
  },
  {
    id: "droplets",
    title: "Droplet merge",
    blurb: "Shapes in one group meet through a polynomial smooth minimum. Click to split the drop, move the pointer to pull a bead out of it.",
    theme: "dusk",
    layout: "",
    build(stage) {
      new GlassDroplets(stage, { count: 4, merge: 40 });
      const hint = document.createElement("p");
      hint.className = "demo-hint";
      hint.textContent = "Click to split, move to pull";
      stage.ui.appendChild(hint);
    },
    code: (r) => usage(r, ["GlassDroplets"], `
new GlassDroplets(stage, {
  count: 4,     // satellite drops
  merge: 40,    // smooth-min k in px: bigger means a softer neck
  tint: null,   // or "#64d2ff"
  onToggle: (split) => console.log(split),
});`, { layout: "" }),
    css: `<!-- CSS cannot bend light through a merged shape, but an SVG
     "goo" filter gives the same melt on a tinted fill. -->
<svg width="0" height="0" style="position:absolute">
  <filter id="goo" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="10"/>
    <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"/>
  </filter>
</svg>
<div class="drops"><i></i><i></i><i></i><i></i><i></i></div>

<style>
.drops { position: relative; width: 320px; height: 240px; filter: url(#goo); opacity: .85; }
.drops i { position: absolute; left: 50%; top: 50%; width: 70px; height: 70px; margin: -35px;
  border-radius: 50%; background: #fff; transition: transform .9s cubic-bezier(.3,1.4,.5,1); }
.drops i:first-child { width: 110px; height: 110px; margin: -55px; }
.drops:hover i:nth-child(2) { transform: translate(-110px, 0); }
.drops:hover i:nth-child(3) { transform: translate(110px, 0); }
.drops:hover i:nth-child(4) { transform: translate(0, -80px); }
.drops:hover i:nth-child(5) { transform: translate(0, 80px); }
</style>`,
  },
  {
    id: "sweep",
    title: "Sweep",
    blurb: "When an action succeeds, a wavy band of four colours with a glassy front edge crosses the screen from the control and the page changes behind it. While the work runs, the page leans toward the button.",
    theme: "ember",
    layout: column,
    build(stage, { article }) {
      let dark = true;
      const card = document.createElement("div");
      card.className = "demo-sweep-card";
      card.innerHTML = `<small>Appearance</small><strong>Ember</strong><span>Unsaved change</span>`;
      stage.ui.appendChild(card);
      let busy = false;
      const btn = new GlassButton(stage, {
        label: "Save theme", tint: "#ff9f0a", tintAmount: 0.55,
        onClick: async () => {
          if (busy) return;
          busy = true;
          btn.root.textContent = "Saving…";
          await sweep({
            from: btn.root,
            page: article,
            renderer: stage.renderer === "css" ? "css" : "webgl2",
            work: () => new Promise((r) => setTimeout(r, 900)),
            apply: () => {
              dark = !dark;
              stage.setBackground(backdrop(dark ? "ember" : "ocean"));
              card.querySelector("strong").textContent = dark ? "Ember" : "Ocean";
              card.querySelector("span").textContent = "Saved just now";
              btn.root.textContent = dark ? "Save theme" : "Switch back";
            },
          });
          busy = false;
        },
      });
    },
    code: (r) => usage(r, ["GlassButton", "sweep"], `
const save = new GlassButton(stage, {
  label: "Save theme", tint: "#ff9f0a",
  onClick: () => sweep({
    from: save.root,                    // the band starts at the button
    page: document.querySelector("main"), // leans toward it while work runs
    work: () => fetch("/api/theme", { method: "POST" }),
    apply: () => document.documentElement.classList.toggle("ocean"),
    colors: ["#fff3d6", "#ffc371", "#ff5f6d", "#5b2bd9"], // front (pale) to back (deep)
  }),
});`, { layout: column }),
    css: null,
  },
];

const CARD_HTML = `<div class="demo-card">
  <div class="demo-art"></div>
  <div>
    <small>Now playing</small>
    <h3>Glass Harbour</h3>
    <p>Low Tide Choir</p>
  </div>
  <div class="demo-bar"><i></i></div>
  <div class="demo-times"><span>1:24</span><span>3:52</span></div>
</div>`;

export function buildDemo(demo, stage, ctx) {
  stage.ui.style.cssText = demo.layout;
  demo.build(stage, ctx);
}
