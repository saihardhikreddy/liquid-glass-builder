/*!
 * Liquid Glass Builder, v1.0.0
 * Original liquid glass components for the web, rendered with CSS, raw WebGL2 or Three.js.
 * MIT License. https://github.com/saihardhikreddy/liquid-glass-builder
 *
 *   import { createStage, GlassButton } from "./liquid-glass.js";
 *   const stage = createStage(el, { renderer: "webgl2", background: "photo.jpg" });
 *   new GlassButton(stage, { label: "Continue", tint: "#0a84ff" });
 */

export const VERSION = "1.0.0";
export const MAX_SHAPES = 8;

/* ------------------------------------------------------------------ *
 * Motion: a damped spring, sub-stepped for stability.
 * ------------------------------------------------------------------ */

let reducedMotion =
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
if (typeof matchMedia === "function") {
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", (e) => {
    reducedMotion = e.matches;
  });
}

export const SPRINGS = {
  press: [16, 0.6],
  hoverWidth: [17, 0.42],
  hoverHeight: [12, 0.35],
  dropletOut: [5, 0.72],
  dropletIn: [13, 0.7],
  lens: [14, 0.65],
  drag: [18, 0.55],
};

export class Spring {
  constructor(x = 0, [w, z] = SPRINGS.lens) {
    this.x = x;
    this.v = 0;
    this.t = x;
    this.w = w;
    this.z = z;
  }
  to(t, preset) {
    this.t = t;
    if (preset) [this.w, this.z] = preset;
    return this;
  }
  snap(x) {
    this.x = this.t = x;
    this.v = 0;
    return this;
  }
  step(dt) {
    if (reducedMotion) {
      this.x = this.t;
      this.v = 0;
      return this.x;
    }
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -2 * this.z * this.w * this.v - this.w * this.w * (this.x - this.t);
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get idle() {
    const scale = Math.max(1, Math.abs(this.t));
    return Math.abs(this.x - this.t) < 1e-3 * scale && Math.abs(this.v) < 1e-2 * scale;
  }
}

/* ------------------------------------------------------------------ *
 * The glass fragment shader (GLSL ES 3.00, no #version line so that
 * Three.js RawShaderMaterial can prepend its own).
 * Shapes are rounded boxes; shapes that share a group merge with a
 * polynomial smooth minimum, groups are layered in order.
 * ------------------------------------------------------------------ */

export const GLASS_VERT = /* glsl */ `
precision highp float;
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const GLASS_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D uBg;   // what sits behind the glass, stage-sized
uniform vec2  uRes;      // stage size in CSS px
uniform vec2  uPx;       // canvas size in device px
uniform int   uCount;    // number of shapes
uniform int   uGroups;   // number of layers
uniform vec4  uRect[8];  // centre.xy, half size.zw (CSS px)
uniform vec4  uShape[8]; // corner radius, group index, -, -
uniform vec4  uTint[8];  // tint rgb, tint amount
uniform vec4  uMat[8];   // refraction px, frost px, chroma, magnify
uniform float uMerge[8]; // smooth-min k per group (0 = hard union)
uniform vec3  uLight;    // rim strength, shadow strength, rim width px

out vec4 fragColor;

float sdRoundBox(vec2 p, vec2 b, vec4 r) {
  r.xy = (p.x > 0.0) ? r.xy : r.zw;
  r.x  = (p.y > 0.0) ? r.x  : r.y;
  vec2 q = abs(p) - b + r.x;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r.x;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float shapeDist(vec2 p, int i) {
  vec4 R = uRect[i];
  float r = min(uShape[i].x, min(R.z, R.w));
  return sdRoundBox(p - R.xy, R.zw, vec4(r));
}

// Distance to one layer.
float layerDist(vec2 p, int g) {
  float d = 1e5;
  float k = uMerge[g];
  for (int i = 0; i < 8; i++) {
    if (i >= uCount) break;
    if (int(uShape[i].y + 0.5) != g) continue;
    float di = shapeDist(p, i);
    d = k > 0.0 ? smin(d, di, k) : min(d, di);
  }
  return d;
}

struct Layer { float d; vec2 c; vec4 tint; vec4 mat; float halfSize; };

// Distance plus material, blended between merged shapes.
Layer layerAt(vec2 p, int g) {
  Layer L; L.d = 1e5; L.c = vec2(0.0); L.tint = vec4(0.0); L.mat = vec4(0.0); L.halfSize = 0.0;
  float k = uMerge[g];
  float wsum = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uCount) break;
    if (int(uShape[i].y + 0.5) != g) continue;
    float di = shapeDist(p, i);
    L.d = k > 0.0 ? smin(L.d, di, k) : min(L.d, di);
    float w = exp(-max(di, 0.0) / max(k * 0.5, 2.0)) + 1e-4;
    wsum += w;
    L.c += uRect[i].xy * w;
    L.tint += uTint[i] * w;
    L.mat += uMat[i] * w;
    L.halfSize += min(uRect[i].z, uRect[i].w) * w;
  }
  L.c /= wsum; L.tint /= wsum; L.mat /= wsum; L.halfSize /= wsum;
  return L;
}

vec3 bgAt(vec2 p) { return texture(uBg, clamp(p / uRes, 0.0, 1.0)).rgb; }

// Frost: 16 taps on a golden-angle spiral.
vec3 frost(vec2 p, float r) {
  if (r < 0.5) return bgAt(p);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float fi = float(i) + 0.5;
    float a = fi * 2.39996;
    float rr = sqrt(fi / 16.0) * r;
    acc += bgAt(p + vec2(cos(a), sin(a)) * rr);
  }
  return acc / 16.0;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uRes / uPx);
  vec3 col = bgAt(p);

  for (int g = 0; g < 8; g++) {
    if (g >= uGroups) break;

    // Soft shadow, offset down, drawn under the layer.
    float ds = layerDist(p - vec2(0.0, 6.0), g);
    col *= 1.0 - uLight.y * (1.0 - smoothstep(-10.0, 24.0, ds));

    Layer L = layerAt(p, g);
    if (L.d > 1.0) continue;

    // Outward normal from the SDF gradient.
    vec2 grad = vec2(
      layerDist(p + vec2(1.0, 0.0), g) - layerDist(p - vec2(1.0, 0.0), g),
      layerDist(p + vec2(0.0, 1.0), g) - layerDist(p - vec2(0.0, 1.0), g));
    vec2 n = grad / max(length(grad), 1e-5);

    // Edge factor: 0 deep inside, 1 at the rim.
    float rimW = max(min(uLight.z, L.halfSize * 0.9), 1.0);
    float e = clamp(1.0 + L.d / rimW, 0.0, 1.0);
    float bend = pow(e, 2.6);

    // Refraction: pull samples inward at the rim, magnify the centre.
    vec2 off = -n * L.mat.x * bend;
    vec2 q = L.c + (p + off - L.c) / (1.0 + L.mat.w);

    vec3 glass;
    if (L.mat.z > 0.0 && e > 0.25) {
      float ch = L.mat.z;
      glass.r = frost(q, L.mat.y).r;
      glass.g = frost(q + off * 0.015 * ch, L.mat.y).g;
      glass.b = frost(q + off * 0.030 * ch, L.mat.y).b;
    } else {
      glass = frost(q, L.mat.y);
    }

    // Tint, lift, rim light, Fresnel, hairline.
    glass = mix(glass, L.tint.rgb, L.tint.a);
    glass = glass * 1.02 + 0.03;
    vec2 Ld = normalize(vec2(-0.55, -0.85));
    float facing = max(dot(n, Ld), 0.0);
    float back = max(dot(n, -Ld), 0.0);
    float rim = smoothstep(0.78, 1.0, e);
    glass += uLight.x * rim * (0.2 + 0.8 * facing + 0.35 * back) * 0.5;
    glass += uLight.x * pow(e, 5.0) * 0.08;
    glass += uLight.x * 0.2 * (1.0 - smoothstep(0.0, 1.6, -L.d)) * (0.35 + facing);

    float a = 1.0 - smoothstep(-0.75, 0.75, L.d);
    col = mix(col, clamp(glass, 0.0, 1.0), a);
  }

  fragColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

const colorCache = new Map();
let colorCtx;
export function parseColor(c) {
  if (Array.isArray(c)) return c;
  if (!c) return [1, 1, 1];
  if (colorCache.has(c)) return colorCache.get(c);
  colorCtx ??= document.createElement("canvas").getContext("2d");
  colorCtx.fillStyle = "#000";
  colorCtx.fillStyle = c;
  colorCtx.fillRect(0, 0, 1, 1);
  const d = colorCtx.getImageData(0, 0, 1, 1).data;
  const rgb = [d[0] / 255, d[1] / 255, d[2] / 255];
  colorCache.set(c, rgb);
  return rgb;
}

/** Layout rect of an element relative to the stage UI layer, ignoring transforms. */
export function layoutRect(el, ui) {
  let x = 0, y = 0, n = el;
  while (n && n !== ui) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent;
  }
  if (!n) return { x: 0, y: 0, w: 0, h: 0 };
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export const SHAPE_DEFAULTS = {
  radius: 999,
  tint: null,
  tintAmount: 0,
  refraction: 22,
  frost: 3,
  chroma: 1.5,
  magnify: 0.06,
  group: null,
  merge: 0,
};

const MATERIAL_KEYS = ["radius", "tint", "tintAmount", "refraction", "frost", "chroma", "magnify"];
function material(o, extra) {
  const m = {};
  for (const k of MATERIAL_KEYS) if (o[k] !== undefined) m[k] = o[k];
  if (o.tint && o.tintAmount === undefined) m.tintAmount = 0.5;
  return Object.assign(m, extra);
}

function normalizeShapes(list) {
  const shapes = list.slice(0, MAX_SHAPES).map((s, i) => ({ ...SHAPE_DEFAULTS, ...s, _i: i }));
  const groups = [];
  const index = new Map();
  for (const s of shapes) {
    const key = s.group ?? `__${s._i}`;
    if (!index.has(key)) {
      index.set(key, groups.length);
      groups.push({ merge: 0 });
    }
    s._g = index.get(key);
    groups[s._g].merge = Math.max(groups[s._g].merge, s.merge || 0);
  }
  return { shapes, groups };
}

/** Packs shapes into the uniform arrays used by both GPU backends. */
export function packUniforms(list) {
  const { shapes, groups } = normalizeShapes(list);
  const rect = new Float32Array(32), shape = new Float32Array(32);
  const tint = new Float32Array(32), mat = new Float32Array(32), merge = new Float32Array(8);
  shapes.forEach((s, i) => {
    const o = i * 4;
    rect.set([s.x, s.y, Math.max(s.w, 0) / 2, Math.max(s.h, 0) / 2], o);
    shape.set([s.radius, s._g, 0, 0], o);
    const c = parseColor(s.tint);
    tint.set([c[0], c[1], c[2], s.tint ? s.tintAmount : 0], o);
    mat.set([s.refraction, s.frost, s.chroma, s.magnify], o);
  });
  groups.forEach((g, i) => (merge[i] = g.merge));
  return { count: shapes.length, groups: groups.length, rect, shape, tint, mat, merge };
}

/* ------------------------------------------------------------------ *
 * Base styles, injected once.
 * ------------------------------------------------------------------ */

const STYLE = `
.lg-stage{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y}
.lg-stage>.lg-bg,.lg-stage>.lg-gl,.lg-stage>.lg-css,.lg-stage>.lg-ui{position:absolute;inset:0;width:100%;height:100%}
.lg-stage>.lg-bg{z-index:0}.lg-stage>.lg-gl{z-index:1;display:block}.lg-stage>.lg-css{z-index:2;pointer-events:none}
.lg-stage>.lg-ui{z-index:3}
.lg-glass{position:absolute;left:0;top:0;border-radius:999px;background:rgba(255,255,255,.12);
  backdrop-filter:blur(6px) saturate(180%);-webkit-backdrop-filter:blur(6px) saturate(180%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(0,0,0,.08),0 8px 24px rgba(0,0,0,.18);will-change:transform}
.lg-glass::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;
  background:linear-gradient(135deg,rgba(255,255,255,.75),rgba(255,255,255,0) 40%,rgba(255,255,255,.28));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.lg-goo{position:absolute;inset:0;filter:url(#lg-goo);opacity:.82}
.lg-goo>.lg-glass{backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none}
.lg-goo>.lg-glass::before{display:none}
.lg-ui button{font:inherit}
.lg-btn{appearance:none;border:0;background:transparent;color:#fff;padding:0 22px;height:48px;border-radius:999px;
  font-weight:600;font-size:15px;letter-spacing:.01em;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,.25);
  display:inline-flex;align-items:center;gap:8px;justify-content:center;transform-origin:center}
.lg-btn:focus-visible,.lg-tab:focus-visible,.lg-card:focus-visible{outline:2px solid #fff;outline-offset:3px}
.lg-tabs{display:inline-flex;padding:5px;gap:0;border-radius:999px;position:relative}
.lg-tab{appearance:none;border:0;background:transparent;color:rgba(255,255,255,.82);height:40px;padding:0 18px;
  border-radius:999px;font-weight:600;font-size:14px;cursor:pointer;position:relative;z-index:1;
  text-shadow:0 1px 2px rgba(0,0,0,.3);transition:color .2s}
.lg-tab[aria-selected=true]{color:#fff}
.lg-card{position:relative;color:#fff;padding:22px;border-radius:28px;cursor:grab;user-select:none;touch-action:none;
  text-shadow:0 1px 2px rgba(0,0,0,.25)}
.lg-card.dragging{cursor:grabbing}
.lg-slider{position:relative;height:44px;width:280px}
.lg-slider input,.lg-toggle input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.lg-toggle{position:relative;display:inline-block;width:64px;height:30px}
.lg-drops{position:absolute;inset:0;cursor:pointer}
.lg-lens{position:absolute;cursor:grab;touch-action:none}
.lg-lens.dragging{cursor:grabbing}
@media (prefers-reduced-motion:reduce){.lg-tab{transition:none}}
`;

let svgDefs;
function ensureGlobals() {
  if (typeof document === "undefined") return;
  if (!document.getElementById("lg-style")) {
    const s = document.createElement("style");
    s.id = "lg-style";
    s.textContent = STYLE;
    document.head.prepend(s);
  }
  if (!svgDefs) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.innerHTML = `<defs><filter id="lg-goo" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b"/>
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"/>
    </filter></defs>`;
    document.body.appendChild(svg);
    svgDefs = svg.firstChild;
  }
}

/* ------------------------------------------------------------------ *
 * Backends
 * ------------------------------------------------------------------ */

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}

/** Tier 3: raw WebGL2, one full-screen triangle. */
class WebGL2Backend {
  constructor(stage) {
    this.stage = stage;
    const canvas = (this.canvas = document.createElement("canvas"));
    canvas.className = "lg-gl";
    canvas.setAttribute("aria-hidden", "true");
    const gl = (this.gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false }));
    if (!gl) throw new Error("WebGL2 unavailable");
    const prog = (this.prog = gl.createProgram());
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, "#version 300 es\n" + GLASS_VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, "#version 300 es\n" + GLASS_FRAG));
    gl.bindAttribLocation(prog, 0, "position");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.u = {};
    for (const n of ["uBg", "uRes", "uPx", "uCount", "uGroups", "uRect", "uShape", "uTint", "uMat", "uMerge", "uLight"])
      this.u[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(this.u.uBg, 0);
  }
  mount(el) { el.appendChild(this.canvas); }
  resize(w, h, dpr) {
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
  }
  background(src) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  draw(shapes, light, w, h) {
    const gl = this.gl, u = this.u, P = packUniforms(shapes);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform2f(u.uPx, this.canvas.width, this.canvas.height);
    gl.uniform1i(u.uCount, P.count);
    gl.uniform1i(u.uGroups, P.groups);
    gl.uniform4fv(u.uRect, P.rect);
    gl.uniform4fv(u.uShape, P.shape);
    gl.uniform4fv(u.uTint, P.tint);
    gl.uniform4fv(u.uMat, P.mat);
    gl.uniform1fv(u.uMerge, P.merge);
    gl.uniform3f(u.uLight, light.rim, light.shadow, light.edge);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  destroy() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas.remove();
  }
}

/** Tier 3 via Three.js: the same shader on a RawShaderMaterial plane. */
class ThreeBackend {
  constructor(stage, THREE) {
    if (!THREE) throw new Error('renderer "three" needs { THREE } in the stage options');
    this.THREE = THREE;
    const canvas = (this.canvas = document.createElement("canvas"));
    canvas.className = "lg-gl";
    canvas.setAttribute("aria-hidden", "true");
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.texture = new THREE.CanvasTexture(stage.bgCanvas);
    this.texture.flipY = false;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    const z4 = () => new Float32Array(32);
    this.uniforms = {
      uBg: { value: this.texture }, uRes: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() },
      uCount: { value: 0 }, uGroups: { value: 0 }, uRect: { value: z4() }, uShape: { value: z4() },
      uTint: { value: z4() }, uMat: { value: z4() }, uMerge: { value: new Float32Array(8) },
      uLight: { value: new THREE.Vector3() },
    };
    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG,
      uniforms: this.uniforms, depthTest: false, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }
  mount(el) { el.appendChild(this.canvas); }
  resize(w, h, dpr) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
  }
  background() { this.texture.needsUpdate = true; }
  draw(shapes, light, w, h) {
    const U = this.uniforms, P = packUniforms(shapes);
    const size = this.renderer.getDrawingBufferSize(new this.THREE.Vector2());
    U.uRes.value.set(w, h);
    U.uPx.value.copy(size);
    U.uCount.value = P.count;
    U.uGroups.value = P.groups;
    U.uRect.value = P.rect; U.uShape.value = P.shape; U.uTint.value = P.tint; U.uMat.value = P.mat;
    U.uMerge.value = P.merge;
    U.uLight.value.set(light.rim, light.shadow, light.edge);
    this.renderer.render(this.scene, this.camera);
  }
  destroy() {
    this.material.dispose(); this.mesh.geometry.dispose(); this.texture.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss?.();
    this.canvas.remove();
  }
}

/** Tier 1 (+ Tier 2 in Chromium): DOM elements with backdrop-filter. */
class CssBackend {
  constructor(stage) {
    this.stage = stage;
    this.layer = document.createElement("div");
    this.layer.className = "lg-css";
    this.layer.setAttribute("aria-hidden", "true");
    this.pool = [];
    this.goo = new Map();
    this.svgRefraction = stage.opts.svgRefraction === "auto" ? supportsSvgBackdrop() : !!stage.opts.svgRefraction;
  }
  mount(el) { el.appendChild(this.layer); }
  resize() {}
  background() {}
  draw(list) {
    const { shapes, groups } = normalizeShapes(list);
    let used = 0;
    const usedGoo = new Set();
    for (const s of shapes) {
      const merged = groups[s._g].merge > 0;
      let parent = this.layer;
      if (merged) {
        if (!this.goo.has(s._g)) {
          const g = document.createElement("div");
          g.className = "lg-goo";
          this.goo.set(s._g, g);
        }
        parent = this.goo.get(s._g);
        usedGoo.add(s._g);
        if (parent.parentNode !== this.layer) this.layer.appendChild(parent);
      }
      let el = this.pool[used];
      if (!el) {
        el = this.pool[used] = document.createElement("div");
        el.className = "lg-glass";
      }
      if (el.parentNode !== parent) parent.appendChild(el);
      used++;
      const w = Math.max(0, s.w), h = Math.max(0, s.h);
      const r = Math.min(s.radius, w / 2, h / 2);
      el.style.width = w + "px";
      el.style.height = h + "px";
      el.style.transform = `translate(${s.x - w / 2}px, ${s.y - h / 2}px)`;
      el.style.borderRadius = r + "px";
      const c = parseColor(s.tint).map((v) => Math.round(v * 255)).join(",");
      if (merged) {
        el.style.background = s.tint ? `rgb(${c})` : "rgba(255,255,255,.9)";
        el.style.backdropFilter = el.style.webkitBackdropFilter = "";
      } else {
        const a = s.tint ? Math.min(0.85, s.tintAmount * 0.95) : 0;
        el.style.background = a
          ? `linear-gradient(rgba(${c},${a}),rgba(${c},${a})),rgba(255,255,255,.08)`
          : "rgba(255,255,255,.12)";
        const blur = `blur(${Math.max(2, s.frost * 2).toFixed(1)}px) saturate(180%)`;
        const ref = this.svgRefraction && s.refraction > 0 ? refractionFilter(w, h, r, s.refraction) + " " : "";
        el.style.backdropFilter = el.style.webkitBackdropFilter = ref + blur;
      }
    }
    for (let i = used; i < this.pool.length; i++) this.pool[i].remove();
    for (const [k, g] of this.goo) if (!usedGoo.has(k)) g.remove();
  }
  destroy() { this.layer.remove(); }
}

function supportsSvgBackdrop() {
  const brands = navigator.userAgentData?.brands || [];
  return brands.some((b) => /Chrom/i.test(b.brand)) && CSS.supports("backdrop-filter", "url(#x)");
}

/* Tier 2: an SVG displacement map generated for each (quantised) size. */
const refractionCache = new Map();
function refractionFilter(w, h, r, strength) {
  const q = (v) => Math.max(4, Math.round(v / 4) * 4);
  const W = q(w), H = q(h), R = Math.min(Math.round(r), W / 2, H / 2), S = Math.round(strength * 2);
  const id = `lg-rf-${W}-${H}-${R}-${S}`;
  if (!refractionCache.has(id)) {
    if (refractionCache.size > 48) {
      const [oldId] = refractionCache.keys();
      document.getElementById(oldId)?.remove();
      refractionCache.delete(oldId);
    }
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const img = ctx.createImageData(W, H);
    const rim = Math.max(4, Math.min(22, Math.min(W, H) * 0.35));
    const bx = W / 2 - R, by = H / 2 - R;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const px = x + 0.5 - W / 2, py = y + 0.5 - H / 2;
        const qx = Math.abs(px) - bx, qy = Math.abs(py) - by;
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
        const outside = Math.hypot(ox, oy);
        const d = Math.min(Math.max(qx, qy), 0) + outside - R;
        let nx, ny;
        if (outside > 0) { nx = ox / outside; ny = oy / outside; }
        else if (qx > qy) { nx = 1; ny = 0; } else { nx = 0; ny = 1; }
        nx *= Math.sign(px) || 1; ny *= Math.sign(py) || 1;
        const e = Math.min(1, Math.max(0, 1 + d / rim));
        const b = Math.pow(e, 2.6);
        const i = (y * W + x) * 4;
        img.data[i] = 128 - nx * b * 127;
        img.data[i + 1] = 128 - ny * b * 127;
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const f = document.createElementNS("http://www.w3.org/2000/svg", "filter");
    f.id = id;
    f.setAttribute("color-interpolation-filters", "sRGB");
    f.setAttribute("filterUnits", "userSpaceOnUse");
    f.setAttribute("primitiveUnits", "userSpaceOnUse");
    for (const [k, v] of [["x", 0], ["y", 0], ["width", W], ["height", H]]) f.setAttribute(k, v);
    f.innerHTML = `<feImage href="${cv.toDataURL()}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${S}" xChannelSelector="R" yChannelSelector="G"/>`;
    svgDefs.appendChild(f);
    refractionCache.set(id, true);
  }
  return `url(#${id})`;
}

/* ------------------------------------------------------------------ *
 * Stage: owns the background, the renderer, the loop and components.
 * ------------------------------------------------------------------ */

let webgl2Support;
export function supportsWebGL2() {
  if (webgl2Support === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      webgl2Support = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl2Support = false;
    }
  }
  return webgl2Support;
}

export function createStage(el, opts) {
  return new GlassStage(el, opts);
}

export class GlassStage {
  /**
   * @param {HTMLElement} el
   * @param {{renderer?: 'webgl2'|'three'|'css', THREE?: any, background?: string|HTMLImageElement|HTMLCanvasElement|HTMLVideoElement|((ctx:CanvasRenderingContext2D,w:number,h:number)=>void),
   *   light?: {rim?:number, shadow?:number, edge?:number}, maxDpr?: number, svgRefraction?: boolean|'auto'}} opts
   */
  constructor(el, opts = {}) {
    ensureGlobals();
    this.el = el;
    this.opts = { renderer: "webgl2", maxDpr: 2, svgRefraction: "auto", ...opts };
    this.light = { rim: 1, shadow: 0.16, edge: 18, ...(opts.light || {}) };
    this.components = new Set();
    this.visible = true;
    el.classList.add("lg-stage");

    this.bgCanvas = document.createElement("canvas");
    this.bgCanvas.className = "lg-bg";
    this.bgCanvas.setAttribute("aria-hidden", "true");
    el.appendChild(this.bgCanvas);

    let r = this.opts.renderer;
    if (r !== "css" && !supportsWebGL2()) r = "css";
    try {
      this.backend = r === "three" ? new ThreeBackend(this, this.opts.THREE) : r === "webgl2" ? new WebGL2Backend(this) : new CssBackend(this);
    } catch (err) {
      console.warn("[liquid-glass] falling back to CSS:", err);
      r = "css";
      this.backend = new CssBackend(this);
    }
    this.renderer = r;
    this.backend.mount(el);

    this.ui = document.createElement("div");
    this.ui.className = "lg-ui";
    el.appendChild(this.ui);

    this._frame = this._frame.bind(this);
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(el);
    this._io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    });
    this._io.observe(el);
    this.setBackground(this.opts.background ?? "#20242c");
    this.resize();
  }

  setBackground(src) {
    this._bgSrc = src;
    if (typeof src === "string" && !/^(#|rgb|hsl|[a-z]+$)/i.test(src)) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => this._bgSrc === src && ((this._bgImg = img), this.paintBackground());
      img.src = src;
      this._bgImg = null;
    } else this._bgImg = null;
    this.paintBackground();
  }

  paintBackground() {
    const w = this.width, h = this.height;
    if (!w || !h) return;
    const dpr = this.dpr, cv = this.bgCanvas, src = this._bgSrc;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const media = this._bgImg || (src instanceof HTMLElement ? src : null);
    if (typeof src === "function") src(ctx, w, h);
    else if (media) {
      const mw = media.videoWidth || media.naturalWidth || media.width, mh = media.videoHeight || media.naturalHeight || media.height;
      const s = Math.max(w / mw, h / mh);
      ctx.drawImage(media, (w - mw * s) / 2, (h - mh * s) / 2, mw * s, mh * s);
    } else {
      ctx.fillStyle = typeof src === "string" ? src : "#20242c";
      ctx.fillRect(0, 0, w, h);
    }
    this.backend.background(cv);
    this.wake();
  }

  /** Re-rasterise the background (e.g. each frame for a video). */
  refreshBackground() { this.paintBackground(); }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    const dpr = Math.min(this.opts.maxDpr, window.devicePixelRatio || 1);
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w; this.height = h; this.dpr = dpr;
    this.backend.resize(w, h, dpr);
    this.paintBackground();
    this.wake();
  }

  setLight(light) { Object.assign(this.light, light); this.wake(); }

  add(c) { this.components.add(c); this.wake(); return c; }
  remove(c) { this.components.delete(c); this.wake(); }

  /** Starts the loop; it stops by itself when every spring is at rest. */
  wake() {
    if (this._raf || !this.visible || this._dead) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._frame);
  }

  _frame(now) {
    const dt = Math.min(1 / 30, Math.max(0, (now - this._last) / 1000));
    this._last = now;
    let active = false;
    const shapes = [];
    for (const c of this.components) {
      if (c.update(dt)) active = true;
      shapes.push(...c.shapes());
    }
    this.backend.draw(shapes, this.light, this.width, this.height);
    this._raf = active && this.visible ? requestAnimationFrame(this._frame) : 0;
  }

  destroy() {
    this._dead = true;
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
    this._io.disconnect();
    for (const c of this.components) c.destroy?.();
    this.backend.destroy();
    this.bgCanvas.remove();
    this.ui.remove();
    this.el.classList.remove("lg-stage");
  }
}

/* ------------------------------------------------------------------ *
 * Components. Each one lays out real DOM (for text, focus and events)
 * and hands the renderer glass shapes that follow that DOM with springs.
 * ------------------------------------------------------------------ */

class Component {
  constructor(stage, opts, root) {
    this.stage = stage;
    this.o = opts;
    this.root = root;
    if (opts.className) root.className += " " + opts.className;
    (opts.parent || stage.ui).appendChild(root);
    stage.add(this);
  }
  rect(el = this.root) { return layoutRect(el, this.stage.ui); }
  set(opts) { Object.assign(this.o, opts); this.stage.wake(); }
  destroy() { this.root.remove(); this.stage.remove(this); }
}

const allIdle = (...s) => s.every((x) => x.idle);

/** A pill button that swells on hover and squashes on press. */
export class GlassButton extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "lg-btn";
    if (o.html) el.innerHTML = o.html; else el.textContent = o.label ?? "Button";
    super(stage, o, el);
    this.sx = new Spring(1, SPRINGS.hoverWidth);
    this.sy = new Spring(1, SPRINGS.hoverHeight);
    const set = () => {
      if (this.pressed) { this.sx.to(0.93, SPRINGS.press); this.sy.to(0.93, SPRINGS.press); }
      else if (this.hover) { this.sx.to(1.07, SPRINGS.hoverWidth); this.sy.to(1.04, SPRINGS.hoverHeight); }
      else { this.sx.to(1, SPRINGS.hoverWidth); this.sy.to(1, SPRINGS.hoverHeight); }
      stage.wake();
    };
    el.addEventListener("pointerenter", () => ((this.hover = true), set()));
    el.addEventListener("pointerleave", () => ((this.hover = this.pressed = false), set()));
    el.addEventListener("pointerdown", () => ((this.pressed = true), set()));
    el.addEventListener("pointerup", () => ((this.pressed = false), set()));
    el.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { this.pressed = true; set(); } });
    el.addEventListener("keyup", () => ((this.pressed = false), set()));
    el.addEventListener("click", (e) => o.onClick?.(e));
  }
  update(dt) {
    this.sx.step(dt); this.sy.step(dt);
    this.root.style.transform = `scale(${this.sx.x.toFixed(4)},${this.sy.x.toFixed(4)})`;
    return !allIdle(this.sx, this.sy);
  }
  shapes() {
    const r = this.rect();
    return [{ ...material(this.o), x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w * this.sx.x, h: r.h * this.sy.x }];
  }
}

