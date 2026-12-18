import { KIT } from "/vendor/liquid-glass-ui/content.js";
import { highlight, copyButton } from "/js/highlight.js";
import { renderMarkdown } from "/js/markdown.js";

// The components, their demos and the page sweep are Liquid Glass UI's own (MIT), loaded once.
const kitReady = import("/vendor/liquid-glass-ui/kit.js");

const app = document.getElementById("app");
const ORIGIN = location.origin;
const REPO = "https://github.com/saihardhikreddy/liquid-glass-builder";
const KIT_REPO = "https://github.com/bilalgursen/liquid-glass";
const REGISTRY = "https://liquidglass.onemorethink.dev/r";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** Inline Markdown of the kit's docs text: `code`, **bold** and [links](url). */
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => (u = u === "/docs/ai" ? "/docs/skill" : u, `<a href="${u}"${u.startsWith("/") ? " data-link" : ""}>${t}</a>`));
const ICON_CHECK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
const ICON_COPY = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
const ICON_LINK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';

/* ---------------- Content ---------------- */

const PAGE = Object.fromEntries(KIT.pages.map((p) => [p.slug, p]));
const COMPONENT_SLUGS = KIT.pages.filter((p) => p.group === "components").map((p) => p.slug);
const GUIDES = [["introduction", "Introduction"], ["installation", "Installation"], ["layout", "Building a screen"], ["three-d", "Glass in 3D"], ["studio", "Glass Studio"], ["skill", "The Claude skill"]];
const ORDER = [...GUIDES.map(([s]) => s), ...COMPONENT_SLUGS];
const titleOf = (slug) => PAGE[slug]?.title ?? GUIDES.find(([s]) => s === slug)?.[1] ?? slug;

/* ---------------- Theme ---------------- */

const pref = { get theme() { return document.documentElement.dataset.theme; } };
document.getElementById("theme").addEventListener("click", () => {
  const next = pref.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("lgb-theme", next);
});

/* ---------------- What the current page mounted ---------------- */

let cleanups = [];
function clearPage() { const c = cleanups; cleanups = []; c.forEach((f) => { try { f(); } catch {} }); }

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
  clearPage();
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
    const nav = PAGE[slug]?.group === "components" ? "components" : slug === "skill" || slug === "studio" ? slug : "docs";
    document.querySelector(`[data-nav=${nav}]`)?.setAttribute("aria-current", "page");
  } else { document.body.dataset.view = "docs"; renderNotFound(); }
  scrollTo(0, keepScroll ? y : 0);
}

/* ---------------- Home ---------------- */

/* The landing page's turn: the kit's sweepPage with the values the kit's own landing page uses. */
const LANDING_TURN = { from: "center", colors: null, tune: { edge: 30, tones: 0.15, linger: 0.3, sink: 1, beat: 380 } };

function renderHome() {
  document.title = "Liquid Glass Builder: liquid glass for the web, and the Claude skill that builds it";
  app.innerHTML = `
  <section class="hero" aria-labelledby="hero-title">
    <h1 id="hero-title" class="enter" style="--d:.4s">Liquid glass for the web.</h1>
    <p class="enter" style="--d:.6s;--y:12px">${COMPONENT_SLUGS.length} glass components you can press, drag and pull, live on this page, and a Claude skill that builds glass like it in any stack.</p>
    <div class="hero-slide enter" style="--d:.75s;--y:12px" id="hero-slide"></div>
  </section>

  <section class="home-sec" aria-labelledby="comp-h">
    <p class="set-line"><span>The set.</span> Every component is real HTML under one body of glass: open one to press it, then copy its code.</p>
    <ul class="name-line">
      ${COMPONENT_SLUGS.map((s) => `<li><a href="/docs/${s}" data-link>${esc(PAGE[s].title)}</a></li>`).join("")}
      <li><a href="/docs/${COMPONENT_SLUGS[0]}" data-link class="all">All components →</a></li>
    </ul>
  </section>

  <section class="home-sec" aria-labelledby="get-h">
    <div class="install-panel">
      <h2 id="get-h">Two ways in</h2>
      <p class="muted">Add the components to a React app with one command, or give Claude the skill and ask for glass in your own stack.</p>
      <div class="split">
        <div data-install></div>
        <div class="cta-col"><a class="btn primary" href="/docs/installation" data-link>Installation</a><a class="btn" href="/docs/studio" data-link>Open Glass Studio</a><a class="btn" href="/docs/skill" data-link>Get the Claude skill</a></div>
      </div>
    </div>
  </section>
  ${footer()}`;
  app.querySelector("[data-install]").replaceWith(codeBlock(`npx shadcn@latest add ${REGISTRY}/liquid-glass.json`, "terminal"));
  mountHero();
}

