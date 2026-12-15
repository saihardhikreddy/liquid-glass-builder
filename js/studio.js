// Glass Studio: tune one piece of glass live, then take it away as CSS, as vanilla WebGL2
// (lib/liquid-glass.js) or as a prompt for the Claude skill. Settings live in the URL, so a
// tuned glass can be shared as a link. Original to this site; not part of Liquid Glass UI.
import { createStage, GlassLens, supportsWebGL2 } from "/lib/liquid-glass.js";
import { highlight, copyButton } from "/js/highlight.js";

const SHAPES = { pill: [240, 96, 999], card: [300, 190, 34], circle: [150, 150, 999], tile: [180, 180, 44] };

const PRESETS = {
  clear: { shape: "pill", refraction: 34, frost: 1.5, chroma: 2.5, magnify: 0.12, tint: "#ffffff", tintAmount: 0, rim: 1, shadow: 0.16 },
  frosted: { shape: "card", refraction: 18, frost: 9, chroma: 1, magnify: 0.04, tint: "#ffffff", tintAmount: 0.14, rim: 0.8, shadow: 0.2 },
  tinted: { shape: "pill", refraction: 26, frost: 3, chroma: 1.5, magnify: 0.06, tint: "#0a84ff", tintAmount: 0.55, rim: 1, shadow: 0.22 },
  lens: { shape: "circle", refraction: 60, frost: 0, chroma: 5, magnify: 0.32, tint: "#ffffff", tintAmount: 0, rim: 1.3, shadow: 0.12 },
};

const SLIDERS = [
  ["refraction", "Refraction", 0, 80, 1, "px of bend at the rim"],
  ["frost", "Frost", 0, 16, 0.5, "px of blur"],
  ["chroma", "Colour fringe", 0, 8, 0.1, "split at the edge"],
  ["magnify", "Magnify", 0, 0.4, 0.01, "of the middle"],
  ["tintAmount", "Tint", 0, 1, 0.01, "of the tint colour"],
  ["rim", "Rim light", 0, 2, 0.05, "highlight strength"],
  ["shadow", "Shadow", 0, 0.5, 0.01, "under the glass"],
];

const BACKDROPS = ["type", "grid", "stripes"];

function readState() {
  const q = new URLSearchParams(location.search);
  const s = { ...PRESETS.clear, backdrop: "type" };
  for (const k of Object.keys(s)) {
    const v = q.get(k);
    if (v == null) continue;
    s[k] = typeof s[k] === "number" ? (Number.isFinite(+v) ? +v : s[k]) : v;
  }
  if (!SHAPES[s.shape]) s.shape = "pill";
  if (!BACKDROPS.includes(s.backdrop)) s.backdrop = "type";
  if (!/^#[0-9a-f]{6}$/i.test(s.tint)) s.tint = "#ffffff";
  return s;
}

function css(v, name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || v; }

/** Draws the backdrop the glass bends: the page colour with something to refract. */
function painter(state, image) {
  return (ctx, w, h) => {
    const dark = document.documentElement.dataset.theme !== "light";
    const bg = css(dark ? "#0a0a0a" : "#fafafa", "--background") || (dark ? "#0a0a0a" : "#fafafa");
    const fg = dark ? "255,255,255" : "0,0,0";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (image) {
      const s = Math.max(w / image.width, h / image.height);
      ctx.drawImage(image, (w - image.width * s) / 2, (h - image.height * s) / 2, image.width * s, image.height * s);
      return;
    }
    if (state.backdrop === "grid" || state.backdrop === "type") {
      const step = state.backdrop === "grid" ? 24 : 40;
      for (let x = (w / 2) % step; x < w; x += step) for (let y = (h / 2) % step; y < h; y += step) {
        const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
        const a = Math.max(0, 1 - d) * (state.backdrop === "grid" ? 0.35 : 0.14);
        ctx.fillStyle = `rgba(${fg},${a})`;
        ctx.fillRect(x, 0 + y, step, 1);
        ctx.fillRect(x, y, 1, step);
      }
    }
    if (state.backdrop === "type") {
      ctx.fillStyle = `rgba(${fg},0.9)`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const size = Math.min(120, w / 7);
      ctx.font = `400 ${size}px "Cal Sans", Geist, system-ui, sans-serif`;
      ctx.fillText("Liquid glass", w / 2, h / 2 - size * 0.2);
      ctx.font = `500 ${Math.round(size / 6.5)}px "Geist Mono", ui-monospace, monospace`;
      ctx.fillStyle = `rgba(${fg},0.55)`;
      ctx.fillText("DRAG THE GLASS OVER ME", w / 2, h / 2 + size * 0.55);
    }
    if (state.backdrop === "stripes") {
      const cols = ["#ff375f", "#ff9f0a", "#ffd60a", "#30d158", "#64d2ff", "#0a84ff", "#bf5af2"];
      const bw = w / 18;
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.globalAlpha = 0.9;
        ctx.fillRect(i * bw, h * 0.22, bw * 0.5, h * 0.56);
      }
      ctx.globalAlpha = 1;
    }
  };
}