/** Segmented tabs with a lens that travels, stretches and lifts. */
export class GlassTabs extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("div");
    el.className = "lg-tabs";
    el.setAttribute("role", "tablist");
    if (o.label) el.setAttribute("aria-label", o.label);
    super(stage, o, el);
    this.items = (o.items || ["One", "Two", "Three"]).map((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lg-tab";
      b.setAttribute("role", "tab");
      b.textContent = label;
      b.addEventListener("click", () => this.select(i));
      b.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); const n = (this.index + d + this.items.length) % this.items.length; this.select(n); this.items[n].focus(); }
      });
      el.appendChild(b);
      return b;
    });
    this.lx = new Spring(0, SPRINGS.lens);
    this.lw = new Spring(0, SPRINGS.lens);
    this.lift = new Spring(0, SPRINGS.press);
    this.index = -1;
    this._init = false;
    this.select(o.value ?? 0, true);
  }
  select(i, silent) {
    if (i === this.index) return;
    this.index = i;
    this.items.forEach((b, j) => {
      b.setAttribute("aria-selected", j === i);
      b.tabIndex = j === i ? 0 : -1;
    });
    this.lift.v += 6;
    if (!silent) this.o.onChange?.(i, this.items[i].textContent);
    this.stage.wake();
  }
  update(dt) {
    const r = this.rect(this.items[this.index]);
    if (!this._init && r.w) { this.lx.snap(r.x + r.w / 2); this.lw.snap(r.w); this._init = true; }
    this.lx.to(r.x + r.w / 2); this.lw.to(r.w);
    this.lift.to(0);
    this.lx.step(dt); this.lw.step(dt); this.lift.step(dt);
    return !allIdle(this.lx, this.lw, this.lift);
  }
  shapes() {
    const t = this.rect();
    const r = this.rect(this.items[this.index]);
    const speed = Math.abs(this.lx.v);
    const moving = Math.min(1, speed / 600);
    const lift = Math.max(0, this.lift.x) * 1.2 + moving * 10;
    return [
      { ...material(this.o, { refraction: this.o.trackRefraction ?? 12, frost: this.o.trackFrost ?? 4 }),
        x: t.x + t.w / 2, y: t.y + t.h / 2, w: t.w, h: t.h, group: "track" },
      { refraction: 26, frost: 1, chroma: 3, magnify: 0.14, tint: this.o.lensTint ?? null,
        tintAmount: this.o.lensTint ? 0.35 : 0,
        x: this.lx.x, y: r.y + r.h / 2, w: this.lw.x + speed * 0.04 + lift, h: r.h + lift * 0.9, group: "lens" },
    ];
  }
}

