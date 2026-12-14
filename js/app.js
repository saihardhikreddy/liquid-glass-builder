import * as LG from "/lib/liquid-glass.js";
import { COMPONENTS, GROUPS, GUIDES, ORDER } from "/js/docs-data.js";
import { plainBackdrop } from "/js/backdrops.js";
import { SWEEP, sweepPage, sweepFrom, pullPage } from "/vendor/liquid-glass-ui/sweep.js";
import { highlight, copyButton } from "/js/highlight.js";
import { renderMarkdown } from "/js/markdown.js";

const { createStage, supportsWebGL2, GlassSlideToConfirm, GlassLens, GlassButton, GlassActionButton, GLASS_FRAG } = LG;
const app = document.getElementById("app");
const ORIGIN = location.origin;
const LIB_URL = ORIGIN + "/lib/liquid-glass.js";
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const REPO = "https://github.com/saihardhikreddy/liquid-glass-builder";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ---------------- Preferences ---------------- */

const pref = {
  get theme() { return document.documentElement.dataset.theme; },
  get renderer() { const r = localStorage.getItem("lgb-renderer") || "webgl2"; return supportsWebGL2() ? r : "css"; },
  set renderer(v) { localStorage.setItem("lgb-renderer", v); },
};

document.getElementById("theme").addEventListener("click", () => {
  const next = pref.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("lgb-theme", next);
  render(location.pathname, { keepScroll: true });
});

/* ---------------- Stages on the current page ---------------- */

let stages = [];
let THREE = null;
async function makeStage(el, renderer, bg, extra = {}) {
  const o = { renderer, background: bg, tone: bgTone(bg), ...extra };
  if (renderer === "three") o.THREE = THREE ??= await import("three");
  const s = createStage(el, o);
  stages.push(s);
  return s;
}
const bgTone = (bg) => (bg?.tone ?? "dark");
/** The page's own colour behind every piece of glass, with a fine grid centred on it (or none). */
function paint(el, { grid = true, cols, rows } = {}) {
  const light = pref.theme === "light";
  let color;
  for (let n = el; n && !color; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent") color = c; }
  const f = plainBackdrop({ light, color, grid, cols, rows });
  f.tone = light ? "light" : "dark";
  return f;
}
let cleanups = [];
function clearStages() { cleanups.forEach((f) => f()); cleanups = []; stages.forEach((s) => s.destroy()); stages = []; document.querySelectorAll("body > .lg-tip").forEach((n) => n.remove()); }

/* Runs a code sample with every export of the library in scope. */
const NAMES = Object.keys(LG).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k));
function runCode(stage, code) {
  try { new Function("stage", "LG", `const { ${NAMES.join(", ")} } = LG;\n${code}`)(stage, LG); }
  catch (e) { console.error(e); stage.ui.innerHTML = `<p class="demo-error">This preview failed: ${esc(e.message)}</p>`; }
}

function usage(renderer, code, { layout = "", pre = "", height = 360 } = {}) {
  const used = NAMES.filter((n) => new RegExp(`\\b${n}\\b`).test(code));
  const three = renderer === "three";
  const head = three ? `<script type="importmap">\n  { "imports": { "three": "${THREE_URL}" } }\n</script>\n` : "";
  const imp = `${three ? '  import * as THREE from "three";\n' : ""}  import { createStage, ${used.join(", ")} } from "${LIB_URL}";`;
  const opts = three ? `renderer: "three", THREE,` : `renderer: "${renderer}",`;
  return `${head}<div id="stage" style="height:${height}px"></div>
<script type="module">
${imp}

  const stage = createStage(document.getElementById("stage"), {
    ${opts}
    background: "your-photo.jpg", // image, video, canvas or (ctx, w, h) => {}
  });${layout ? `\n  stage.ui.style.cssText = "${layout}";` : ""}${pre ? `\n  stage.ui.innerHTML = \`${pre}\`;` : ""}