const r2 = (n) => Math.round(n * 100) / 100;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function outputs(s) {
  const [w, h, radius] = SHAPES[s.shape];
  const rad = radius >= 999 ? "999px" : radius + "px";
  const [r, g, b] = hexToRgb(s.tint);
  const fill = s.tintAmount > 0 ? `rgba(${r}, ${g}, ${b}, ${r2(0.06 + s.tintAmount * 0.6)})` : "rgba(255, 255, 255, 0.08)";
  const blur = Math.max(2, r2(s.frost + 4));
  const cssOut = `/* Tier 1 + 2 from the skill: works everywhere, bends the rim in Chromium. */
.glass {
  position: relative;
  width: ${w}px;
  height: ${h}px;
  border-radius: ${rad};
  background: ${fill};
  backdrop-filter: blur(${blur}px) saturate(180%);
  -webkit-backdrop-filter: blur(${blur}px) saturate(180%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, ${r2(Math.min(0.9, 0.45 * s.rim))}),
    inset 0 -1px 0 rgba(0, 0, 0, 0.08),
    0 8px 24px rgba(0, 0, 0, ${r2(s.shadow)});
}
.glass::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(135deg, rgba(255, 255, 255, ${r2(Math.min(1, 0.6 * s.rim))}), transparent 40%, rgba(255, 255, 255, ${r2(0.2 * s.rim)}));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}
@supports (backdrop-filter: url(#x)) {
  .glass { backdrop-filter: url(#lg-refract) blur(${blur}px) saturate(180%); }
}
/* <svg width="0" height="0"><filter id="lg-refract"><feImage href="edge-map.png" result="map"/>
   <feDisplacementMap in="SourceGraphic" in2="map" scale="${Math.round(s.refraction * 1.6)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg> */`;

  const jsOut = `import { createStage, GlassLens } from "./liquid-glass.js";

// The stage draws the backdrop the glass bends: an image, a canvas or a draw function.
const stage = createStage(document.querySelector("#hero"), {
  background: "/backdrop.jpg",
  light: { rim: ${r2(s.rim)}, shadow: ${r2(s.shadow)} },
});

// A draggable piece of glass, springs included.
new GlassLens(stage, {
  width: ${w}, height: ${h}, radius: ${radius},
  refraction: ${r2(s.refraction)}, frost: ${r2(s.frost)}, chroma: ${r2(s.chroma)}, magnify: ${r2(s.magnify)},${s.tintAmount > 0 ? `\n  tint: "${s.tint}", tintAmount: ${r2(s.tintAmount)},` : ""}
});`;

  const words = [
    s.refraction > 45 ? "a strong lens-like bend at the rim" : s.refraction > 20 ? "a clear bend at the rim" : "a gentle bend at the rim",
    s.frost > 6 ? `a frosted ${s.frost}px blur` : s.frost > 0 ? `a light ${s.frost}px frost` : "no blur at all",
    s.chroma > 3 ? "a visible colour fringe" : s.chroma > 0.5 ? "a faint colour fringe" : "no colour fringe",
    s.tintAmount > 0.05 ? `a ${Math.round(s.tintAmount * 100)}% ${s.tint} tint` : "no tint",
  ];
  const promptOut = `Use the apple-liquid-glass-builder skill. Build a ${s.shape} of liquid glass, ${w}×${h}px with ${radius >= 999 ? "fully round" : radius + "px"} corners, over my hero section.
Material: ${words.join(", ")}, magnify the middle by ${Math.round(s.magnify * 100)}%, rim light ${r2(s.rim)}, shadow ${r2(s.shadow)}.
Exact values: refraction ${r2(s.refraction)}, frost ${r2(s.frost)}, chroma ${r2(s.chroma)}, magnify ${r2(s.magnify)}.
Use WebGL2 (Tier 3) with the CSS recipe as the fallback, springs for motion, and freeze it under reduced motion.`;

  return { css: cssOut, js: jsOut, prompt: promptOut };
}