/** A draggable card that wobbles to where you drop it. */
export class GlassCard extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("div");
    el.className = "lg-card";
    el.tabIndex = 0;
    if (o.html) el.innerHTML = o.html;
    if (o.width) el.style.width = o.width + "px";
    super(stage, o, el);
    this.dx = new Spring(0, SPRINGS.drag);
    this.dy = new Spring(0, SPRINGS.drag);
    this.s = new Spring(1, SPRINGS.press);
    if (o.draggable !== false) {
      let start = null;
      el.addEventListener("pointerdown", (e) => {
        el.setPointerCapture(e.pointerId);
        start = { x: e.clientX - this.dx.t, y: e.clientY - this.dy.t };
        el.classList.add("dragging");
        this.s.to(1.035);
        stage.wake();
      });
      el.addEventListener("pointermove", (e) => {
        if (!start) return;
        const r = this.rect(), W = stage.width, H = stage.height;
        const tx = Math.max(-r.x + 8, Math.min(W - r.x - r.w - 8, e.clientX - start.x));
        const ty = Math.max(-r.y + 8, Math.min(H - r.y - r.h - 8, e.clientY - start.y));
        this.dx.to(tx); this.dy.to(ty);
        stage.wake();
      });
      const end = () => { start = null; el.classList.remove("dragging"); this.s.to(1); stage.wake(); };
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
      el.addEventListener("keydown", (e) => {
        const k = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
        if (k) { e.preventDefault(); this.dx.to(this.dx.t + k[0]); this.dy.to(this.dy.t + k[1]); stage.wake(); }
      });
    }
  }
  update(dt) {
    this.dx.step(dt); this.dy.step(dt); this.s.step(dt);
    this.root.style.transform = `translate(${this.dx.x.toFixed(2)}px,${this.dy.x.toFixed(2)}px) scale(${this.s.x.toFixed(4)})`;
    return !allIdle(this.dx, this.dy, this.s);
  }
  shapes() {
    const r = this.rect();
    const vx = this.dx.v, vy = this.dy.v;
    const sx = this.s.x * (1 + Math.min(0.06, Math.abs(vx) / 9000)), sy = this.s.x * (1 + Math.min(0.06, Math.abs(vy) / 9000));
    return [{ radius: 28, refraction: 30, frost: 5, chroma: 1.5, magnify: 0.04, ...material(this.o),
      x: r.x + r.w / 2 + this.dx.x, y: r.y + r.h / 2 + this.dy.x, w: r.w * sx, h: r.h * sy }];
  }
}

