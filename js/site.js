import { createStage, GlassLens, GlassButton, GLASS_FRAG, supportsWebGL2 } from "../lib/liquid-glass.js";
import { backdrop } from "./backdrops.js";
import { DEMOS, buildDemo } from "./demos.js";
import { highlight, copyButton } from "./highlight.js";
import "./nav.js";

let THREE = null;
async function loadThree() {
  THREE ??= await import("three");
  return THREE;
}
async function stageFor(el, renderer, background, extra = {}) {
  const opts = { renderer, background, ...extra };
  if (renderer === "three") opts.THREE = await loadThree();
  return createStage(el, opts);
}

/* ---------------- Hero + playground ---------------- */

const heroEl = document.getElementById("hero-stage");
const params = { refraction: 34, frost: 1.5, chroma: 2.5, magnify: 0.12, tintAmount: 0, tint: "#7c5cff", edge: 22, width: 300, height: 150, radius: 75 };
let hero, lens;
if (heroEl.clientWidth < 640) Object.assign(params, { width: 230, height: 116, radius: 58 });

function heroBackground() {
  const w = heroEl.clientWidth, narrow = w < 640, panel = w > 860 ? 290 : 0;
  return backdrop("aurora", {
    headlineX: (w - panel) / 2,
    headlineWidth: w - panel,
    headline: narrow ? ["Glass that", "bends", "light."] : ["Glass that", "bends light."],
    headlineY: narrow ? 0.38 : 0.4,
    kicker: w > 860 ? "Drag the lens. Tune it on the right." : "Drag the lens. Tune it below.",
    seed: 7,
  });
}

async function mountHero(renderer) {
  const pos = lens ? [lens.x.x / hero.width, lens.y.x / hero.height] : [heroEl.clientWidth > 860 ? 0.4 : 0.5, 0.36];
  hero?.destroy();
  hero = await stageFor(heroEl, renderer, heroBackground(), { light: { edge: params.edge } });
  hero.ui.classList.add("hero-ui");
  lens = new GlassLens(hero, { ...lensOpts(), at: pos });
  const ctas = document.createElement("div");
  ctas.className = "hero-ctas";
  hero.ui.appendChild(ctas);
  new GlassButton(hero, { parent: ctas, label: "Explore components", tint: "#0a84ff", tintAmount: 0.6,
    onClick: () => document.getElementById("components").scrollIntoView({ behavior: "smooth" }) });
  new GlassButton(hero, { parent: ctas, label: "Get the skill", tint: "#14121f", tintAmount: 0.35, onClick: () => (location.href = "skill.html") });
  document.getElementById("hero-renderer-label").textContent = { webgl2: "WebGL2", three: "Three.js", css: "CSS" }[hero.renderer];
}

function lensOpts() {
  const { refraction, frost, chroma, magnify, tintAmount, tint, width, height, radius } = params;
  return { refraction, frost, chroma, magnify, tint: tintAmount > 0 ? tint : null, tintAmount, width, height, radius };
}

let lastWidth = 0;
new ResizeObserver(() => {
  if (!hero || Math.abs(heroEl.clientWidth - lastWidth) < 2) return;
  lastWidth = heroEl.clientWidth;
  hero.setBackground(heroBackground());
}).observe(heroEl);