export function mountStudio(root) {
  const state = readState();
  let image = null;
  root.innerHTML = `
    <div class="studio">
      <div class="studio-stage" data-stage aria-label="Glass preview: drag the glass" role="img"></div>
      <div class="studio-panel">
        <div class="studio-row"><span class="studio-label">Preset</span><div class="seg" data-presets>${Object.keys(PRESETS).map((p) => `<button type="button" data-p="${p}">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div></div>
        <div class="studio-row"><span class="studio-label">Shape</span><div class="seg" data-shapes>${Object.keys(SHAPES).map((p) => `<button type="button" data-s="${p}">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div></div>
        <div class="studio-row"><span class="studio-label">Behind it</span><div class="seg" data-backs>${BACKDROPS.map((p) => `<button type="button" data-b="${p}">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}<label class="seg-file">Your image<input type="file" accept="image/*" hidden data-upload></label></div></div>
        ${SLIDERS.map(([k, label, min, max, step, hint]) => `
        <label class="studio-slider"><span class="studio-label">${label}<small>${hint}</small></span>
          <input type="range" min="${min}" max="${max}" step="${step}" data-k="${k}"><output data-o="${k}"></output></label>`).join("")}
        <label class="studio-slider"><span class="studio-label">Tint colour</span><input type="color" data-tint><output data-o="tint"></output></label>
        <div class="studio-actions"><button class="btn" type="button" data-share>Copy link to this glass</button><button class="btn" type="button" data-reset>Reset</button></div>
      </div>
    </div>
    <div class="ptabs studio-tabs" role="tablist">
      <button type="button" role="tab" data-t="css" aria-selected="true">CSS</button>
      <button type="button" role="tab" data-t="js" aria-selected="false">WebGL2 (vanilla JS)</button>
      <button type="button" role="tab" data-t="prompt" aria-selected="false">Prompt for Claude</button>
    </div>
    <div class="code studio-code"><div class="code-head"><span class="file" data-file>glass.css</span><button class="copy" type="button">Copy</button></div><pre><code data-out></code></pre></div>`;

  const stageEl = root.querySelector("[data-stage]");
  if (!supportsWebGL2()) stageEl.insertAdjacentHTML("afterbegin", `<p class="studio-note">No WebGL2 here, so this is the CSS fallback.</p>`);
  const stage = createStage(stageEl, { background: painter(state, null), light: { rim: state.rim, shadow: state.shadow } });
  const lens = () => { const [w, h, radius] = SHAPES[state.shape]; return { width: w, height: h, radius }; };
  let glass = new GlassLens(stage, { ...lens(), ...mat() });

  function mat() {
    return { refraction: state.refraction, frost: state.frost, chroma: state.chroma, magnify: state.magnify, tint: state.tintAmount > 0 ? state.tint : null, tintAmount: state.tintAmount };
  }

  let tab = "css";
  const files = { css: "glass.css", js: "glass.js", prompt: "prompt.txt" };
  const out = root.querySelector("[data-out]");
  const current = () => outputs(state)[tab];

  function syncUrl() {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(state)) q.set(k, typeof v === "number" ? String(r2(v)) : v);
    history.replaceState(history.state, "", location.pathname + "?" + q.toString());
  }

  function paint() {
    for (const [k] of SLIDERS) {
      root.querySelector(`[data-k="${k}"]`).value = state[k];
      root.querySelector(`[data-o="${k}"]`).textContent = r2(state[k]);
    }
    root.querySelector("[data-tint]").value = state.tint;
    root.querySelector('[data-o="tint"]').textContent = state.tint;
    root.querySelectorAll("[data-s]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === state.shape));
    root.querySelectorAll("[data-b]").forEach((b) => b.setAttribute("aria-pressed", !image && b.dataset.b === state.backdrop));
    root.querySelectorAll("[data-p]").forEach((b) => b.setAttribute("aria-pressed", Object.entries(PRESETS[b.dataset.p]).every(([k, v]) => state[k] === v)));
    root.querySelectorAll("[data-t]").forEach((b) => b.setAttribute("aria-selected", b.dataset.t === tab));
    root.querySelector("[data-file]").textContent = files[tab];
    out.innerHTML = tab === "prompt" ? current().replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]) : highlight(current());
  }

  function apply({ reshape = false, backdrop = false } = {}) {
    if (reshape) {
      const at = [glass.x.x / (stage.width || 1), glass.y.x / (stage.height || 1)];
      glass.destroy();
      glass = new GlassLens(stage, { ...lens(), ...mat(), at });
    } else Object.assign(glass.o, lens()) && glass.set(mat());
    stage.setLight({ rim: state.rim, shadow: state.shadow });
    if (backdrop) stage.setBackground(painter(state, image));
    syncUrl();
    paint();
  }

  root.querySelectorAll("[data-k]").forEach((inp) => inp.addEventListener("input", () => { state[inp.dataset.k] = +inp.value; apply(); }));
  root.querySelector("[data-tint]").addEventListener("input", (e) => { state.tint = e.target.value; if (state.tintAmount === 0) state.tintAmount = 0.5; apply(); });
  root.querySelector("[data-presets]").addEventListener("click", (e) => { const p = e.target.closest("[data-p]")?.dataset.p; if (!p) return; const shape = state.shape; Object.assign(state, PRESETS[p]); apply({ reshape: shape !== state.shape }); });
  root.querySelector("[data-shapes]").addEventListener("click", (e) => { const s = e.target.closest("[data-s]")?.dataset.s; if (!s) return; state.shape = s; apply({ reshape: true }); });
  root.querySelector("[data-backs]").addEventListener("click", (e) => { const b = e.target.closest("[data-b]")?.dataset.b; if (!b) return; state.backdrop = b; image = null; apply({ backdrop: true }); });
  root.querySelector("[data-upload]").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    // The image stays in this tab: it is drawn into the canvas and never uploaded.
    createImageBitmap(f).then((bmp) => { image = bmp; apply({ backdrop: true }); }).catch(() => {});
  });
  root.querySelector("[data-reset]").addEventListener("click", () => { const shape = state.shape; Object.assign(state, PRESETS.clear, { backdrop: "type" }); image = null; apply({ reshape: shape !== state.shape, backdrop: true }); });
  copyButton(root.querySelector("[data-share]"), () => location.href);
  root.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.t; paint(); }));
  copyButton(root.querySelector(".studio-code .copy"), current);

  // Repaint the backdrop when the theme flips, so it stays the page colour.
  const mo = new MutationObserver(() => stage.setBackground(painter(state, image)));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.fonts?.ready.then(() => stage.isConnected !== false && stage.setBackground(painter(state, image)));

  paint();
  return () => { mo.disconnect(); stage.destroy(); };
}