/** A slider on a native range input; the thumb turns into a lens while dragged. */
export class GlassSlider extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("div");
    el.className = "lg-slider";
    if (o.width) el.style.width = o.width + "px";
    const input = document.createElement("input");
    input.type = "range";
    input.min = o.min ?? 0; input.max = o.max ?? 100; input.step = o.step ?? 1;
    input.value = o.value ?? 40;
    input.setAttribute("aria-label", o.label ?? "Value");
    el.appendChild(input);
    super(stage, o, el);
    this.input = input;
    const frac = () => (input.value - input.min) / (input.max - input.min);
    this.v = new Spring(frac(), [22, 0.85]);
    this.act = new Spring(0, SPRINGS.press);
    input.addEventListener("input", () => { this.v.to(frac()); o.onInput?.(+input.value); stage.wake(); });
    const on = (a) => () => { this.act.to(a, a ? SPRINGS.press : SPRINGS.hoverHeight); stage.wake(); };
    input.addEventListener("pointerdown", on(1));
    input.addEventListener("pointerup", on(0));
    input.addEventListener("pointercancel", on(0));
    input.addEventListener("blur", on(0));
  }
  update(dt) {
    this.v.step(dt); this.act.step(dt);
    return !allIdle(this.v, this.act);
  }
  shapes() {
    const r = this.rect(), cy = r.y + r.h / 2, a = Math.max(0, this.act.x);
    const tw = 38 + 18 * a, th = 24 + 12 * a, pad = 19;
    const tx = r.x + pad + this.v.x * (r.w - pad * 2);
    const trackH = 8;
    const fillW = tx - r.x;
    return [
      { refraction: 6, frost: 4, chroma: 0, x: r.x + r.w / 2, y: cy, w: r.w, h: trackH, group: "track" },
      { tint: this.o.tint ?? "#0a84ff", tintAmount: 0.85, refraction: 4, frost: 2, chroma: 0,
        x: r.x + fillW / 2, y: cy, w: Math.max(trackH, fillW), h: trackH, group: "fill" },
      { tint: "#ffffff", tintAmount: 0.92 * (1 - a), refraction: 10 + 22 * a, frost: 1, chroma: 3 * a, magnify: 0.18 * a,
        x: tx, y: cy, w: tw, h: th, group: "thumb" },
    ];
  }
}