const panel = document.getElementById("tune");
for (const input of panel.querySelectorAll("input[name]")) {
  const out = panel.querySelector(`output[for=${input.id}]`);
  const show = () => out && (out.textContent = input.type === "color" ? input.value : (+input.value).toString());
  input.value = params[input.name];
  show();
  input.addEventListener("input", () => {
    params[input.name] = input.type === "color" ? input.value : +input.value;
    show();
    if (input.name === "edge") hero.setLight({ edge: params.edge });
    if (input.name === "radius") params.radius = Math.min(params.radius, params.height / 2);
    lens.set(lensOpts());
  });
}
panel.querySelectorAll("[data-renderer]").forEach((b) =>
  b.addEventListener("click", async () => {
    panel.querySelectorAll("[data-renderer]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    await mountHero(b.dataset.renderer);
  })
);
copyButton(document.getElementById("copy-params"), () =>
  `new GlassLens(stage, ${JSON.stringify(lensOpts(), null, 2)});\nstage.setLight({ edge: ${params.edge} });`);

if (!supportsWebGL2()) {
  panel.querySelectorAll("[data-renderer=webgl2],[data-renderer=three]").forEach((b) => (b.disabled = true));
  panel.querySelector("[data-renderer=css]").setAttribute("aria-pressed", "true");
}
await mountHero(supportsWebGL2() ? "webgl2" : "css");

/* ---------------- Component gallery ---------------- */

const gallery = document.getElementById("gallery");
const RENDERERS = [["css", "CSS"], ["webgl2", "WebGL2"], ["three", "Three.js"]];

for (const demo of DEMOS) {
  const art = document.createElement("article");
  art.className = "demo";
  art.id = demo.id;
  art.innerHTML = `
    <header class="demo-head">
      <div>
        <h3>${demo.title}</h3>
        <p>${demo.blurb}</p>
      </div>
      <div class="seg" role="group" aria-label="${demo.title} renderer">
        ${RENDERERS.map(([k, n]) => `<button type="button" data-r="${k}" aria-pressed="${k === "webgl2"}">${n}</button>`).join("")}
      </div>
    </header>
    <div class="demo-stage"></div>
    <div class="code">
      <div class="code-head">
        <div class="code-tabs" role="tablist">
          <button role="tab" data-k="lib" aria-selected="true">With the library</button>
          ${demo.css ? `<button role="tab" data-k="css" aria-selected="false">Plain CSS, no JS</button>` : ""}
        </div>
        <button class="copy" type="button">Copy</button>
      </div>
      <pre><code></code></pre>
    </div>`;
  gallery.appendChild(art);

  const holder = art.querySelector(".demo-stage");
  const code = art.querySelector("code");
  let renderer = supportsWebGL2() ? "webgl2" : "css";
  let kind = "lib";
  let stage = null;
  let token = 0;
  const text = () => (kind === "css" ? demo.css : demo.code(renderer));
  const showCode = () => (code.innerHTML = highlight(text()));

  async function mount() {
    const my = ++token;
    stage?.destroy();
    stage = null;
    holder.replaceChildren();
    const el = document.createElement("div");
    el.className = "demo-canvas";
    holder.appendChild(el);
    const s = await stageFor(el, renderer, backdrop(demo.theme));
    if (my !== token) return s.destroy();
    stage = s;
    buildDemo(demo, stage, { article: art });
    showCode();
  }

  art.querySelectorAll(".seg button").forEach((b) => {
    if (!supportsWebGL2() && b.dataset.r !== "css") b.disabled = true;
    b.setAttribute("aria-pressed", b.dataset.r === renderer);
    b.addEventListener("click", () => {
      renderer = b.dataset.r;
      art.querySelectorAll(".seg button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      mount();
    });
  });
  art.querySelectorAll(".code-tabs button").forEach((b) =>
    b.addEventListener("click", () => {
      kind = b.dataset.k;
      art.querySelectorAll(".code-tabs button").forEach((x) => x.setAttribute("aria-selected", x === b));
      showCode();
    })
  );
  copyButton(art.querySelector(".copy"), text);

  // Build each stage only when it comes near the viewport.
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { io.disconnect(); mount(); }
  }, { rootMargin: "300px" });
  io.observe(art);
  showCode();
}

/* ---------------- Shader source ---------------- */

const shaderCode = document.getElementById("shader-code");
shaderCode.innerHTML = highlight(GLASS_FRAG.trim());
copyButton(document.getElementById("copy-shader"), () => GLASS_FRAG.trim());

const springSrc = document.getElementById("spring-code");
copyButton(document.getElementById("copy-spring"), () => springSrc.textContent);
springSrc.innerHTML = highlight(springSrc.textContent);

/* ---------------- 3D glass (Three.js) ---------------- */

const threeEl = document.getElementById("three-stage");
const io3 = new IntersectionObserver(async ([e]) => {
  if (!e.isIntersecting) return;
  io3.disconnect();
  if (!supportsWebGL2()) {
    threeEl.classList.add("no-webgl");
    threeEl.textContent = "This needs WebGL2.";
    return;
  }
  const { mountGlass3D } = await import("./glass3d.js");
  mountGlass3D(threeEl, await loadThree());
}, { rootMargin: "200px" });
io3.observe(threeEl);
const code3d = document.getElementById("code-3d");
code3d.innerHTML = highlight(code3d.textContent);
copyButton(document.getElementById("copy-3d"), () => code3d.textContent);