async function mountHero() {
  const host = document.getElementById("hero-slide");
  const kit = await kitReady;
  if (!host.isConnected) return;
  // A box of room around the slide: the page leans in around it, not around the track alone.
  const keep = document.createElement("div");
  keep.className = "hero-keep";
  keep.setAttribute("data-sweep-keep", "");
  host.append(keep);
  const openDocs = () => {
    const work = new Promise((r) => setTimeout(r, kit.SWEEP.gather));
    const pill = keep.querySelector('[role="slider"]');
    const go = () => navigate("/docs");
    if (pill && kit.sweepPage({ ...kit.sweepFrom(pill, LANDING_TURN.from), under: null, colors: LANDING_TURN.colors, tune: LANDING_TURN.tune, work, change: go })) return work;
    setTimeout(go, 520);
  };
  const el = kit.createElement(kit.GlassSlideToConfirm, { size: "xl", fill: false, pendingLabel: "Opening", successLabel: "Opening", onConfirm: openDocs }, "Slide to open the docs");
  cleanups.push(kit.mountElement(keep, el));
  requestAnimationFrame(() => {
    const pill = keep.querySelector('[role="slider"]');
    if (pill) cleanups.push(kit.pullPage(pill, LANDING_TURN.from));
  });
}

function footer() {
  return `<footer class="footer">
    <div class="foot-cols">
      <div><b>Docs</b>${GUIDES.map(([s, n]) => `<a href="/docs/${s}" data-link>${n}</a>`).join("")}</div>
      <div><b>Components</b>${COMPONENT_SLUGS.slice(0, 12).map((s) => `<a href="/docs/${s}" data-link>${esc(PAGE[s].title)}</a>`).join("")}</div>
      <div><b>Resources</b><a href="${REPO}">This site on GitHub</a><a href="${KIT_REPO}">Liquid Glass UI</a><a href="/skill/apple-liquid-glass-builder/SKILL.md">SKILL.md</a><a href="/skill/apple-liquid-glass-builder.zip">Skill (.zip)</a></div>
    </div>
    <p class="muted">The components, their demos and docs, and the page sweep are <a href="${KIT_REPO}">Liquid Glass UI</a> by Bilal Abdullah Gürşen (MIT), shown unchanged. The Claude skill and this site are MIT too. Not affiliated with Apple.</p>
  </footer>`;
}

/* ---------------- Docs ---------------- */

function sidebar(slug) {
  const link = (s, n, extra = "") => `<a href="/docs/${s}" data-link ${s === slug ? 'aria-current="page"' : ""}>${esc(n)}${extra}</a>`;
  return `<aside class="side" aria-label="Docs">
    <div class="side-scroll">
      <p class="side-h">Get started</p>
      ${GUIDES.map(([s, n]) => link(s, n)).join("")}
      <p class="side-h">Components</p>
      ${COMPONENT_SLUGS.map((s) => link(s, PAGE[s].title)).join("")}
      <p class="side-h">Resources</p>
      <a href="${KIT_REPO}">Liquid Glass UI</a>
      <a href="${REPO}">This site on GitHub</a>
      <a href="/skill/apple-liquid-glass-builder/SKILL.md">SKILL.md</a>
    </div>
  </aside>`;
}

function pager(slug) {
  const i = ORDER.indexOf(slug);
  const prev = ORDER[i - 1], next = ORDER[i + 1];
  return `<nav class="pager" aria-label="Pages">
    ${prev ? `<a href="/docs/${prev}" data-link><small>Previous</small>${esc(titleOf(prev))}</a>` : "<span></span>"}
    ${next ? `<a class="next" href="/docs/${next}" data-link><small>Next</small>${esc(titleOf(next))}</a>` : "<span></span>"}
  </nav>`;
}