/** A switch on a native checkbox; the thumb stretches and clears while pressed. */
export class GlassToggle extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("label");
    el.className = "lg-toggle";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("role", "switch");
    input.checked = !!o.checked;
    input.setAttribute("aria-label", o.label ?? "Toggle");
    el.appendChild(input);
    super(stage, o, el);
    this.input = input;
    this.pos = new Spring(+input.checked, SPRINGS.lens);
    this.on = new Spring(+input.checked, SPRINGS.hoverHeight);
    this.act = new Spring(0, SPRINGS.press);
    input.addEventListener("change", () => {
      this.pos.to(+input.checked); this.on.to(+input.checked);
      o.onChange?.(input.checked);
      stage.wake();
    });
    const act = (a) => () => { this.act.to(a); stage.wake(); };
    input.addEventListener("pointerdown", act(1));
    input.addEventListener("pointerup", act(0));
    input.addEventListener("pointerleave", act(0));
  }
  update(dt) {
    this.pos.step(dt); this.on.step(dt); this.act.step(dt);
    return !allIdle(this.pos, this.on, this.act);
  }
  shapes() {
    const r = this.rect(), a = Math.max(0, this.act.x), cy = r.y + r.h / 2;
    const tw = 38 + 16 * a + Math.min(14, Math.abs(this.pos.v) * 4), th = r.h - 4 + 10 * a;
    const travel = r.w - 4 - 38;
    const tx = r.x + 2 + 19 + this.pos.x * travel;
    return [
      { tint: this.o.tint ?? "#30d158", tintAmount: Math.max(0, this.on.x) * 0.85, refraction: 8, frost: 3, chroma: 0,
        x: r.x + r.w / 2, y: cy, w: r.w, h: r.h, group: "track" },
      { tint: "#ffffff", tintAmount: 0.95 * (1 - a), refraction: 10 + 20 * a, frost: 1, chroma: 3 * a, magnify: 0.16 * a,
        x: tx, y: cy, w: tw, h: th, group: "thumb" },
    ];
  }
}