${code.trim().split("\n").map((l) => "  " + l).join("\n")}
</script>`;
}

/* ---------------- Router ---------------- */

function navigate(path, { replace = false } = {}) {
  if (path === location.pathname + location.hash) return;
  history[replace ? "replaceState" : "pushState"]({}, "", path);
  render(location.pathname);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-link]");
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  e.preventDefault();
  navigate(a.getAttribute("href"));
});
addEventListener("popstate", () => render(location.pathname));

const menuBtn = document.getElementById("menu");
menuBtn.addEventListener("click", () => {
  const open = document.body.classList.toggle("menu-open");
  menuBtn.setAttribute("aria-expanded", open);
});

function render(path, { keepScroll = false } = {}) {
  const y = scrollY;
  clearStages();
  document.body.classList.remove("menu-open");
  menuBtn.setAttribute("aria-expanded", "false");
  path = path.replace(/\/+$/, "") || "/";
  if (path === "/skill" || path === "/skill.html") return navigate("/docs/skill", { replace: true });
  const m = path.match(/^\/docs(?:\/([\w-]+))?$/);
  document.querySelectorAll("[data-nav]").forEach((a) => a.removeAttribute("aria-current"));
  if (path === "/") { document.body.dataset.view = "home"; renderHome(); }
  else if (m) {
    document.body.dataset.view = "docs";
    const slug = m[1] || "introduction";
    renderDocs(slug);
    const nav = COMPONENTS[slug] ? "components" : slug === "playground" ? "playground" : slug === "skill" ? "skill" : "docs";
    document.querySelector(`[data-nav=${nav}]`)?.setAttribute("aria-current", "page");
  } else { document.body.dataset.view = "docs"; renderNotFound(); }
  if (keepScroll) scrollTo(0, y); else scrollTo(0, 0);
}

/* ---------------- Home ---------------- */

function renderHome() {
  document.title = "Liquid Glass Builder: glass components for the web, built from scratch";
  const count = Object.keys(COMPONENTS).length;
  app.innerHTML = `
  <section class="hero" aria-labelledby="hero-title">
    <h1 id="hero-title" class="enter" style="--d:.4s">Liquid glass, built from scratch.</h1>
    <p class="enter" style="--d:.6s;--y:12px">${count} glass components for the web, in CSS, WebGL2 and Three.js. Real HTML underneath, one small shader on top.</p>
    <div class="hero-slide enter" style="--d:.75s;--y:12px">
      <div class="hero-keep" data-sweep-keep><div class="hero-stage" id="hero-stage"></div></div>
    </div>
  </section>

  <section class="home-sec" aria-labelledby="comp-h">
    <div class="sec-head"><h2 id="comp-h">Components</h2><a href="/docs/button" data-link class="more">All components →</a></div>
    <div class="comp-grid">
      ${GROUPS.flatMap(([, list]) => list).map((s) => `
        <a class="comp-card" href="/docs/${s}" data-link>
          <span class="comp-name">${COMPONENTS[s].name}</span>
          <span class="comp-blurb">${COMPONENTS[s].blurb}</span>
        </a>`).join("")}
    </div>
  </section>

  <section class="home-sec" aria-labelledby="why-h">
    <h2 id="why-h">Made to stay out of your way</h2>
    <div class="why">
      <figure><span>01</span><h3>Your HTML, our glass</h3><p>Every control is a real button, input or listbox. The glass is drawn under it and follows its box every frame, so focus, keyboard and screen readers work in all three renderers.</p></figure>
      <figure><span>02</span><h3>One shader, eight steps</h3><p>A distance field for the shape, refraction and a colour fringe at the rim, a little frost, light along the edge, and a smooth minimum where pieces melt together.</p></figure>
      <figure><span>03</span><h3>Asleep when still</h3><p>Each stage draws only while a spring is moving, pauses offscreen, falls back to CSS without WebGL2 and stops moving under reduced motion.</p></figure>
    </div>
  </section>

  <section class="home-sec split" aria-labelledby="get-h">
    <div>
      <h2 id="get-h">Two ways in</h2>
      <p class="muted">Import the library straight from this site, or give Claude the skill and ask for glass in your own stack: plain HTML, React, Three.js, SwiftUI or Flutter.</p>
      <div class="cta-row"><a class="btn primary" href="/docs/installation" data-link>Install</a><a class="btn" href="/docs/skill" data-link>Get the skill</a></div>
    </div>
    <div class="code" data-code>
      <div class="code-head"><span class="file">toolbar.js</span><button class="copy" type="button">Copy</button></div>
      <pre><code>${highlight(HOME_SAMPLE)}</code></pre>
    </div>
  </section>
  ${footer()}`;
  copyButton(app.querySelector("[data-code] .copy"), () => HOME_SAMPLE);
  mountHero();
}

const HOME_SAMPLE = `import { createStage, GlassToolbar, GlassTabs } from "${LIB_URL}";

const stage = createStage(document.querySelector("#editor"), {
  renderer: "webgl2",              // or "css", or "three" with { THREE }
  background: "/cover.jpg",
});