function renderDocs(slug) {
  const known = PAGE[slug] || GUIDE_PAGES[slug];
  if (!known) return renderNotFound();
  document.title = `${titleOf(slug)} · Liquid Glass Builder`;
  app.innerHTML = `<div class="docs">${sidebar(slug)}<article class="doc" id="doc"></article></div>`;
  const doc = app.querySelector("#doc");
  if (GUIDE_PAGES[slug]) GUIDE_PAGES[slug](doc);
  else kitPage(doc, PAGE[slug]);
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

async function copyText(btn, text) {
  await navigator.clipboard.writeText(text).catch(() => {});
  const old = btn.innerHTML;
  btn.innerHTML = ICON_CHECK + "Copied";
  setTimeout(() => (btn.innerHTML = old), 1300);
}

/** A Preview / Code card with one of the kit's live demos in it. */
function demoCard(id, title) {
  const card = document.createElement("div");
  card.className = "preview";
  const source = KIT.sources[id] ?? "";
  card.innerHTML = `<div class="preview-head">
      <div class="ptabs" role="tablist"><button role="tab" aria-selected="true" data-t="preview">Preview</button><button role="tab" aria-selected="false" data-t="code">Code</button></div>
      <div class="preview-tools"><span class="file">${esc(id)}.tsx</span></div>
    </div>
    <div class="preview-body"><div class="kit-stage"></div></div>
    <div class="preview-code" hidden></div>`;
  const body = card.querySelector(".preview-body"), codeEl = card.querySelector(".preview-code");
  card.querySelectorAll(".ptabs button").forEach((b) => b.addEventListener("click", () => {
    card.querySelectorAll(".ptabs button").forEach((x) => x.setAttribute("aria-selected", x === b));
    const code = b.dataset.t === "code";
    body.hidden = code; codeEl.hidden = !code;
    if (code && !codeEl.firstChild) codeEl.append(codeBlock(source, id + ".tsx"));
  }));
  const wrap = document.createElement("div");
  wrap.append(card);
  if (title) wrap.insertAdjacentHTML("afterbegin", `<h3 class="demo-title">${inline(title)}</h3>`);
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const kit = await kitReady;
    if (!card.isConnected) return;
    try { cleanups.push(kit.mountDemo(card.querySelector(".kit-stage"), id)); }
    catch (err) { console.error(err); body.innerHTML = `<p class="demo-error">This preview failed: ${esc(err.message)}</p>`; }
  }, { rootMargin: "300px" });
  io.observe(card);
  cleanups.push(() => io.disconnect());
  return wrap;
}

/** A page of the kit's docs, from its own blocks. */
function kitPage(doc, p) {
  const comp = p.group === "components";
  doc.innerHTML = `
    <p class="eyebrow">${comp ? "Components" : "Get started"}</p>
    <h1>${esc(p.title)}</h1>
    <p class="lead">${inline(p.description)}</p>
    <div class="doc-actions">
      <button class="chip" type="button" data-copy-page>${ICON_COPY}Copy page</button>
      ${comp ? `<a class="chip" href="${KIT_REPO}/tree/main/src/components/liquid-glass">${ICON_LINK}Source</a>${p.name ? `<span class="chip ghost">${esc(p.name)}</span>` : ""}` : ""}
    </div>`;
  if (p.hero) doc.append(demoCard(p.hero));
  for (const b of p.blocks) {
    if (b.type === "h") doc.insertAdjacentHTML("beforeend", `<h2>${inline(b.text)}</h2>`);
    else if (b.type === "p") doc.insertAdjacentHTML("beforeend", `<p>${inline(b.text)}</p>`);
    else if (b.type === "note") doc.insertAdjacentHTML("beforeend", `<p class="note">${inline(b.text)}</p>`);
    else if (b.type === "list") doc.insertAdjacentHTML("beforeend", `<ul class="a11y">${b.items.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`);
    else if (b.type === "when") doc.insertAdjacentHTML("beforeend", `<div class="usefor"><div><h3>Use it for</h3><ul>${b.use.map((x) => `<li>${inline(x)}</li>`).join("")}</ul></div><div><h3>Not for</h3><ul>${b.avoid.map((x) => `<li>${inline(x)}</li>`).join("")}</ul></div></div>`);
    else if (b.type === "install") { doc.insertAdjacentHTML("beforeend", `<h2>Installation</h2>`); doc.append(codeBlock(`npx shadcn@latest add ${REGISTRY}/${b.item}.json`, "terminal")); }
    else if (b.type === "code") doc.append(codeBlock(b.code, b.title ?? "code"));
    else if (b.type === "demo") { if (b.id !== p.hero || b.title) doc.append(demoCard(b.id, b.title)); }
    else if (b.type === "props") doc.insertAdjacentHTML("beforeend", `<div class="table-wrap"><table class="props"><thead><tr><th>Prop</th><th>Type</th><th>Default</th></tr></thead><tbody>
      ${b.rows.map((r) => `<tr><td><code>${esc(r.name)}</code><p>${inline(r.description ?? "")}</p></td><td><code>${esc(r.type)}</code></td><td><code>${esc(r.default ?? "—")}</code></td></tr>`).join("")}</tbody></table></div>`);
    else if (b.type === "frameworks") doc.insertAdjacentHTML("beforeend", `<p class="muted">React today. Vue, Svelte, Solid and Angular are on the way.</p>`);
  }
  doc.querySelector("[data-copy-page]").addEventListener("click", (e) => copyText(e.currentTarget, pageMarkdown(p)));
}