/** Gooey droplets: a blob that splits apart and merges back with a smooth minimum. */
export class GlassDroplets extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("div");
    el.className = "lg-drops";
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", o.label ?? "Split and merge droplets");
    el.tabIndex = 0;
    super(stage, o, el);
    this.n = Math.min(o.count ?? 4, MAX_SHAPES - 2);
    this.split = false;
    this.drops = Array.from({ length: this.n }, () => ({ x: new Spring(0, SPRINGS.dropletIn), y: new Spring(0, SPRINGS.dropletIn) }));
    this.cursor = { x: new Spring(0, [9, 0.6]), y: new Spring(0, [9, 0.6]), r: new Spring(0, SPRINGS.press) };
    this.breath = new Spring(1, SPRINGS.press);
    const toggle = () => {
      this.split = !this.split;
      this.breath.v += this.split ? -2 : 2;
      this.place();
      o.onToggle?.(this.split);
    };
    el.addEventListener("click", toggle);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect();
      const c = this.centre();
      this.cursor.x.to(e.clientX - b.left - c.x);
      this.cursor.y.to(e.clientY - b.top - c.y);
      this.cursor.r.to(1);
      stage.wake();
    });
    el.addEventListener("pointerleave", () => { this.cursor.x.to(0); this.cursor.y.to(0); this.cursor.r.to(0); stage.wake(); });
    this._init = false;
  }
  centre() { const r = this.rect(); return { x: r.w / 2, y: r.h / 2, r }; }
  size() { const r = this.rect(); return this.o.size ?? Math.max(36, Math.min(r.w, r.h) * 0.2); }
  place() {
    const R = this.size(), dist = R * (this.o.spread ?? 1.95);
    this.drops.forEach((d, i) => {
      const a = (i / this.n) * Math.PI * 2 - Math.PI / 2;
      const preset = this.split ? SPRINGS.dropletOut : SPRINGS.dropletIn;
      d.x.to(this.split ? Math.cos(a) * dist : 0, preset);
      d.y.to(this.split ? Math.sin(a) * dist * 0.8 : 0, preset);
    });
    this.stage.wake();
  }
  update(dt) {
    const springs = [this.breath, this.cursor.x, this.cursor.y, this.cursor.r];
    this.breath.to(1);
    for (const d of this.drops) springs.push(d.x, d.y);
    springs.forEach((s) => s.step(dt));
    return !allIdle(...springs);
  }
  shapes() {
    const { r } = this.centre(), R = this.size(), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const base = { tint: this.o.tint ?? null, tintAmount: this.o.tint ? this.o.tintAmount ?? 0.3 : 0, refraction: 28, frost: 1.5,
      chroma: 2.5, magnify: 0.1, group: "drops", merge: this.o.merge ?? 34 };
    const b = this.breath.x;
    const out = [{ ...base, x: cx, y: cy, w: R * 2 * b, h: R * 2 * (2 - b) }];
    for (const d of this.drops) {
      const s = R * 0.95;
      out.push({ ...base, x: cx + d.x.x, y: cy + d.y.x, w: s, h: s });
    }
    const cr = R * 0.8 * Math.max(0, this.cursor.r.x);
    if (cr > 1) out.push({ ...base, x: cx + this.cursor.x.x, y: cy + this.cursor.y.x, w: cr, h: cr });
    return out;
  }
}