new GlassToolbar(stage, { tools: ["bold", "italic", "|", "link"], primary: "Publish" });
new GlassTabs(stage, { items: ["Draft", "Preview", "History"] });`;

/* The landing page's turn: the kit's sweepPage with the reference demo's own values for it. */
const LANDING_TURN = { from: "center", colors: null, tune: { edge: 30, tones: 0.15, linger: 0.3, sink: 1, beat: 380 } };

async function mountHero() {
  const el = document.getElementById("hero-stage");
  const stage = await makeStage(el, pref.renderer, paint(el, { grid: false }));
  stage.ui.classList.add("hero-ui");
  const slide = new GlassSlideToConfirm(stage, {
    label: "Slide to open the docs", doneLabel: "Opening", width: Math.min(384, el.clientWidth - 40),
    onConfirm: () => {
      const work = new Promise((r) => setTimeout(r, SWEEP.gather));
      const go = () => navigate("/docs");
      if (sweepPage({ ...sweepFrom(slide.root, LANDING_TURN.from), under: null, colors: LANDING_TURN.colors, tune: LANDING_TURN.tune, work, change: go })) return;
      setTimeout(go, 520);
    },
  });
  cleanups.push(pullPage(slide.root, LANDING_TURN.from));
}

function footer() {
  const comps = GROUPS.flatMap(([, l]) => l).slice(0, 12);
  return `<footer class="footer">
    <div class="foot-cols">
      <div><b>Docs</b>${GUIDES.map(([s, n]) => `<a href="/docs/${s}" data-link>${n}</a>`).join("")}</div>
      <div><b>Components</b>${comps.map((s) => `<a href="/docs/${s}" data-link>${COMPONENTS[s].name}</a>`).join("")}</div>
      <div><b>Resources</b><a href="${REPO}">GitHub</a><a href="/lib/liquid-glass.js">liquid-glass.js</a><a href="/skill/apple-liquid-glass-builder/SKILL.md">SKILL.md</a><a href="/skill/apple-liquid-glass-builder.zip">Skill (.zip)</a></div>
    </div>
    <p class="muted">MIT license. The page sweep is <a href="https://github.com/bilalgursen/liquid-glass">Liquid Glass UI</a>'s own (MIT, Bilal Abdullah Gürşen). Not affiliated with Apple.</p>
  </footer>`;
}

/* ---------------- Docs ---------------- */

function sidebar(slug) {
  const r = pref.renderer;
  const link = (s, n, extra = "") => `<a href="/docs/${s}" data-link ${s === slug ? 'aria-current="page"' : ""}>${n}${extra}</a>`;
  return `<aside class="side" aria-label="Docs">
    <div class="side-scroll">
      <p class="side-h">Renderer</p>
      <div class="side-renderers" role="group" aria-label="Renderer for every preview">
        ${[["css", "CSS"], ["webgl2", "WebGL2"], ["three", "Three.js"]].map(([k, n]) =>
          `<button type="button" data-renderer="${k}" aria-pressed="${k === r}" ${!supportsWebGL2() && k !== "css" ? "disabled" : ""}>${n}</button>`).join("")}
      </div>
      <p class="side-h">Get started</p>
      ${GUIDES.map(([s, n]) => link(s, n)).join("")}
      ${GROUPS.map(([g, list]) => `<p class="side-h">${g}</p>${list.map((s) => link(s, COMPONENTS[s].name)).join("")}`).join("")}
      <p class="side-h">Resources</p>
      <a href="${REPO}">GitHub</a>
      <a href="/skill/apple-liquid-glass-builder/SKILL.md">SKILL.md</a>
    </div>
  </aside>`;
}

function pager(slug) {
  const i = ORDER.indexOf(slug);
  const name = (s) => COMPONENTS[s]?.name ?? GUIDES.find(([g]) => g === s)?.[1];
  const prev = ORDER[i - 1], next = ORDER[i + 1];
  return `<nav class="pager" aria-label="Pages">
    ${prev ? `<a href="/docs/${prev}" data-link><small>Previous</small>${name(prev)}</a>` : "<span></span>"}
    ${next ? `<a class="next" href="/docs/${next}" data-link><small>Next</small>${name(next)}</a>` : "<span></span>"}
  </nav>`;
}

function renderDocs(slug) {
  const c = COMPONENTS[slug];
  const guide = GUIDES.find(([s]) => s === slug);
  if (!c && !guide) return renderNotFound();
  document.title = `${c ? c.name : guide[1]} · Liquid Glass Builder`;
  app.innerHTML = `<div class="docs">${sidebar(slug)}<article class="doc" id="doc"></article></div>`;
  const doc = app.querySelector("#doc");
  app.querySelectorAll("[data-renderer]").forEach((b) => b.addEventListener("click", () => {
    pref.renderer = b.dataset.renderer;
    render(location.pathname, { keepScroll: true });
  }));
  if (c) componentPage(doc, slug, c);
  else GUIDE_PAGES[slug](doc);
  doc.insertAdjacentHTML("beforeend", pager(slug));
  app.querySelector(".side [aria-current]")?.scrollIntoView({ block: "nearest" });
}

function codeBlock(text, file) {
  const wrap = document.createElement("div");
  wrap.className = "code";
  wrap.innerHTML = `<div class="code-head"><span class="file">${esc(file)}</span><button class="copy" type="button">Copy</button></div><pre><code>${highlight(text)}</code></pre>`;
  copyButton(wrap.querySelector(".copy"), () => text);
  return wrap;
}

/** A Preview / Code card holding a live stage. */
function previewCard({ code, layout = "", pre = "", height = 380, file = "demo.js", custom }) {
  const card = document.createElement("div");
  card.className = "preview";
  card.innerHTML = `<div class="preview-head">
      <div class="ptabs" role="tablist"><button role="tab" aria-selected="true" data-t="preview">Preview</button><button role="tab" aria-selected="false" data-t="code">Code</button></div>
      <div class="preview-tools">
        <span class="file">${esc(file)}</span>
      </div>
    </div>
    <div class="preview-body"><div class="pstage" style="height:${height}px"></div></div>
    <div class="preview-code" hidden></div>`;
  const stageEl = card.querySelector(".pstage");
  const codeEl = card.querySelector(".preview-code");
  const fullCode = () => (custom?.code ? custom.code() : usage(pref.renderer, code, { layout, pre, height }));
  const showCode = () => { codeEl.replaceChildren(codeBlock(fullCode(), file)); };
  card.querySelectorAll(".ptabs button").forEach((b) => b.addEventListener("click", () => {
    card.querySelectorAll(".ptabs button").forEach((x) => x.setAttribute("aria-selected", x === b));
    const code = b.dataset.t === "code";
    card.querySelector(".preview-body").hidden = code;
    codeEl.hidden = !code;
    if (code) showCode();
  }));
  let stage = null;
  async function mount() {
    if (stage) { stage.destroy(); stages = stages.filter((s) => s !== stage); }
    const el = document.createElement("div");
    el.className = "pstage-inner";
    stageEl.replaceChildren(el);
    stage = await makeStage(el, pref.renderer, paint(stageEl));
    if (layout) stage.ui.style.cssText = layout;
    if (pre) stage.ui.innerHTML = pre;
    if (custom) custom.build(stage);
    else runCode(stage, code);
  }
  card.mount = mount;
  card.refreshCode = () => !codeEl.hidden && showCode();
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); mount(); } }, { rootMargin: "200px" });
  io.observe(card);
  return card;
}

function componentPage(doc, slug, c) {
  const file = `glass-${slug}.js`;
  doc.innerHTML = `
    <p class="eyebrow">Components</p>
    <h1>${c.name}</h1>
    <p class="lead">${esc(c.lead)}</p>
    <div class="doc-actions">
      <button class="chip" type="button" data-copy-page>${LG.icon("copy", 15)}Copy page</button>
      <a class="chip" href="${REPO}/blob/main/${slug === "sweep" ? "vendor/liquid-glass-ui/sweep.js" : "lib/liquid-glass.js"}">${LG.icon("link", 15)}Source</a>
      <span class="chip ghost">${c.cls}</span>
    </div>
    <div data-preview></div>
    <div class="usefor">
      <div><h3>Use it for</h3><ul>${c.use.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div><h3>Not for</h3><ul>${c.not.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
    </div>
    <h2>Usage</h2>
    <div data-usage></div>
    <h2>API reference</h2>
    <div class="table-wrap"><table class="props"><thead><tr><th>Prop</th><th>Type</th><th>Default</th></tr></thead><tbody>
      ${c.props.map(([n, t, d, desc]) => `<tr><td><code>${esc(n)}</code><p>${esc(desc)}</p></td><td><code>${esc(t)}</code></td><td><code>${esc(d)}</code></td></tr>`).join("")}
    </tbody></table></div>
    <h2>Accessibility</h2>
    <ul class="a11y">${c.a11y.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

  if (slug === "sweep") return sweepDocPage(doc, c);
  const card = previewCard({ code: c.code, layout: c.layout ?? "display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:24px", pre: c.pre, file });
  doc.querySelector("[data-preview]").replaceWith(card);
  doc.querySelector("[data-usage]").replaceWith(codeBlock(`import { createStage, ${c.cls} } from "${LIB_URL}";\n\nconst stage = createStage(container, { renderer: "${pref.renderer}", background: "photo.jpg" });\n\n${c.code}`, "usage.js"));
  doc.querySelector("[data-copy-page]").addEventListener("click", (e) => copyText(e.currentTarget, pageMarkdown(c)));
}

function pageMarkdown(c) {
  return `# ${c.name}\n\n${c.lead}\n\n## Use it for\n${c.use.map((x) => "- " + x).join("\n")}\n\n## Not for\n${c.not.map((x) => "- " + x).join("\n")}\n\n## Usage\n\n\`\`\`js\nimport { createStage, ${c.cls} } from "${LIB_URL}";\n\n${c.code ?? ""}\n\`\`\`\n\n## API\n\n| Prop | Type | Default | |\n|---|---|---|---|\n${c.props.map(([n, t, d, s]) => `| ${n} | ${t} | ${d} | ${s} |`).join("\n")}\n`;
}
async function copyText(btn, text) {
  await navigator.clipboard.writeText(text).catch(() => {});
  const old = btn.innerHTML;
  btn.innerHTML = LG.icon("check", 15) + "Copied";
  setTimeout(() => (btn.innerHTML = old), 1300);
}

/* ---------------- Sweep page ---------------- */

const SWEEP_COLORS = {
  kit: null,
  green: ["#009646", "#35ba00", "#8ceb5a", "#c4ff78"],
  ocean: ["#0038a8", "#0a6cff", "#5fb2ff", "#bfe3ff"],
  sunset: ["#b3123a", "#ff4f3a", "#ff9b5a", "#ffd9a0"],
  mono: ["#2a2a2e", "#5c5c66", "#a3a3ad", "#e8e8ee"],
};
const SWATCH = { kit: "linear-gradient(90deg,#3a5bff,#a44dff,#ff6a8a,#ffd36a)" };

function sweepDocPage(doc, c) {
  const st = { side: "center", palette: "green" };
  const colorsCode = () => (SWEEP_COLORS[st.palette] ? JSON.stringify(SWEEP_COLORS[st.palette]) : "null");
  const callCode = () => `const work = pay();                     // the page waits on it, leaning in
if (!sweepPage({
  ...sweepFrom(button, "${st.side}"),${" ".repeat(Math.max(1, 13 - st.side.length))}// "center" is a ring from the button
  colors: ${colorsCode()},
  work,
  change: () => showReceipt(),           // runs inside the view transition
})) work.then(showReceipt);              // reduced motion, no WebGL2: just turn`;
  const controls = document.createElement("div");
  controls.className = "sweep-controls";
  controls.innerHTML = `
    <div class="seg" role="group" aria-label="Where the wave comes from">${["center", "top", "bottom", "left", "right"].map((s) => `<button type="button" data-side="${s}" aria-pressed="${s === st.side}">${s === "center" ? "Ring" : s[0].toUpperCase() + s.slice(1)}</button>`).join("")}</div>
    <div class="palettes" role="group" aria-label="Colours">${Object.keys(SWEEP_COLORS).map((p) => `<button type="button" data-pal="${p}" aria-pressed="${p === st.palette}" title="${p === "kit" ? "The kit's own palette" : p}" style="background:${SWATCH[p] ?? `linear-gradient(90deg,${SWEEP_COLORS[p].join(",")})`}"><span class="sr-only">${p}</span></button>`).join("")}</div>`;
  let paid = false;
  const card = previewCard({
    height: 360, file: "glass-sweep.js",
    custom: {
      code: () => `import { GlassActionButton } from "${LIB_URL}";
import { sweepPage, sweepFrom } from "${ORIGIN}/vendor/liquid-glass-ui/sweep.js";

const button = new GlassActionButton(stage, {
  label: "Pay now", icon: "arrow", tint: "#ffffff", tintAmount: 0.9, doneLabel: "Paid",
  onAction: () => {
    ${callCode().replace(/\n/g, "\n    ")}
    return work;
  },
}).root;`,
      build(stage) {
        stage.ui.style.cssText = "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px";
        const amount = document.createElement("div");
        amount.className = "demo-amount";
        const note = document.createElement("p");
        note.className = "demo-note";
        const slot = document.createElement("div");
        stage.ui.append(amount, slot, note);
        let btn;
        const show = () => {
          amount.textContent = paid ? "Paid" : "$48.00";
          note.innerHTML = paid ? `<button type="button" class="demo-link">Back to the order</button>` : "Two tickets, Friday at 20:00";
          note.querySelector("button")?.addEventListener("click", () => { paid = false; show(); });
          slot.style.visibility = paid ? "hidden" : "";
          btn?.destroy();
          btn = new GlassActionButton(stage, { parent: slot, size: "lg", label: "Pay now", icon: "arrow", tint: pref.theme === "light" ? "#111318" : "#ffffff", tintAmount: 0.9, doneLabel: "Paid", resetAfter: 600,
            onAction: () => {
              const work = new Promise((r) => setTimeout(r, 600));
              const turn = () => { paid = true; show(); };
              if (!sweepPage({ ...sweepFrom(btn.root, st.side), colors: SWEEP_COLORS[st.palette], work, change: turn })) work.then(() => setTimeout(turn, 500));
              return work;
            } });
          btn.root.style.color = pref.theme === "light" ? "#fff" : "#0b0d12";
          btn.root.style.textShadow = "none";
        };
        show();
      },
    },
  });
  doc.querySelector("[data-preview]").replaceWith(controls, card);
  const callBlock = document.createElement("div");
  doc.querySelector("[data-usage]").replaceWith(callBlock);
  const refresh = () => { callBlock.replaceChildren(codeBlock(`import { sweepPage, sweepFrom, SWEEP } from "${ORIGIN}/vendor/liquid-glass-ui/sweep.js";\n\n${callCode()}`, "pay.js")); card.refreshCode(); };
  refresh();
  controls.addEventListener("click", (e) => {
    const s = e.target.closest("[data-side]"), p = e.target.closest("[data-pal]");
    if (s) { st.side = s.dataset.side; controls.querySelectorAll("[data-side]").forEach((b) => b.setAttribute("aria-pressed", b === s)); }
    if (p) { st.palette = p.dataset.pal; controls.querySelectorAll("[data-pal]").forEach((b) => b.setAttribute("aria-pressed", b === p)); }
    refresh();
  });
  doc.querySelector("[data-copy-page]").addEventListener("click", (e) => copyText(e.currentTarget, pageMarkdown({ ...c, code: callCode() })));
}

/* ---------------- Guide pages ---------------- */

const GUIDE_PAGES = {
  introduction(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>Introduction</h1>
      <p class="lead">Liquid Glass Builder is a set of glass components for the web, written from scratch. Each one is real HTML (a button, an input, a listbox) with glass drawn underneath that follows it every frame. Draw that glass with CSS, raw WebGL2 or Three.js: the components and their code stay the same.</p>
      <div data-hero></div>
      <h2>Three renderers</h2>
      <div class="tiers">
        <div><b>CSS</b><p>backdrop-filter, an inner highlight and a soft shadow; in Chromium an SVG displacement map bends the rim. Runs everywhere, costs least. Merged shapes use an SVG goo filter.</p></div>
        <div><b>WebGL2</b><p>One full-screen triangle and one fragment shader, up to twelve shapes per stage. True refraction, colour fringe and melting between shapes.</p></div>
        <div><b>Three.js</b><p>The same shader on a RawShaderMaterial, for pages that already run Three.js. For glass objects in a 3D scene see <a href="/docs/three-d" data-link>Glass in 3D</a>.</p></div>
      </div>
      <h2>How the glass works</h2>
      <ol class="steps">
        <li><b>Backdrop texture.</b> WebGL cannot read the page, so each stage paints what sits behind the glass (an image, a video, a canvas or a paint function) into a texture.</li>
        <li><b>Shape as a distance field.</b> Each piece is a rounded box: negative inside, zero on the edge, positive outside.</li>
        <li><b>Merge.</b> Pieces in one group meet through a polynomial smooth minimum, so they grow a neck instead of overlapping.</li>
        <li><b>Refraction.</b> The gradient of the field is the edge normal. Near the rim, samples are pulled inward along it and the centre is magnified a little.</li>
        <li><b>Colour fringe.</b> Red, green and blue are read at slightly different offsets, only near the rim.</li>
        <li><b>Frost.</b> Sixteen samples on a golden-angle spiral, a few pixels wide.</li>
        <li><b>Light.</b> A rim highlight that favours the top-left, a Fresnel term, an inner hairline and a soft shadow under each layer.</li>
        <li><b>Springs.</b> Size, position and lens travel each ride a damped spring; width and height use different ones, which is where the wobble comes from.</li>
      </ol>
      <h2>The shader</h2>
      <div data-shader></div>`;
    doc.querySelector("[data-hero]").replaceWith(previewCard({ height: 300, file: "intro.js",
      code: `new GlassToolbar(stage, { tools: ["bold", "italic", "underline", "|", "link"], primary: "Publish" });
new GlassTabs(stage, { items: ["Draft", "Preview", "History"] });`, layout: "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px" }));
    doc.querySelector("[data-shader]").replaceWith(codeBlock(GLASS_FRAG.trim(), "glass.frag"));
  },
  installation(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>Installation</h1>
      <p class="lead">There is no package to install. The library is one ES module with no dependencies; Three.js is optional and you pass it in.</p>
      <h2>1. Import it</h2><p>Straight from this site, or copy the file into your project.</p><div data-a></div>
      <h2>2. Make a stage</h2><p>A stage is any element with a size. It paints the backdrop, draws the glass and holds the components' HTML in <code>stage.ui</code>, which you can lay out with CSS.</p><div data-b></div>
      <h2>3. Three.js (optional)</h2><p>Map <code>three</code> in an import map and pass the module in.</p><div data-c></div>
      <h2>Or ask Claude</h2><p>Install <a href="/docs/skill" data-link>the skill</a> and ask for glass in your own stack; Claude writes it from scratch following the same recipe.</p>`;
    doc.querySelector("[data-a]").replaceWith(codeBlock(`import { createStage, GlassButton } from "${LIB_URL}";\n\n// or download it:\n// curl -O ${LIB_URL}`, "app.js"));
    doc.querySelector("[data-b]").replaceWith(codeBlock(`<div id="hero" style="height: 420px"></div>\n\n<script type="module">\n  import { createStage, GlassButton } from "${LIB_URL}";\n\n  const stage = createStage(document.getElementById("hero"), {\n    renderer: "webgl2",       // "css" | "webgl2" | "three"\n    background: "/hero.jpg",  // image, video, canvas, colour or (ctx, w, h) => {}\n    tone: "dark",             // text colour on the glass: "dark" backdrops get white text\n  });\n  stage.ui.style.cssText = "display:grid;place-items:center";\n\n  new GlassButton(stage, { label: "Get started", tint: "#0a84ff" });\n</script>`, "index.html"));
    doc.querySelector("[data-c]").replaceWith(codeBlock(`<script type="importmap">\n  { "imports": { "three": "${THREE_URL}" } }\n</script>\n<script type="module">\n  import * as THREE from "three";\n  import { createStage } from "${LIB_URL}";\n\n  const stage = createStage(el, { renderer: "three", THREE, background: "/hero.jpg" });\n</script>`, "three.html"));
  },
  "building-a-screen"(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>Building a screen</h1>
      <p class="lead">Components share one stage and one backdrop, so their glass layers correctly and melts where it should. Lay out <code>stage.ui</code> with ordinary CSS and add components where you want them with <code>parent</code>.</p>
      <div data-p></div>
      <h2>Rules of thumb</h2>
      <ul class="a11y">
        <li>Glass on controls (buttons, bars, tabs, sliders, menus); plain panels for long reading.</li>
        <li>Clear glass needs something to bend. Over a flat colour, use a tint.</li>
        <li>One control height per row, and at least 8 px between separate pieces of glass, or put them in one group so they melt.</li>
        <li>Keep refraction at the rim and the frost small; let the backdrop show.</li>
      </ul>`;
    doc.querySelector("[data-p]").replaceWith(previewCard({ height: 520, file: "music.js", layout: "display:grid;grid-template-rows:auto 1fr auto;justify-items:center;align-items:center;padding:22px",
      code: `const top = document.createElement("div"), mid = document.createElement("div"), bottom = document.createElement("div");
mid.style.cssText = "display:flex;gap:16px;align-items:center";
stage.ui.append(top, mid, bottom);
new GlassTabs(stage, { parent: top, items: ["Listen now", "Browse", "Library"] });
new GlassCard(stage, { parent: mid, width: 260, html: '<div class="demo-card"><div class="demo-art"></div><small>Now playing</small><h3>Glass Harbour</h3><p>Low Tide Choir</p></div>' });
const toast = new GlassToast(stage, { lean: mid });
new GlassButtonGroup(stage, { parent: bottom, items: [
  { icon: "back", ariaLabel: "Previous", size: "lg" },
  { icon: "play", ariaLabel: "Play", size: "lg", tint: "#ffffff", tintAmount: 0.85 },
  { icon: "heart", ariaLabel: "Love", size: "lg", onClick: () => toast.show("Added to Favourites") },
] });` }));
  },
  playground(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>Playground</h1>
      <p class="lead">Drag the lens over the backdrop and tune the material. Copy the settings when you like what you see.</p>
      <div class="play">
        <div class="play-stage" id="play-stage"></div>
        <form class="play-panel" id="tune" onsubmit="return false"></form>
      </div>`;
    playground(doc);
  },
  "three-d"(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>Glass in 3D</h1>
      <p class="lead">When the glass lives in a scene rather than on a page, use physical transmission: a rounded box with MeshPhysicalMaterial, dispersion for the fringe and a clearcoat for the rim. Move the pointer over it.</p>
      <div class="three-stage" id="three-stage" role="img" aria-label="A rounded glass tile and two glass beads over a colourful backdrop"></div>
      <h2>Code</h2><div data-c></div>`;
    doc.querySelector("[data-c]").replaceWith(codeBlock(`import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const renderer = new THREE.WebGLRenderer({ antialias: true });
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const glass = new THREE.MeshPhysicalMaterial({
  transmission: 1, roughness: 0.08, thickness: 0.6, ior: 1.45, dispersion: 0.3, clearcoat: 1,
});
scene.add(new THREE.Mesh(new RoundedBoxGeometry(3.6, 2.2, 0.5, 8, 0.48), glass));
// Put something colourful behind it: transmission needs a scene to bend.`, "glass-tile.js"));
    const el = doc.querySelector("#three-stage");
    if (!supportsWebGL2()) { el.textContent = "This needs WebGL2."; return; }
    Promise.all([import("/js/glass3d.js"), THREE ? THREE : import("three")]).then(([m, T]) => { THREE = T; if (el.isConnected) m.mountGlass3D(el, T); });
  },
  skill(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>The Claude skill</h1>
      <p class="lead"><code>apple-liquid-glass-builder</code> teaches Claude to build liquid glass from scratch in CSS, WebGL2 or Three.js: refraction, frost, rim light, gooey merge, spring motion and the page sweep. Everything on this site was built by following it.</p>
      <div class="doc-actions"><a class="btn primary" href="/skill/apple-liquid-glass-builder.zip" download>Download the skill (.zip)</a><a class="btn" href="/skill/apple-liquid-glass-builder/SKILL.md">View SKILL.md</a><button class="btn" type="button" data-copy>Copy SKILL.md</button></div>
      <h2>Install</h2>
      <div class="tiers two">
        <div><b>Claude apps</b><p>Download the zip, open Settings, find Skills (under Capabilities), upload it and turn it on.</p></div>
        <div><b>Claude Code</b><p>Put SKILL.md in <code>~/.claude/skills/apple-liquid-glass-builder/</code>, or in <code>.claude/skills/</code> inside a project.</p></div>
      </div>
      <div data-cmd></div>
      <h2>Things to ask</h2>
      <ul class="prompts">
        <li>"Add a liquid glass tab bar to my React app, with a lens that slides between tabs."</li>
        <li>"Make the hero button real WebGL glass, with a CSS fallback."</li>
        <li>"When checkout succeeds, sweep the page from the Pay button to the receipt."</li>
        <li>"Give my Three.js product viewer a frosted glass control panel."</li>
        <li>"Turn these notification cards into draggable glass that wobbles."</li>
        <li>"Port the glass switch to SwiftUI and Flutter."</li>
      </ul>
      <h2>SKILL.md</h2>
      <article class="md" id="skill-md">Loading…</article>`;
    const url = ORIGIN + "/skill/apple-liquid-glass-builder/SKILL.md";
    const cmd = `mkdir -p ~/.claude/skills/apple-liquid-glass-builder\ncurl -fsSL ${url} \\\n  -o ~/.claude/skills/apple-liquid-glass-builder/SKILL.md`;
    doc.querySelector("[data-cmd]").replaceWith(codeBlock(cmd, "terminal"));
    let raw = "";
    fetch(url).then((r) => r.text()).then((t) => { raw = t; const el = doc.querySelector("#skill-md"); if (el) el.innerHTML = renderMarkdown(t); });
    const b = doc.querySelector("[data-copy]");
    b.addEventListener("click", () => copyText(b, raw));
  },
};

async function playground(doc) {
  const params = { refraction: 34, frost: 1.5, chroma: 2.5, magnify: 0.12, tintAmount: 0, tint: "#7c5cff", edge: 22, width: 260, height: 140, radius: 70 };
  const el = doc.querySelector("#play-stage");
  const panel = doc.querySelector("#tune");
  const fields = [["refraction", "Refraction", 0, 70, 1], ["frost", "Frost", 0, 12, 0.5], ["chroma", "Colour fringe", 0, 8, 0.1], ["magnify", "Magnify", 0, 0.35, 0.01],
    ["edge", "Rim width", 4, 60, 1], ["width", "Width", 80, 460, 1], ["height", "Height", 60, 280, 1], ["radius", "Corner radius", 0, 140, 1], ["tintAmount", "Tint amount", 0, 0.9, 0.01]];
  panel.innerHTML = fields.map(([k, n, a, b, s]) => `<label>${n}<output data-o="${k}">${params[k]}</output><input type="range" name="${k}" min="${a}" max="${b}" step="${s}" value="${params[k]}"></label>`).join("")
    + `<label class="row">Tint<input type="color" name="tint" value="${params.tint}"></label><button type="button" class="btn" data-copy>Copy settings</button>`;
  const opts = () => ({ ...params, tint: params.tintAmount > 0 ? params.tint : null });
  const stage = await makeStage(el, pref.renderer, paint(el, { cols: 21, rows: 13 }), { light: { edge: params.edge } });
  const lens = new GlassLens(stage, { ...opts(), at: [0.5, 0.4] });
  panel.addEventListener("input", (e) => {
    const k = e.target.name; if (!k) return;
    params[k] = e.target.type === "color" ? e.target.value : +e.target.value;
    panel.querySelector(`[data-o=${k}]`)?.replaceChildren(String(params[k]));
    if (k === "edge") stage.setLight({ edge: params.edge });
    lens.set(opts());
  });
  const b = panel.querySelector("[data-copy]");
  b.addEventListener("click", () => { const { edge, ...rest } = opts(); copyText(b, `new GlassLens(stage, ${JSON.stringify(rest, null, 2)});\nstage.setLight({ edge: ${edge} });`); });
}

function renderNotFound() {
  document.title = "Not found · Liquid Glass Builder";
  app.innerHTML = `<div class="notfound"><h1>Nothing here</h1><p class="muted">That page does not exist.</p><a class="btn primary" href="/docs" data-link>Go to the docs</a></div>`;
}

render(location.pathname);