function pageMarkdown(p) {
  const out = [`# ${p.title}`, "", p.description, ""];
  for (const b of p.blocks) {
    if (b.type === "h") out.push(`## ${b.text}`, "");
    else if (b.type === "p" || b.type === "note") out.push(b.text, "");
    else if (b.type === "list") out.push(...b.items.map((x) => "- " + x), "");
    else if (b.type === "when") out.push("Use it for:", ...b.use.map((x) => "- " + x), "", "Not for:", ...b.avoid.map((x) => "- " + x), "");
    else if (b.type === "install") out.push("```sh", `npx shadcn@latest add ${REGISTRY}/${b.item}.json`, "```", "");
    else if (b.type === "code") out.push("```tsx", b.code, "```", "");
    else if (b.type === "demo" && KIT.sources[b.id]) out.push(`### ${b.title ?? b.id}`, "", "```tsx", KIT.sources[b.id], "```", "");
    else if (b.type === "props") out.push("| Prop | Type | Default | |", "|---|---|---|---|", ...b.rows.map((r) => `| ${r.name} | ${r.type} | ${r.default ?? ""} | ${r.description ?? ""} |`), "");
  }
  return out.join("\n");
}

/* ---------------- Our own pages ---------------- */

let THREE = null;
const GUIDE_PAGES = {
  introduction(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>Introduction</h1>
      <p class="lead">Liquid Glass Builder shows liquid glass on the web two ways: the ${COMPONENT_SLUGS.length} components of <a href="${KIT_REPO}">Liquid Glass UI</a>, live on every page here exactly as their author built them, and <code>apple-liquid-glass-builder</code>, a Claude skill that installs the same glass in whatever stack you use.</p>
      <div data-hero></div>
      <h2>Two ways in</h2>
      <div class="tiers two">
        <div><b>The components</b><p>A React app with Tailwind CSS 4: add one component or all of them with the shadcn CLI and you own their code. See <a href="/docs/installation" data-link>Installation</a>.</p></div>
        <div><b>The Claude skill</b><p>Any other stack, or glass of your own: install the skill and ask Claude for a glass tab bar, a sweep after checkout, a frosted panel in a Three.js scene. See <a href="/docs/skill" data-link>The Claude skill</a>.</p></div>
      </div>
      <h2>What makes it glass</h2>
      <ol class="steps">
        <li><b>It bends what is behind it.</b> The rim refracts the page and a little colour splits at the edge; the middle stays clear.</li>
        <li><b>It moves like a liquid.</b> Every size and position rides a spring, and width and height use different ones, so it wobbles like a drop.</li>
        <li><b>It melts.</b> Glass that comes close grows a neck and joins into one body, then lets go.</li>
        <li><b>It takes the light.</b> A press lets light into the glass where it lands, and the pointer brightens what it is over.</li>
        <li><b>It stays out of the way.</b> Real HTML underneath, the render loop asleep when nothing moves, and nothing moves under reduced motion.</li>
      </ol>`;
    doc.querySelector("[data-hero]").replaceWith(demoCard("glass-button-clear"));
  },
  studio(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started <span class="new-tag">New</span></p>
      <h1>Glass Studio</h1>
      <p class="lead">Tune one piece of glass by hand and take it with you: as plain CSS for any stack, as vanilla WebGL2 with no React and no build step, or as a prompt for the Claude skill. Drag the glass, drop in your own image to see it bend, and copy a link that opens this exact glass.</p>
      <div data-studio></div>
      <h2>What each control does</h2>
      <ul class="a11y">
        <li><b>Refraction</b> is how far the rim pulls the backdrop inward. The middle stays clear.</li>
        <li><b>Frost</b> blurs what is behind. Keep it low and it still reads as glass.</li>
        <li><b>Colour fringe</b> splits red, green and blue a little at the edge, like a real lens.</li>
        <li><b>Magnify</b> enlarges the middle, the way a drop of water does.</li>
        <li><b>Your image</b> is drawn into the canvas in this tab and never leaves your browser.</li>
      </ul>`;
    const el = doc.querySelector("[data-studio]");
    import("/js/studio.js").then((m) => { if (el.isConnected) cleanups.push(m.mountStudio(el)); });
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
    if (!document.createElement("canvas").getContext("webgl2")) { el.textContent = "This needs WebGL2."; return; }
    Promise.all([import("/js/glass3d.js"), THREE ? THREE : import("three")]).then(([m, T]) => { THREE = T; if (el.isConnected) m.mountGlass3D(el, T); });
  },
  skill(doc) {
    doc.innerHTML = `
      <p class="eyebrow">Get started</p>
      <h1>The Claude skill</h1>
      <p class="lead"><code>apple-liquid-glass-builder</code> gives Claude the glass this site runs on: the components and engine of every preview here (as React source, and as one browser file for any other stack), the vanilla library behind Glass Studio and its tuned presets. Claude installs those files in your project instead of writing a shader, so what you get looks like this site.</p>
      <div class="doc-actions"><a class="btn primary" href="/skill/apple-liquid-glass-builder.zip" download>Download the skill (.zip)</a><a class="btn" href="/skill/apple-liquid-glass-builder/SKILL.md">View SKILL.md</a><button class="btn" type="button" data-copy>Copy SKILL.md</button></div>
      <h2>Install</h2>
      <div class="tiers two">
        <div><b>Claude apps</b><p>Download the zip, open Settings, find Skills (under Capabilities), upload it and turn it on.</p></div>
        <div><b>Claude Code</b><p>Unzip the whole folder into <code>~/.claude/skills/</code> (or <code>.claude/skills/</code> inside a project). SKILL.md alone is not enough: the glass lives in its <code>assets/</code> folder.</p></div>
      </div>
      <div data-cmd></div>
      <h2>Things to ask</h2>
      <ul class="prompts">
        <li>"Add a liquid glass tab bar to my React app, with a lens that slides between tabs."</li>
        <li>"Make the hero button real WebGL glass, with a CSS fallback."</li>
        <li>"When checkout succeeds, sweep the page from the Pay button to the receipt."</li>
        <li>"Give my Three.js product viewer a frosted glass control panel."</li>
        <li>"Turn these notification cards into draggable glass that wobbles."</li>
        <li>"Add a glass select and a slide-to-pay to my Vue checkout page."</li>
      </ul>
      <h2>SKILL.md</h2>
      <article class="md" id="skill-md">Loading…</article>`;
    const url = ORIGIN + "/skill/apple-liquid-glass-builder/SKILL.md";
    const cmd = `mkdir -p ~/.claude/skills && cd ~/.claude/skills\ncurl -fsSLO ${ORIGIN}/skill/apple-liquid-glass-builder.zip\nrm -rf apple-liquid-glass-builder && unzip -q apple-liquid-glass-builder.zip && rm apple-liquid-glass-builder.zip`;
    doc.querySelector("[data-cmd]").replaceWith(codeBlock(cmd, "terminal"));
    let raw = "";
    fetch(url).then((r) => r.text()).then((t) => { raw = t; const el = doc.querySelector("#skill-md"); if (el) el.innerHTML = renderMarkdown(t); });
    const b = doc.querySelector("[data-copy]");
    b.addEventListener("click", () => copyText(b, raw));
  },
};

function renderNotFound() {
  document.title = "Not found · Liquid Glass Builder";
  app.innerHTML = `<div class="notfound"><h1>Nothing here</h1><p class="muted">That page does not exist.</p><a class="btn primary" href="/docs" data-link>Go to the docs</a></div>`;
}

render(location.pathname);