/** A free lens you can drag over anything; handy for heroes and playgrounds. */
export class GlassLens extends Component {
  constructor(stage, o = {}) {
    const el = document.createElement("div");
    el.className = "lg-lens";
    el.setAttribute("aria-hidden", "true");
    super(stage, o, el);
    this.x = new Spring(0, SPRINGS.drag);
    this.y = new Spring(0, SPRINGS.drag);
    this.sw = new Spring(1, SPRINGS.hoverWidth);
    this.sh = new Spring(1, SPRINGS.hoverHeight);
    this._init = false;
    let start = null;
    el.addEventListener("pointerdown", (e) => {
      el.setPointerCapture(e.pointerId);
      start = { x: e.clientX - this.x.t, y: e.clientY - this.y.t };
      el.classList.add("dragging");
      this.sw.to(1.08, SPRINGS.hoverWidth); this.sh.to(0.94, SPRINGS.hoverHeight);
      stage.wake();
    });
    el.addEventListener("pointermove", (e) => {
      if (!start) return;
      this.x.to(Math.max(0, Math.min(stage.width, e.clientX - start.x)));
      this.y.to(Math.max(0, Math.min(stage.height, e.clientY - start.y)));
      stage.wake();
    });
    const end = () => { start = null; el.classList.remove("dragging"); this.sw.to(1); this.sh.to(1); stage.wake(); };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }
  moveTo(x, y, instant) {
    if (instant) { this.x.snap(x); this.y.snap(y); } else { this.x.to(x); this.y.to(y); }
    this._init = true;
    this.stage.wake();
  }
  update(dt) {
    if (!this._init && this.stage.width) {
      this.moveTo(this.stage.width * (this.o.at?.[0] ?? 0.5), this.stage.height * (this.o.at?.[1] ?? 0.5), true);
    }
    [this.x, this.y, this.sw, this.sh].forEach((s) => s.step(dt));
    const v = Math.hypot(this.x.v, this.y.v);
    this._stretch = Math.min(0.12, v / 8000);
    const w = this.w(), h = this.h();
    Object.assign(this.root.style, { left: this.x.x - w / 2 + "px", top: this.y.x - h / 2 + "px", width: w + "px", height: h + "px" });
    return !allIdle(this.x, this.y, this.sw, this.sh);
  }
  w() { return (this.o.width ?? 220) * this.sw.x * (1 + (this._stretch || 0)); }
  h() { return (this.o.height ?? 120) * this.sh.x * (1 - (this._stretch || 0) * 0.5); }
  shapes() {
    return [{ refraction: 34, frost: 1.5, chroma: 2.5, magnify: 0.12, ...material(this.o), x: this.x.x, y: this.y.x, w: this.w(), h: this.h() }];
  }
}

/* ------------------------------------------------------------------ *
 * Sweep: a page transition. While the work runs the page leans toward
 * the control that started it; on success a wavy band of four colours
 * with a glassy front edge crosses the screen from that control, the
 * change is applied behind it, and the overlay is removed.
 * Under reduced motion it cross-fades instead.
 * ------------------------------------------------------------------ */

const SWEEP_FRAG = /* glsl */ `
precision highp float;
uniform vec2  uRes;     // viewport, CSS px
uniform vec2  uPx;      // canvas, device px
uniform vec2  uOrigin;  // where the band starts, CSS px
uniform float uFront;   // leading edge radius
uniform float uTail;    // trailing edge radius
uniform float uStripe;  // stripe width
uniform float uTime;
uniform vec3  uC[4];
out vec4 fragColor;

float wave(float a, float k) {
  return sin(a * 5.0 + uTime * 2.6 + k) * 16.0 + sin(a * 9.0 - uTime * 1.7 + k * 2.0) * 7.0;
}

vec4 band(vec2 p, float shift) {
  vec2 d = p - uOrigin;
  float r = length(d), a = atan(d.y, d.x);
  float s = uFront - (r + wave(a, 0.0)) + shift;          // depth behind the front
  float t = (r + wave(a, 1.7)) - uTail;                    // distance past the tail
  if (s < -26.0 || t < -1.0) return vec4(0.0);
  float depth = min(s, t);
  vec3 col = uC[3];
  for (int i = 2; i >= 0; i--) {
    float edge = uStripe * float(i + 1) + wave(a, float(i) * 2.3) * 0.6;
    col = mix(col, uC[i], 1.0 - smoothstep(edge - 0.8, edge + 0.8, depth));
  }
  float alpha = smoothstep(-0.8, 0.8, s) * smoothstep(-0.8, 0.8, t);
  // Glassy lip ahead of the front, and a bright rim right on it.
  float lipA = 0.22 * clamp(1.0 + s / 26.0, 0.0, 1.0) * step(s, 0.0);
  float rim = exp(-abs(s) * 0.35);
  col += rim * 0.45;
  return vec4(mix(vec3(1.0), col, alpha), max(alpha, lipA));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * (uRes / uPx);
  vec4 g = band(p, 0.0);
  // Colour fringe on the leading edge.
  g.r = mix(g.r, band(p, -2.0).r, 0.6);
  g.b = mix(g.b, band(p, 2.0).b, 0.6);
  fragColor = vec4(g.rgb * g.a, g.a);
}
`;

let leanStyled = false;
function lean(page, origin, on) {
  if (!page) return;
  if (!leanStyled) {
    const s = document.createElement("style");
    s.textContent = `.lg-leaning{transition:transform .5s cubic-bezier(.3,1.4,.5,1),filter .5s}`;
    document.head.appendChild(s);
    leanStyled = true;
  }
  page.classList.add("lg-leaning");
  if (!on) { page.style.transform = ""; page.style.filter = ""; return; }
  const b = page.getBoundingClientRect();
  const ox = origin.x - b.left, oy = origin.y - b.top;
  const nx = (ox / b.width - 0.5) * 2, ny = (oy / b.height - 0.5) * 2;
  page.style.transformOrigin = `${ox}px ${oy}px`;
  page.style.transform = `perspective(1200px) rotateY(${(nx * 3).toFixed(2)}deg) rotateX(${(-ny * 3).toFixed(2)}deg) scale(.985)`;
  page.style.filter = "saturate(.85)";
}

function originOf(from) {
  if (!from) return { x: innerWidth / 2, y: innerHeight / 2 };
  if (from instanceof Element) {
    const b = from.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  }
  return from;
}

/**
 * Runs `work`, then sweeps the band across the screen and calls `apply` while it covers.
 * @param {{from?: Element|{x:number,y:number}, work?: () => Promise<any>, apply?: (result:any) => void,
 *   page?: HTMLElement, colors?: string[], stripe?: number, renderer?: 'webgl2'|'css'}} o
 */
export async function sweep(o = {}) {
  const origin = originOf(o.from);
  lean(o.page, origin, true);
  let result;
  try {
    result = o.work ? await o.work() : undefined;
  } finally {
    lean(o.page, origin, false);
  }
  const colors = (o.colors || ["#fff3d6", "#ffc371", "#ff5f6d", "#5b2bd9"]).map(parseColor);

  if (reducedMotion) {
    const page = o.page || document.body;
    page.style.transition = "opacity .18s";
    page.style.opacity = "0";
    await new Promise((r) => setTimeout(r, 180));
    o.apply?.(result);
    page.style.opacity = "1";
    await new Promise((r) => setTimeout(r, 200));
    page.style.transition = "";
    return result;
  }

  const stripe = o.stripe ?? 64;
  const W = innerWidth, H = innerHeight;
  const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - origin.x, y - origin.y))) + 30;
  const front = new Spring(0, [4.2, 0.9]).to(far + stripe * 3 + 40);
  const tail = new Spring(0, [4.2, 0.9]).to(far + 60);

  const draw = makeSweepRenderer(o.renderer || (supportsWebGL2() ? "webgl2" : "css"), colors, stripe);
  let applied = false, tailOn = false, last = performance.now(), t0 = last;
  await new Promise((done) => {
    const frame = (now) => {
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      front.step(dt);
      if (!applied && front.x >= far + 24) {
        applied = true;
        o.apply?.(result);
        tailOn = true;
      }
      if (tailOn) tail.step(dt);
      draw({ origin, front: front.x, tail: tailOn ? tail.x : -1e4, time: (now - t0) / 1000 });
      if (tail.x >= far + 30) { draw.destroy(); done(); }
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  return result;
}

function makeSweepRenderer(kind, colors, stripe) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (kind === "webgl2") {
    const cv = document.createElement("canvas");
    Object.assign(cv.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", zIndex: 2147483000, pointerEvents: "none" });
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
    const gl = cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true });
    if (gl) {
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, "#version 300 es\n" + GLASS_VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, "#version 300 es\n" + SWEEP_FRAG));
      gl.bindAttribLocation(prog, 0, "position");
      gl.linkProgram(prog);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      const u = (n) => gl.getUniformLocation(prog, n);
      gl.uniform2f(u("uRes"), innerWidth, innerHeight);
      gl.uniform2f(u("uPx"), cv.width, cv.height);
      gl.uniform1f(u("uStripe"), stripe);
      gl.uniform3fv(u("uC"), new Float32Array(colors.flat()));
      document.body.appendChild(cv);
      const f = (s) => {
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(u("uOrigin"), s.origin.x, s.origin.y);
        gl.uniform1f(u("uFront"), s.front);
        gl.uniform1f(u("uTail"), s.tail);
        gl.uniform1f(u("uTime"), s.time);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      f.destroy = () => { gl.getExtension("WEBGL_lose_context")?.loseContext(); cv.remove(); };
      return f;
    }
  }
  // CSS: the same band as radial-gradient stops (round, not wavy).
  const div = document.createElement("div");
  Object.assign(div.style, { position: "fixed", inset: "0", zIndex: 2147483000, pointerEvents: "none" });
  document.body.appendChild(div);
  const css = colors.map((c) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`);
  const f = (s) => {
    const F = s.front, T = Math.max(0, s.tail);
    const stops = [`transparent ${T}px`];
    const edge = (i) => Math.max(T, F - stripe * i);
    for (let i = 3; i >= 0; i--) {
      const a = i === 3 ? T : edge(i + 1), b = edge(i);
      if (b > a) stops.push(`${css[i]} ${a}px`, `${css[i]} ${b}px`);
    }
    stops.push(`rgba(255,255,255,.7) ${F}px`, `rgba(255,255,255,.18) ${F + 2}px`, `transparent ${F + 24}px`);
    div.style.background = `radial-gradient(circle at ${s.origin.x}px ${s.origin.y}px, ${stops.join(",")})`;
  };
  f.destroy = () => div.remove();
  return f;
}
